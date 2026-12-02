import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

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
}
