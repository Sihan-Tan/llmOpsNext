-- users 表：对应 User 实体
CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS users (
  uuid UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(50) NOT NULL,
  gender VARCHAR(20) NOT NULL,
  id_card VARCHAR(18) NOT NULL,
  account VARCHAR(50) NOT NULL,
  nickname VARCHAR(50) NOT NULL,
  CONSTRAINT users_id_card_key UNIQUE (id_card),
  CONSTRAINT users_account_key UNIQUE (account)
);
