import 'dotenv/config';
import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import * as express from 'express';
import { join } from 'path';
import { newDb, DataType } from 'pg-mem';

// In-memory PostgreSQL for local development when DB_TYPE=pgmem
if (process.env.DB_TYPE?.trim().toLowerCase() === 'pgmem') {
    const db = newDb();
    db.public.registerFunction({
        name: 'version',
        args: [],
        returns: DataType.text,
        implementation: () => 'PostgreSQL 14.0 on x86_64-pc-linux-gnu, compiled by gcc',
    });
    db.public.registerFunction({
        name: 'current_database',
        args: [],
        returns: DataType.text,
        implementation: () => 'vocabulary_db',
    });
    const pgAdapter = db.adapters.createPg();
    const Module = require('module');
    const originalRequire = Module.prototype.require;
    Module.prototype.require = function (id: string) {
        if (id === 'pg' || id === 'pg-native') {
            return pgAdapter;
        }
        return originalRequire.apply(this, arguments as any);
    };
}

async function bootstrap() {
    const { AppModule } = await import('./app.module');
    const app = await NestFactory.create(AppModule);

    // Render tự động cấp PORT qua biến môi trường, không được hardcode 3000
    const port = process.env.PORT || 3000;

    // CORS: cho phép tất cả origin để FE ở Vercel có thể gọi vào
    app.enableCors({
        origin: true, // Cho phép tất cả origin (kể cả Vercel)
        methods: 'GET,HEAD,PUT,PATCH,POST,DELETE,OPTIONS',
        credentials: true,
    });

    app.use('/uploads', express.static(join(__dirname, '..', 'uploads')));

    app.useGlobalPipes(new ValidationPipe());

    // Bắt buộc phải listen trên 0.0.0.0 để Render có thể detect cổng
    await app.listen(port, '0.0.0.0');
    console.log(`Server running on port ${port}`);
}
bootstrap();
