import { Controller, Get, Post, Delete, Body, Param, UseGuards, Request, Query } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { FriendshipsService } from './friendships.service';

@Controller('friendships')
@UseGuards(JwtAuthGuard)
export class FriendshipsController {
    constructor(private readonly friendshipsService: FriendshipsService) { }

    /**
     * Get all users (for testing)
     * GET /friendships/all-users
     */
    @Get('all-users')
    async getAllUsers(@Request() req) {
        const users = await this.friendshipsService.getAllUsers(req.user.userId);
        return { success: true, data: users };
    }

    /**
     * Search users by ID or username
     * POST /friendships/search
     */
    @Post('search')
    async searchUsers(@Request() req, @Body() body: { query: string }) {
        const results = await this.friendshipsService.searchUsers(body.query, req.user.userId);
        return { success: true, data: results };
    }

    /**
     * Send friend request
     * POST /friendships/request
     */
    @Post('request')
    async sendFriendRequest(@Request() req, @Body() body: { receiverId: number }) {
        const friendship = await this.friendshipsService.sendFriendRequest(
            req.user.userId,
            body.receiverId,
        );
        return { success: true, data: friendship, message: 'Friend request sent!' };
    }

    /**
     * Accept friend request
     * POST /friendships/accept/:id
     */
    @Post('accept/:id')
    async acceptFriendRequest(@Request() req, @Param('id') id: string) {
        const friendship = await this.friendshipsService.acceptFriendRequest(
            req.user.userId,
            parseInt(id),
        );
        return { success: true, data: friendship, message: 'Friend request accepted!' };
    }

    /**
     * Reject friend request
     * POST /friendships/reject/:id
     */
    @Post('reject/:id')
    async rejectFriendRequest(@Request() req, @Param('id') id: string) {
        const result = await this.friendshipsService.rejectFriendRequest(
            req.user.userId,
            parseInt(id),
        );
        return { success: true, message: 'Friend request rejected' };
    }

    /**
     * Remove friend
     * DELETE /friendships/:id
     */
    @Delete(':id')
    async removeFriend(@Request() req, @Param('id') id: string) {
        const result = await this.friendshipsService.removeFriend(
            req.user.userId,
            parseInt(id),
        );
        return { success: true, message: 'Friend removed' };
    }

    /**
     * Get friends list
     * GET /friendships
     */
    @Get()
    async getFriends(@Request() req) {
        const friends = await this.friendshipsService.getFriends(req.user.userId);
        return { success: true, data: friends };
    }

    /**
     * Get pending friend requests
     * GET /friendships/pending
     */
    @Get('pending')
    async getPendingRequests(@Request() req) {
        const requests = await this.friendshipsService.getPendingRequests(req.user.userId);
        return { success: true, data: requests };
    }

    /**
     * Get friend count
     * GET /friendships/count
     */
    @Get('count')
    async getFriendCount(@Request() req) {
        const count = await this.friendshipsService.getFriendCount(req.user.userId);
        return { success: true, data: { count } };
    }
}
