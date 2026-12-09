import { Module, StandardSchemaValidationPipe } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_FILTER, APP_INTERCEPTOR, APP_PIPE } from '@nestjs/core';
import { TypeOrmModule } from '@nestjs/typeorm';

import { BusinessExceptionFilter } from './common/business-exception.filter.js';
import { EnvelopeInterceptor } from './common/envelope.interceptor.js';
import { validateEnv } from './config/env.schema.js';
import { LlmModule } from './llm/llm.module.js';

import { AppModule } from './apps/app.module.js';
import { ChatModule } from './chat/chat.module.js';

/**
 * 根模块：配置、Postgres、LangChain LLM、功能模块与全局信封管道/拦截器/过滤器。
 */
@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      // 数据库 / 大模型等配置从项目根 `.env` 读取（dotenv）
      envFilePath: '.env',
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
    LlmModule,
    AppModule,
    ChatModule,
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
