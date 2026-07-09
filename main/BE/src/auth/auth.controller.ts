import { Controller, Post, Body, Get, UseGuards, Request } from '@nestjs/common';
import { AuthService } from './auth.service';
import { JwtAuthGuard } from './jwt-auth.guard';

@Controller('auth')
export class AuthController {
    constructor(private readonly authService: AuthService) { }

    @Get('google-config')
    getGoogleConfig() {
        const rawClientIds = process.env.GOOGLE_CLIENT_IDS || process.env.GOOGLE_CLIENT_ID || '';
        const clientId = rawClientIds
            .split(',')
            .map((item) => item.trim().replace(/^['"]|['"]$/g, ''))
            .find(Boolean) || null;

        return { clientId };
    }

    @Post('register')
    register(@Body() body: { username: string; email: string; password: string }) {
        return this.authService.register(body.username, body.email, body.password);
    }

    @Post('login')
    async login(@Body() body: { username: string; password: string }) {
        return this.authService.login(body.username, body.password);
    }

    @Post('google')
    async googleLogin(@Body() body: { idToken: string }) {
        return this.authService.loginWithGoogle(body.idToken);
    }

    @UseGuards(JwtAuthGuard)
    @Get('profile')
    getProfile(@Request() req) {
        return this.authService.getProfile(req.user.userId);
    }
}
