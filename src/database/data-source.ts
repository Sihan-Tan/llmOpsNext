import 'reflect-metadata';
import { DataSource } from 'typeorm';
import { loadEnv } from '../config/load-env.js';

loadEnv();

/**
 * 读取必填环境变量（由 dotenv 从 `.env` 注入）。
 */
function requiredEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`缺少环境变量 ${name}`);
  }
  return value;
}

/**
 * TypeORM CLI 专用 DataSource（migration:run / revert / generate）。
 * 不经过 Nest DI；发布流水线在应用启动前单独执行升级。
 */
const AppDataSource = new DataSource({
  type: 'postgres',
  host: requiredEnv('POSTGRES_HOST'),
  port: Number(process.env.POSTGRES_PORT ?? 5432),
  username: requiredEnv('POSTGRES_USER'),
  password: requiredEnv('POSTGRES_PASSWORD'),
  database: requiredEnv('POSTGRES_DB'),
  entities: ['dist/**/*.entity.js'],
  migrations: ['dist/migrations/*.js'],
  synchronize: false,
});

export default AppDataSource;
