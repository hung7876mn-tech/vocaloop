import { Injectable, UnauthorizedException, ConflictException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { UsersService } from '../users/users.service';
import { VocabularySetsService } from '../vocabulary-sets/vocabulary-sets.service';
import * as bcrypt from 'bcrypt';
import { OAuth2Client, TokenPayload } from 'google-auth-library';
import { randomBytes } from 'crypto';


@Injectable()
export class AuthService {
    private readonly googleClient: OAuth2Client;

    constructor(
        private usersService: UsersService,
        private jwtService: JwtService,
        private vocabularySetsService: VocabularySetsService,
    ) {
        this.googleClient = new OAuth2Client();
    }

    private buildAuthResponse(user: any) {
        const payload = { userId: user.id, username: user.username, role: user.role };
        return {
            access_token: this.jwtService.sign(payload),
            user: {
                id: user.id,
                username: user.username,
                email: user.email,
                role: user.role,
                coins: user.coins,
                totalXP: user.totalXP,
                avatar: user.avatar,
                isOnboarded: user.isOnboarded,
                personalPlan: user.personalPlan,
                authProvider: user.authProvider || 'local',
            },
        };
    }

    private sanitizeUsername(base: string): string {
        const cleaned = (base || '')
            .trim()
            .toLowerCase()
            .replace(/[^a-z0-9_]/g, '')
            .slice(0, 20);
        return cleaned || 'user';
    }

    private async generateUniqueUsername(base: string): Promise<string> {
        const root = this.sanitizeUsername(base);
        let candidate = root;
        let counter = 1;

        while (await this.usersService.findByUsername(candidate)) {
            const suffix = `${counter}`;
            candidate = `${root}${suffix}`.slice(0, Math.max(4, 24 - suffix.length)) + suffix;
            counter++;
            if (counter > 10000) {
                throw new ConflictException('Unable to generate username');
            }
        }
        return candidate;
    }

    private async verifyGoogleIdToken(idToken: string): Promise<TokenPayload> {
        if (!idToken) {
            throw new UnauthorizedException('Missing Google token');
        }

        const rawClientIds = process.env.GOOGLE_CLIENT_IDS || process.env.GOOGLE_CLIENT_ID || '';
        const audiences = rawClientIds
            .split(',')
            .map((s) => s.trim().replace(/^['"]|['"]$/g, ''))
            .filter(Boolean);

        try {
            const ticket = audiences.length > 0
                ? await this.googleClient.verifyIdToken({ idToken, audience: audiences })
                : await this.googleClient.verifyIdToken({ idToken });

            const payload = ticket.getPayload();
            if (!payload?.sub || !payload?.email || !payload?.email_verified) {
                throw new UnauthorizedException('Invalid Google account');
            }
            return payload;
        } catch (error) {
            throw new UnauthorizedException('Google authentication failed');
        }
    }


    async register(username: string, email: string, password: string) {
        const trimmedUsername = username.trim();
        const trimmedEmail = email.trim().toLowerCase();
        const trimmedPassword = password.trim();

        const existingUser = await this.usersService.findByUsername(trimmedUsername);
        if (existingUser) {
            throw new ConflictException('Username already exists');
        }

        const existingEmail = await this.usersService.findByEmail(trimmedEmail);
        if (existingEmail) {
            throw new ConflictException('Email already exists');
        }


        const user = await this.usersService.create({
            username: trimmedUsername,
            email: trimmedEmail,
            password: trimmedPassword,
            role: 'user',
            authProvider: 'local',
        });

        // Create default vocabulary set
        await this.vocabularySetsService.create({
            name: 'Bộ từ vựng của tôi',
            description: 'hãy cho những từ đầu tiên của bạn vào',
            userId: user.id
        });

        const { password: _, ...result } = user;
        return result;
    }


    async login(username: string, password: string) {
        const trimmedPassword = password.trim();
        const trimmedUsername = username.trim();
        const user = await this.usersService.findByUsernameOrEmail(trimmedUsername);
        if (!user) {
            throw new UnauthorizedException('Invalid credentials');
        }

        const isPasswordValid = await bcrypt.compare(trimmedPassword, user.password);
        if (!isPasswordValid) {
            throw new UnauthorizedException('Invalid credentials');
        }

        return this.buildAuthResponse(user);
    }

    async loginWithGoogle(idToken: string) {
        const googlePayload = await this.verifyGoogleIdToken(idToken);
        const googleId = googlePayload.sub;
        const email = googlePayload.email?.trim().toLowerCase();
        if (!email) {
            throw new UnauthorizedException('Google account missing email');
        }
        const baseName = googlePayload.name || googlePayload.given_name || email?.split('@')[0] || 'user';
        const avatar = googlePayload.picture || null;

        let user = await this.usersService.findByGoogleId(googleId);

        if (!user && email) {
            user = await this.usersService.findByEmail(email);
            if (user && !user.googleId) {
                user = await this.usersService.update(user.id, {
                    googleId,
                    authProvider: user.authProvider || 'local',
                    avatar: user.avatar || avatar,
                });
            }
        }

        if (!user) {
            const uniqueUsername = await this.generateUniqueUsername(baseName);
            const randomPassword = randomBytes(24).toString('hex');

            user = await this.usersService.create({
                username: uniqueUsername,
                email,
                password: randomPassword,
                role: 'user',
                googleId,
                authProvider: 'google',
                avatar,
            });

            await this.vocabularySetsService.create({
                name: 'Bộ từ vựng của tôi',
                description: 'hãy cho những từ đầu tiên của bạn vào',
                userId: user.id
            });
        }

        return this.buildAuthResponse(user);
    }

    async getProfile(userId: number) {
        if (userId == null) {
            throw new UnauthorizedException('Invalid token');
        }
        let user;
        try {
            user = await this.usersService.findOne(userId);
        } catch {
            throw new UnauthorizedException('User not found');
        }
        if (!user) {
            throw new UnauthorizedException('User not found');
        }
        const { password, ...result } = user;
        return result;
    }
}
