import { Controller, Get, Post, Put, Delete, Body, Param, UseGuards, Request, Query, ForbiddenException, NotFoundException } from '@nestjs/common';
import { VocabularySetsService } from './vocabulary-sets.service';
import { VocabularySet } from './vocabulary-set.entity';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@Controller('vocabulary-sets')
@UseGuards(JwtAuthGuard)
export class VocabularySetsController {
    constructor(private readonly setsService: VocabularySetsService) { }

    // Admin endpoints (must be before :id)
    @Get('admin/all')
    findAllAdmin(
        @Request() req,
        @Query('page') page?: string,
        @Query('limit') limit?: string,
        @Query('search') search?: string,
    ) {
        if (req.user?.role !== 'admin') throw new ForbiddenException('Admin only');
        return this.setsService.findAllAdmin(
            page ? parseInt(page) : 1,
            limit ? parseInt(limit) : 10,
            search,
        );
    }

    @Get('admin/stats')
    getAdminStats(@Request() req) {
        if (req.user?.role !== 'admin') throw new ForbiddenException('Admin only');
        return this.setsService.getAdminStats();
    }

    @Get()
    findAll(@Request() req): Promise<VocabularySet[]> {
        return this.setsService.findAll(req.user.userId);
    }

    @Get(':id')
    async findOne(@Param('id') id: number, @Request() req): Promise<VocabularySet> {
        const set = await this.setsService.findOne(id);
        if (!set) throw new NotFoundException('Bộ từ không tồn tại');
        if (set.userId !== req.user.userId && req.user.role !== 'admin') {
            throw new ForbiddenException('Bạn không có quyền xem bộ từ này');
        }
        return set;
    }

    @Post()
    create(@Request() req, @Body() data: Partial<VocabularySet>): Promise<VocabularySet> {
        return this.setsService.create({ ...data, userId: req.user.userId });
    }

    @Put(':id')
    async update(@Param('id') id: number, @Body() data: Partial<VocabularySet>, @Request() req): Promise<VocabularySet> {
        const set = await this.setsService.findOne(id);
        if (!set) throw new NotFoundException('Bộ từ không tồn tại');
        if (set.userId !== req.user.userId && req.user.role !== 'admin') {
            throw new ForbiddenException('Bạn không có quyền chỉnh sửa bộ từ này');
        }
        return this.setsService.update(id, data);
    }

    @Post(':id/vocabularies/bulk')
    async addBulkVocabularies(
        @Param('id') setId: number,
        @Request() req,
        @Body() data: { vocabularies: Array<Partial<any>> }
    ) {
        return this.setsService.addBulkVocabularies(setId, req.user.userId, data.vocabularies);
    }

    @Delete(':id')
    async delete(@Param('id') id: number, @Request() req): Promise<void> {
        const set = await this.setsService.findOne(id);
        if (!set) throw new NotFoundException('Bộ từ không tồn tại');
        if (set.userId !== req.user.userId && req.user.role !== 'admin') {
            throw new ForbiddenException('Bạn không có quyền xóa bộ từ này');
        }
        return this.setsService.delete(id);
    }
}
