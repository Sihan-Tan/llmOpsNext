-- app 表：对应 App 实体（含 account_id 索引与秒级时间戳）
CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS app (
  pk_app_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(50) NOT NULL,
  account_id UUID NOT NULL,
  description VARCHAR(255) NOT NULL,
  icon VARCHAR(255) NOT NULL,
  config JSONB,
  created_at TIMESTAMPTZ(0) NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ(0) NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_app_account_id ON app (account_id);

COMMENT ON TABLE app IS '应用表';
COMMENT ON COLUMN app.pk_app_id IS '主键 UUID，自动生成';
COMMENT ON COLUMN app.name IS '应用名称';
COMMENT ON COLUMN app.account_id IS '应用所属账号 ID（普通索引，便于按账号查询）';
COMMENT ON COLUMN app.description IS '应用描述';
COMMENT ON COLUMN app.icon IS '应用图标';
COMMENT ON COLUMN app.config IS '应用配置（JSONB，可空）';
COMMENT ON COLUMN app.created_at IS '创建时间（精度到秒）';
COMMENT ON COLUMN app.updated_at IS '更新时间（精度到秒）';
COMMENT ON INDEX idx_app_account_id IS '按账号查询应用的普通索引';
