import { DataSource } from 'typeorm';
import * as dotenv from 'dotenv';
import * as path from 'path';

dotenv.config();

const AppDataSource = new DataSource({
    type: 'postgres',
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT) || 5432,
    username: process.env.DB_USERNAME || 'postgres',
    password: process.env.DB_PASSWORD || '123456',
    database: process.env.DB_DATABASE || 'vocabulary_db',
    entities: [path.join(__dirname, '../src/**/*.entity{.ts,.js}')],
});

async function run() {
    await AppDataSource.initialize();

    const userRepo = AppDataSource.getRepository('User');
    const user = await userRepo.findOne({ where: { username: 'tai' } });
    if (user) {
        user.learningLevel = 'B2';
        user.dailyTime = 45;
        user.personalPlan = {
            level: 'B2',
            dailyTime: 45,
            wordsPerDay: 20,
            speaking: 'đầy đủ',
            writing: '1 đoạn',
            srsReviews: 2,
            weeklyWords: 140,
            monthlyWords: 600,
            estimatedLevelUpDays: 42,
            nextLevel: 'C1',
            generatedAt: new Date().toISOString()
        };
        await userRepo.save(user);
        console.log("Updated user's plan to B2 with 20 words!");
    } else {
        console.log("User 'tai' not found");
    }

    await AppDataSource.destroy();
}

run();
