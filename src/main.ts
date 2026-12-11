/*
 * @Author: xtan tanxuan@163.com
 * @Date: 2026-12-01 16:23:00
 * @LastEditors: xtan
 * @LastEditTime: 2026-12-03 15:08:46
 * @Description: file content
 */
import { NestFactory } from '@nestjs/core';
import { loadEnv } from './config/load-env.js';
import { RootModule } from './app.module.js';

loadEnv();

async function bootstrap() {
  const app = await NestFactory.create(RootModule);
  await app.listen(process.env.PORT ?? 3000);
}
await bootstrap();
