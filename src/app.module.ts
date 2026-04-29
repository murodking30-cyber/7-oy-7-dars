// src/app.module.ts
import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TelegrafModule } from 'nestjs-telegraf';
import { BotUpdate } from './telegram/bot.update';
import { StorageService } from './database/storage.service';
import { MathService } from './math/math.service';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
    }),
    TelegrafModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: (configService: ConfigService) => ({
        token: configService.get<string>('TELEGRAM_BOT_TOKEN'),
        middlewares: [],
      }),
      inject: [ConfigService],
    }),
  ],
  providers: [
    BotUpdate,
    StorageService,
    MathService,
  ],
})
export class AppModule {}
