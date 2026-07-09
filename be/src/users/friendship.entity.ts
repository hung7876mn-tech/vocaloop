import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { User } from '../users/user.entity';

export enum FriendshipStatus {
    PENDING = 'pending',
    ACCEPTED = 'accepted',
    BLOCKED = 'blocked',
}

@Entity('friendships')
export class Friendship {
    @PrimaryGeneratedColumn()
    id: number;

    @ManyToOne(() => User, (user) => user.id, { onDelete: 'CASCADE' })
    @JoinColumn({ name: 'senderId' })
    sender: User;

    @Column()
    senderId: number;

    @ManyToOne(() => User, (user) => user.id, { onDelete: 'CASCADE' })
    @JoinColumn({ name: 'receiverId' })
    receiver: User;

    @Column()
    receiverId: number;

    @Column({
        type: 'varchar',
        default: FriendshipStatus.PENDING,
    })
    status: FriendshipStatus;

    @CreateDateColumn()
    createdAt: Date;

    @Column({ nullable: true })
    acceptedAt: Date;
}
