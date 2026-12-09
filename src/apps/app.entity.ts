/*
 * @Author: xtan tanxuan@163.com
 * @Date: 2026-12-03 10:52:36
 * @LastEditors: xtan
 * @LastEditTime: 2026-12-09 17:02:32
 * @Description: 应用实体。
 */
import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity('app')
export class App {
  /**
   * 主键 UUID。
   * 自动生成，使用 uuid 策略。
   */
  @PrimaryGeneratedColumn('uuid', { name: 'pk_app_id' })
  id!: string;

  /**
   * 应用名称。
   */
  @Column({ type: 'varchar', length: 50 })
  name!: string;

  /**
   * 应用所属账号 ID（普通索引，便于按账号查询）。
   */
  @Index('idx_app_account_id')
  @Column({ type: 'uuid', name: 'account_id' })
  accountId!: string;

  /**
   * 应用描述。
   */
  @Column({ type: 'varchar', length: 255 })
  description!: string;

  /**
   * 应用图标。
   */
  @Column({ type: 'varchar', length: 255 })
  icon!: string;

  /**
   * 应用配置。
   */
  @Column({ type: 'jsonb', nullable: true })
  config!: Record<string, unknown> | null;

  /**
   * 创建时间。
   */
  @CreateDateColumn({
    name: 'created_at',
    type: 'timestamptz',
    update: false, // 创建后不可修改
    precision: 0,
  })
  createdAt!: Date;

  /**
   * 更新时间。
   */
  @UpdateDateColumn({
    name: 'updated_at',
    type: 'timestamptz',
    precision: 0,
  })
  updatedAt!: Date;
}
