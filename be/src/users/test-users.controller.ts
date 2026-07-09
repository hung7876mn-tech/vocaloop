import { Controller, Post, UseGuards } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { User } from './user.entity';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@Controller('test-users')
@UseGuards(JwtAuthGuard)
export class TestUsersController {
    constructor(
        @InjectRepository(User)
        private usersRepository: Repository<User>,
    ) { }

    @Post('create')
    async createTestUsers() {
        const testUsers = [
            { username: 'testuser1', email: 'test1@test.com', password: 'password123' },
            { username: 'testuser2', email: 'test2@test.com', password: 'password123' },
            { username: 'testuser3', email: 'test3@test.com', password: 'password123' },
        ];

        const created = [];
        for (const userData of testUsers) {
            try {
                const hashedPassword = await bcrypt.hash(userData.password, 10);
                const user = this.usersRepository.create({ ...userData, password: hashedPassword });
                const saved = await this.usersRepository.save(user);
                created.push({ id: saved.id, username: saved.username });
            } catch (error) {
                // User might already exist
            }
        }

        return {
            success: true,
            message: `Created ${created.length} test users`,
            data: created,
        };
    }
}
