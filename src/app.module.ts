import { createDeepSeek } from '@ai-sdk/deepseek';
import { AiModule } from '@nestjs/ai';
import { Module, StandardSchemaValidationPipe } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_FILTER, APP_INTERCEPTOR, APP_PIPE } from '@nestjs/core';
import { TypeOrmModule } from '@nestjs/typeorm';

import { BusinessExceptionFilter } from './common/business-exception.filter.js';
import { EnvelopeInterceptor } from './common/envelope.interceptor.js';
import { validateEnv } from './config/env.schema.js';

import { AppModule } from './apps/app.module.js';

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
        // 仅登记迁移位置；升级/降级走 CLI（见 package.json migration:*），避免多实例启动时竞态
        migrations: ['dist/migrations/*.js'],
        migrationsRun: false,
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
    AppModule,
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
export class RootModule {}
