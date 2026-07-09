import 'dotenv/config';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ValidationPipe } from '@nestjs/common';
import * as express from 'express';
import { join } from 'path';

async function bootstrap() {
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
