import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Friendship, FriendshipStatus } from './friendship.entity';
import { User } from './user.entity';

@Injectable()
export class FriendshipsService {
    constructor(
        @InjectRepository(Friendship)
        private friendshipsRepository: Repository<Friendship>,
        @InjectRepository(User)
        private usersRepository: Repository<User>,
    ) { }

    /**
     * Get all users (for testing)
     */
    async getAllUsers(currentUserId: number) {
        const users = await this.usersRepository.find({
            where: {},
            select: ['id', 'username', 'avatar', 'learningLevel', 'totalXP', 'level', 'title', 'createdAt', 'friendId'],
        });

        // Filter out current user and add friendship status
        const filteredUsers = users.filter(u => u.id !== currentUserId);
        const results = await Promise.all(
            filteredUsers.map(async (user) => {
                const friendship = await this.getFriendshipStatus(currentUserId, user.id);
                return {
                    ...user,
                    friendshipStatus: friendship?.status || null,
                };
            })
        );

        return results;
    }

    /**
     * Search users by ID or username
     */
    async searchUsers(query: string, currentUserId: number) {
        console.log(`[Search] Query: "${query}", Current User ID: ${currentUserId}`);
        
        const trimmed = query.trim();
        if (!trimmed) {
            throw new BadRequestException('Search query cannot be empty');
        }

        // Search by friendId (VL-XXXXXX)
        if (/^[A-Z]{2}-[A-Z0-9]{6}$/i.test(trimmed)) {
            console.log(`[Search] Searching for friendId: "${trimmed}"`);
            const user = await this.usersRepository.findOne({
                where: { friendId: trimmed.toUpperCase() },
                select: ['id', 'username', 'avatar', 'learningLevel', 'totalXP', 'level', 'title', 'createdAt', 'friendId'],
            });
            if (user && user.id !== currentUserId) {
                const friendship = await this.getFriendshipStatus(currentUserId, user.id);
                return [{ ...user, friendshipStatus: friendship?.status || null }];
            } else if (user && user.id === currentUserId) {
                return [];
            }
        }

        // Search by numeric ID
        const numericId = parseInt(trimmed);
        if (!isNaN(numericId)) {
            console.log(`[Search] Searching for user ID: ${numericId}`);
            const user = await this.usersRepository.findOne({
                where: { id: numericId },
                select: ['id', 'username', 'avatar', 'learningLevel', 'totalXP', 'level', 'title', 'createdAt', 'friendId'],
            });

            console.log(`[Search] Found user:`, user ? `ID ${user.id}, Username: ${user.username}` : 'NOT FOUND');

            if (user && user.id !== currentUserId) {
                const friendship = await this.getFriendshipStatus(currentUserId, user.id);
                return [{
                    ...user,
                    friendshipStatus: friendship?.status || null,
                }];
            } else if (user && user.id === currentUserId) {
                console.log(`[Search] User is searching for themselves`);
                return [];
            } else {
                console.log(`[Search] User ID ${numericId} not found in database`);
            }
        }

        // Search by username or friendId (case-insensitive partial match)
        console.log(`[Search] Searching by username/friendId: "${trimmed}"`);
        const users = await this.usersRepository
            .createQueryBuilder('user')
            .where(
                '(LOWER(user.username) LIKE LOWER(:query) OR LOWER(user.friendId) LIKE LOWER(:query2))',
                { query: `%${trimmed}%`, query2: `%${trimmed}%` }
            )
            .andWhere('user.id != :currentUserId', { currentUserId })
            .select([
                'user.id',
                'user.username',
                'user.avatar',
                'user.learningLevel',
                'user.totalXP',
                'user.level',
                'user.title',
                'user.createdAt',
                'user.friendId',
            ])
            .limit(10)
            .getMany();

        console.log(`[Search] Found ${users.length} users by username`);

        // Add friendship status to each user
        const results = await Promise.all(
            users.map(async (user) => {
                const friendship = await this.getFriendshipStatus(currentUserId, user.id);
                return {
                    ...user,
                    friendshipStatus: friendship?.status || null,
                };
            })
        );

        return results;
    }

    /**
     * Send friend request
     */
    async sendFriendRequest(senderId: number, receiverId: number) {
        if (senderId === receiverId) {
            throw new BadRequestException('Cannot send friend request to yourself');
        }

        // Check if receiver exists
        const receiver = await this.usersRepository.findOne({ where: { id: receiverId } });
        if (!receiver) {
            throw new NotFoundException('User not found');
        }

        // Check if friendship already exists
        const existing = await this.friendshipsRepository.findOne({
            where: [
                { senderId, receiverId },
                { senderId: receiverId, receiverId: senderId },
            ],
        });

        if (existing) {
            if (existing.status === FriendshipStatus.PENDING) {
                throw new BadRequestException('Friend request already pending');
            }
            if (existing.status === FriendshipStatus.ACCEPTED) {
                throw new BadRequestException('Already friends with this user');
            }
        }

        // Create new friendship
        const friendship = this.friendshipsRepository.create({
            senderId,
            receiverId,
            status: FriendshipStatus.PENDING,
        });

        await this.friendshipsRepository.save(friendship);
        return friendship;
    }

