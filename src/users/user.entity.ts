import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

/**
 * 用户性别。
 */
export enum UserGender {
  Male = 'male',
  Female = 'female',
  Unknown = 'unknown',
}

/**
 * 用户表实体。
 */
@Entity('users')
export class User {
  /**
   * 主键 UUID。
   */
  @PrimaryGeneratedColumn('uuid')
  uuid!: string;

  /**
   * 姓名。
   */
  @Column({ type: 'varchar', length: 50 })
  name!: string;

  /**
   * 性别。
   */
  @Column({ type: 'varchar', length: 20 })
  gender!: UserGender;

  /**
   * 身份证号。
   */
  @Column({ name: 'id_card', type: 'varchar', length: 18, unique: true })
  idCard!: string;

  /**
   * 登录账号。
   */
  @Column({ type: 'varchar', length: 50, unique: true })
  account!: string;

  /**
   * 昵称。
   */
  @Column({ type: 'varchar', length: 50 })
  nickname!: string;

  /**
   * 邮箱（可空）。
   */
  @Column({ type: 'varchar', length: 255, unique: true, nullable: true })
  email!: string | null;

  /**
   * 创建时间（插入时由 TypeORM 自动写入，精度到秒）。
   */
  @CreateDateColumn({
    name: 'created_at',
    type: 'timestamptz',
    precision: 0,
  })
  createdAt!: Date;

  /**
   * 更新时间（保存时由 TypeORM 自动刷新，精度到秒）。
   */
  @UpdateDateColumn({
    name: 'updated_at',
    type: 'timestamptz',
    precision: 0,
  })
  updatedAt!: Date;
}
