// src/main.ts
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { Logger } from '@nestjs/common';

async function bootstrap() {
  const logger = new Logger('Bootstrap');
  const app = await NestFactory.create(AppModule);
  await app.listen(4001);
  logger.log('🤖 EduBot ishga tushdi!');
  logger.log('📚 Matematika bloklari: 4 ta (har birida 10 ta masala)');
  logger.log('👨‍🏫 Ustoz-Student xabar tizimi faol');
}

bootstrap();
