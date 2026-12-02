import { createDeepSeek } from '@ai-sdk/deepseek';
import {
  Module,
  StandardSchemaValidationPipe,
} from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_FILTER, APP_INTERCEPTOR, APP_PIPE } from '@nestjs/core';
import { AiModule } from '@nestjs/ai';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AppFeatureModule } from './app/app.module.js';
import { BusinessExceptionFilter } from './common/business-exception.filter.js';
import { EnvelopeInterceptor } from './common/envelope.interceptor.js';
import { validateEnv } from './config/env.schema.js';
import { UsersModule } from './users/users.module.js';

/**
 * 根模块：配置、Postgres、DeepSeek AI、功能模块与全局信封管道/拦截器/过滤器。
 */
@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      validate: validateEnv,
    }),
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        type: 'postgres' as const,
        host: config.getOrThrow<string>('POSTGRES_HOST'),
        port: config.getOrThrow<number>('POSTGRES_PORT'),
        username: config.getOrThrow<string>('POSTGRES_USER'),
        password: config.getOrThrow<string>('POSTGRES_PASSWORD'),
        database: config.getOrThrow<string>('POSTGRES_DB'),
        autoLoadEntities: true,
        synchronize: false,
      }),
    }),
    AiModule.forRootAsync({
      isGlobal: true,
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const apiKey = config.getOrThrow<string>('DEEPSEEK_API_KEY');
        const modelId = config.getOrThrow<string>('DEEPSEEK_MODEL');
        const baseURL = config.get<string>('DEEPSEEK_BASE_URL');
        const deepseek = createDeepSeek({
          apiKey,
          ...(baseURL ? { baseURL } : {}),
        });
        return {
          models: {
            default: deepseek(modelId),
          },
          defaults: { timeout: '30s' },
        };
      },
    }),
    AppFeatureModule,
    UsersModule,
  ],
  providers: [
    {
      provide: APP_PIPE,
      useValue: new StandardSchemaValidationPipe(),
    },
    {
      provide: APP_INTERCEPTOR,
      useClass: EnvelopeInterceptor,
    },
    {
      provide: APP_FILTER,
      useClass: BusinessExceptionFilter,
    },
  ],
})
export class AppModule {}
