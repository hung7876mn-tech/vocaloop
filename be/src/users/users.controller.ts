import { Controller, Get, Post, Put, Delete, Body, Param, UseGuards, UseInterceptors, UploadedFile, Query, Request, ForbiddenException, Req } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname } from 'path';
import { UsersService } from './users.service';
import { User } from './user.entity';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@Controller('users')
@UseGuards(JwtAuthGuard)
export class UsersController {
    constructor(private readonly usersService: UsersService) { }

    // Admin endpoints (must be before :id)
    @Get('admin/stats')
    getAdminStats(@Req() req) {
        if (req.user?.role !== 'admin') throw new ForbiddenException('Admin only');
        return this.usersService.getAdminStats();
    }

    @Get('admin/paginated')
    findAllPaginated(
        @Req() req,
        @Query('page') page?: string,
        @Query('limit') limit?: string,
        @Query('search') search?: string,
    ) {
        if (req.user?.role !== 'admin') throw new ForbiddenException('Admin only');
        return this.usersService.findAllPaginated(
            page ? parseInt(page) : 1,
            limit ? parseInt(limit) : 10,
            search,
        );
    }

    @Get()
    findAll(): Promise<User[]> {
        return this.usersService.findAll();
    }

    @Post('seen-update')
    async markSeenUpdate(@Body() body: { key: string }, @Req() req) {
        const user = await this.usersService.markSeenUpdate(req.user.userId, body.key);
        const { password, ...result } = user;
        return result;
    }

    @Post('search-by-id-username')
    async searchByIdUsername(@Body() body: { id: number; username: string }) {
        const user = await this.usersService.findByIdAndUsername(body.id, body.username);
        const { password, ...result } = user;
        return result;
    }

    @Get(':id')
    async findOne(@Param('id') id: number) {
        const user = await this.usersService.findOne(id);
        const { password, ...result } = user;
        return result;
    }

    @Put(':id')
    async update(@Param('id') id: number, @Body() userData: Partial<User>, @Req() req) {
        // Users can only update their own profile (admins can update anyone)
        if (Number(id) !== req.user.userId && req.user.role !== 'admin') {
            throw new ForbiddenException('Bạn không có quyền chỉnh sửa tài khoản này');
        }
        if (userData.password) {
            userData.password = userData.password.trim();
        }
        const user = await this.usersService.update(id, userData);
        const { password, ...result } = user;
        return result;
    }

    @Delete(':id')
    delete(@Param('id') id: number, @Req() req): Promise<void> {
        if (req.user?.role !== 'admin') throw new ForbiddenException('Admin only');
        return this.usersService.delete(id);
    }

    @Post('upload')
    @UseInterceptors(FileInterceptor('file', {
        storage: diskStorage({
            destination: './uploads',
            filename: (req, file, cb) => {
                const randomName = Array(32).fill(null).map(() => (Math.round(Math.random() * 16)).toString(16)).join('');
                return cb(null, `${randomName}${extname(file.originalname)}`);
            }
        })
    }))
    uploadFile(@UploadedFile() file: any, @Req() req) {
        const host = req.get('host');
        const protocol = req.protocol;
        return { url: `${protocol}://${host}/uploads/${file.filename}` };
    }

    @Post('buy-item')
    async buyItem(@Body() body: { itemId: string }, @Req() req) {
        try {
            const updatedUser = await this.usersService.buyItem(req.user.userId, body.itemId);
            return {
                success: true,
                message: 'Mua vật phẩm thành công!',
                user: updatedUser
            };
        } catch (error) {
            return {
                success: false,
                message: error.message
            };
        }
    }

    @Post('onboarding')
    async saveOnboarding(@Body() body: {
        learningLevel: string;
        dailyTime: number;
        reminderEnabled: boolean;
        reminderTime?: string;
    }, @Req() req) {
        return this.usersService.saveOnboarding(req.user.userId, body);
    }
}
