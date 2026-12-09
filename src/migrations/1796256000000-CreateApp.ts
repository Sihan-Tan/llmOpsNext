import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * 创建 app 表（含 account_id 索引与秒级时间戳）。
 * 对应原先手工 SQL：src/migrations/2026-12-03-create-app.sql。
 */
export class CreateApp1796256000000 implements MigrationInterface {
  name = 'CreateApp1796256000000';

  /**
   * 升级：创建扩展、表、索引与注释。
   */
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`CREATE EXTENSION IF NOT EXISTS pgcrypto`);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS app (
        pk_app_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        name VARCHAR(50) NOT NULL,
        account_id UUID NOT NULL,
        description VARCHAR(255) NOT NULL,
        icon VARCHAR(255) NOT NULL,
        config JSONB,
        created_at TIMESTAMPTZ(0) NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ(0) NOT NULL DEFAULT NOW()
      )
    `);

    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS idx_app_account_id ON app (account_id)`,
    );

    await queryRunner.query(`COMMENT ON TABLE app IS '应用表'`);
    await queryRunner.query(
      `COMMENT ON COLUMN app.pk_app_id IS '主键 UUID，自动生成'`,
    );
    await queryRunner.query(`COMMENT ON COLUMN app.name IS '应用名称'`);
    await queryRunner.query(
      `COMMENT ON COLUMN app.account_id IS '应用所属账号 ID（普通索引，便于按账号查询）'`,
    );
    await queryRunner.query(
      `COMMENT ON COLUMN app.description IS '应用描述'`,
    );
    await queryRunner.query(`COMMENT ON COLUMN app.icon IS '应用图标'`);
    await queryRunner.query(
      `COMMENT ON COLUMN app.config IS '应用配置（JSONB，可空）'`,
    );
    await queryRunner.query(
      `COMMENT ON COLUMN app.created_at IS '创建时间（精度到秒）'`,
    );
    await queryRunner.query(
      `COMMENT ON COLUMN app.updated_at IS '更新时间（精度到秒）'`,
    );
    await queryRunner.query(
      `COMMENT ON INDEX idx_app_account_id IS '按账号查询应用的普通索引'`,
    );
  }

  /**
   * 降级：删除 app 表（索引随表删除）。不撤销 pgcrypto 扩展。
   */
  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS app`);
  }
}
