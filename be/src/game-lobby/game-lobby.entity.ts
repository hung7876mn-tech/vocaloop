import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn } from 'typeorm';

@Entity('game_lobbies')
export class GameLobby {
    @PrimaryGeneratedColumn()
    id: number;

    @Column()
    hostId: number; // User ID của người tạo phòng

    @Column({ nullable: true })
    guestId: number; // User ID của người được mời

    @Column({ default: 'waiting' })
    status: string; // waiting, accepted, rejected, cancelled, in_game

    @Column({ default: 'twin_puzzle' })
    gameType: string;

    @Column({ type: 'jsonb', nullable: true })
    gameData: any; // Lưu game state, difficulty levels

    @CreateDateColumn()
    createdAt: Date;

    @Column({ nullable: true })
    acceptedAt: Date;

    @Column({ nullable: true })
    completedAt: Date;

    @Column({ nullable: true })
    hostSocketId: string;

    @Column({ nullable: true })
    guestSocketId: string;
}
