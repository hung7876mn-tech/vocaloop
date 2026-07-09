import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { VocabularySetsModule } from './vocabulary-sets/vocabulary-sets.module';
import { VocabulariesModule } from './vocabularies/vocabularies.module';
import { GamesModule } from './games/games.module';
import { DashboardModule } from './dashboard/dashboard.module';
import { PonyoModule } from './ponyo/ponyo.module';

function readEnv(name: string, fallback: string, isProduction: boolean): string {
    const value = process.env[name]?.trim();
    if (value) return value;
    if (isProduction) {
        throw new Error(`${name} is required in production.`);
    }
    return fallback;
}

function parsePort(value: string | undefined, fallback: number): number {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : fallback;
}

@Module({
    imports: [
        (() => {
            const isProduction = process.env.NODE_ENV === 'production';
            const synchronize =
                process.env.DB_SYNCHRONIZE !== undefined
                    ? process.env.DB_SYNCHRONIZE === 'true'
                    : !isProduction;
            const dbHost = readEnv('DB_HOST', 'localhost', isProduction);
            const dbPort = parsePort(readEnv('DB_PORT', '5432', isProduction), 5432);
            const dbUsername = readEnv('DB_USERNAME', 'postgres', isProduction);
            const dbPassword = readEnv('DB_PASSWORD', '123456', isProduction);
            const dbName = readEnv('DB_DATABASE', 'vocabulary_db', isProduction);
            // Tự động bật SSL nếu host không phải localhost (tức là đang dùng DB trên mây)
            const isCloudDb = dbHost !== 'localhost' && dbHost !== '127.0.0.1';

            return TypeOrmModule.forRoot({
                type: 'postgres',
                host: dbHost,
                port: dbPort,
                username: dbUsername,
                password: dbPassword,
                database: dbName,
                entities: [__dirname + '/**/*.entity{.ts,.js}'],
                synchronize,
                ssl: isCloudDb ? { rejectUnauthorized: false } : false,
            });
        })(),
        AuthModule,
        UsersModule,
        VocabularySetsModule,
        VocabulariesModule,
        GamesModule,
        DashboardModule,
        PonyoModule,
    ],
})
export class AppModule { }