    /**
     * Accept friend request
     */
    async acceptFriendRequest(userId: number, friendshipId: number) {
        const friendship = await this.friendshipsRepository.findOne({
            where: { id: friendshipId, receiverId: userId, status: FriendshipStatus.PENDING },
        });

        if (!friendship) {
            throw new NotFoundException('Friend request not found');
        }

        friendship.status = FriendshipStatus.ACCEPTED;
        friendship.acceptedAt = new Date();
        await this.friendshipsRepository.save(friendship);

        return friendship;
    }

    /**
     * Reject friend request
     */
    async rejectFriendRequest(userId: number, friendshipId: number) {
        const friendship = await this.friendshipsRepository.findOne({
            where: { id: friendshipId, receiverId: userId, status: FriendshipStatus.PENDING },
        });

        if (!friendship) {
            throw new NotFoundException('Friend request not found');
        }

        await this.friendshipsRepository.remove(friendship);
        return { success: true };
    }

    /**
     * Remove friend (unfriend)
     */
    async removeFriend(userId: number, friendId: number) {
        const friendship = await this.friendshipsRepository.findOne({
            where: [
                { senderId: userId, receiverId: friendId, status: FriendshipStatus.ACCEPTED },
                { senderId: friendId, receiverId: userId, status: FriendshipStatus.ACCEPTED },
            ],
        });

        if (!friendship) {
            throw new NotFoundException('Friendship not found');
        }

        await this.friendshipsRepository.remove(friendship);
        return { success: true };
    }

    /**
     * Get user's friends list (accepted only)
     */
    async getFriends(userId: number) {
        const friendships = await this.friendshipsRepository
            .createQueryBuilder('friendship')
            .leftJoinAndSelect('friendship.sender', 'sender')
            .leftJoinAndSelect('friendship.receiver', 'receiver')
            .where(
                '(friendship.senderId = :userId OR friendship.receiverId = :userId) AND friendship.status = :status',
                { userId, status: FriendshipStatus.ACCEPTED }
            )
            .select([
                'friendship.id',
                'friendship.createdAt',
                'friendship.acceptedAt',
                'sender.id',
                'sender.username',
                'sender.avatar',
                'sender.learningLevel',
                'sender.totalXP',
                'sender.level',
                'sender.title',
                'sender.friendId',
                'receiver.id',
                'receiver.username',
                'receiver.avatar',
                'receiver.learningLevel',
                'receiver.totalXP',
                'receiver.level',
                'receiver.title',
                'receiver.friendId',
            ])
            .orderBy('friendship.acceptedAt', 'DESC')
            .getMany();

        // Transform to friend objects
        return friendships.map((f) => {
            const friend = f.senderId === userId ? f.receiver : f.sender;
            return {
                friendshipId: f.id,
                ...friend,
                acceptedAt: f.acceptedAt,
            };
        });
    }

    /**
     * Get pending friend requests (received)
     */
    async getPendingRequests(userId: number) {
        const requests = await this.friendshipsRepository
            .createQueryBuilder('friendship')
            .leftJoinAndSelect('friendship.sender', 'sender')
            .where('friendship.receiverId = :userId AND friendship.status = :status', {
                userId,
                status: FriendshipStatus.PENDING,
            })
            .select([
                'friendship.id',
                'friendship.createdAt',
                'sender.id',
                'sender.username',
                'sender.avatar',
                'sender.learningLevel',
                'sender.level',
                'sender.title',
            ])
            .orderBy('friendship.createdAt', 'DESC')
            .getMany();

        return requests.map((r) => ({
            friendshipId: r.id,
            ...r.sender,
            requestedAt: r.createdAt,
        }));
    }

    /**
     * Get friendship status between two users
     */
    async getFriendshipStatus(userId1: number, userId2: number) {
        return this.friendshipsRepository.findOne({
            where: [
                { senderId: userId1, receiverId: userId2 },
                { senderId: userId2, receiverId: userId1 },
            ],
        });
    }

    /**
     * Get friend count for a user
     */
    async getFriendCount(userId: number) {
        const count = await this.friendshipsRepository
            .createQueryBuilder('friendship')
            .where(
                '(friendship.senderId = :userId OR friendship.receiverId = :userId) AND friendship.status = :status',
                { userId, status: FriendshipStatus.ACCEPTED }
            )
            .getCount();

        return count;
    }
}
