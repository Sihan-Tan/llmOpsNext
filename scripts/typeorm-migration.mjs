/**
 * TypeORM 迁移 CLI 包装：过滤 pnpm 转发的字面量 `--`，并补齐 generate 所需的 -d。
 *
 * 用法：
 *   node scripts/typeorm-migration.mjs create src/migrations/AddXxx
 *   node scripts/typeorm-migration.mjs generate src/migrations/AddXxx
 */
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const cli = path.join(root, 'node_modules', 'typeorm', 'cli.js');
const dataSource = path.join(root, 'dist', 'database', 'data-source.js');

const [command, ...rawArgs] = process.argv.slice(2);
const args = rawArgs.filter((arg) => arg !== '--');

/**
 * 执行 TypeORM CLI，继承当前 stdio。
 */
function run(nodeArgs) {
  const result = spawnSync(process.execPath, nodeArgs, {
    cwd: root,
    stdio: 'inherit',
    env: process.env,
  });
  process.exit(result.status ?? 1);
}

if (command === 'create') {
  const migrationPath = args[0];
  if (!migrationPath) {
    console.error('用法: pnpm migration:create -- src/migrations/AddXxx');
    process.exit(1);
  }
  run([cli, 'migration:create', migrationPath, ...args.slice(1)]);
} else if (command === 'generate') {
  const migrationPath = args[0];
  if (!migrationPath) {
    console.error('用法: pnpm migration:generate -- src/migrations/AddXxx');
    process.exit(1);
  }
  // data-source 内通过 dotenv 读取 `.env`，无需 --env-file
  run([cli, 'migration:generate', migrationPath, '-d', dataSource, ...args.slice(1)]);
} else {
  console.error('未知命令，仅支持 create | generate');
  process.exit(1);
}
