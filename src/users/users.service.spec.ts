import { ConflictException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { QueryFailedError } from 'typeorm';
import { NotFoundException } from '../common/business.exception.js';
import { User, UserGender } from './user.entity.js';
import { UsersService } from './users.service.js';

describe('UsersService', () => {
  const repo = {
    create: vi.fn(),
    save: vi.fn(),
    find: vi.fn(),
    findAndCount: vi.fn(),
    findOneBy: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  };

  let service: UsersService;

  beforeEach(async () => {
    vi.clearAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [
        UsersService,
        { provide: getRepositoryToken(User), useValue: repo },
      ],
    }).compile();
    service = moduleRef.get(UsersService);
  });

  /**
   * 构造带时间戳的用户实体。
   */
  function buildUser(overrides: Partial<User> = {}): User {
    return {
      uuid: '11111111-1111-4111-8111-111111111111',
      name: '张三',
      gender: UserGender.Male,
      idCard: '110101199001011234',
      account: 'zhangsan',
      nickname: '三儿',
      email: null,
      createdAt: new Date('2026-01-01T00:00:00.000Z'),
      updatedAt: new Date('2026-01-01T00:00:00.000Z'),
      ...overrides,
    } as User;
  }

  it('creates a user and maps the response', async () => {
    const entity = buildUser();
    repo.create.mockReturnValue(entity);
    repo.save.mockResolvedValue(entity);

    await expect(
      service.create({
        name: '张三',
        gender: UserGender.Male,
        idCard: '110101199001011234',
        account: 'zhangsan',
        nickname: '三儿',
      }),
    ).resolves.toEqual({
      uuid: entity.uuid,
      name: entity.name,
      gender: entity.gender,
      idCard: entity.idCard,
      account: entity.account,
      nickname: entity.nickname,
      email: null,
      createdAt: entity.createdAt,
      updatedAt: entity.updatedAt,
    });
  });

  it('maps unique violations to ConflictException', async () => {
    const driverError = Object.assign(new Error('duplicate'), { code: '23505' });
    repo.create.mockReturnValue({});
    repo.save.mockRejectedValue(
      new QueryFailedError('INSERT', [], driverError),
    );

    await expect(
      service.create({
        name: '张三',
        gender: UserGender.Male,
        idCard: '110101199001011234',
        account: 'zhangsan',
        nickname: '三儿',
      }),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('paginates users with total and default pageSize semantics', async () => {
    const entity = buildUser();
    repo.findAndCount.mockResolvedValue([[entity], 21]);

    await expect(service.findAll({ page: 2, pageSize: 10 })).resolves.toEqual({
      items: [
        {
          uuid: entity.uuid,
          name: entity.name,
          gender: entity.gender,
          idCard: entity.idCard,
          account: entity.account,
          nickname: entity.nickname,
          email: null,
          createdAt: entity.createdAt,
          updatedAt: entity.updatedAt,
        },
      ],
      total: 21,
    });
    expect(repo.findAndCount).toHaveBeenCalledWith({
      order: { account: 'ASC' },
      skip: 10,
      take: 10,
    });
  });

  it('throws NotFoundException when user is missing', async () => {
    repo.findOneBy.mockResolvedValue(null);
    await expect(
      service.findOne('11111111-1111-4111-8111-111111111111'),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('updates via save so updatedAt can refresh automatically', async () => {
    const uuid = '11111111-1111-4111-8111-111111111111';
    const existing = buildUser({ uuid, name: '张三' });
    const saved = buildUser({
      uuid,
      name: '李四',
      updatedAt: new Date('2026-02-01T00:00:00.000Z'),
    });
    repo.findOneBy.mockResolvedValue(existing);
    repo.save.mockResolvedValue(saved);

    await expect(service.update(uuid, { name: '李四' })).resolves.toEqual({
      uuid,
      name: '李四',
      gender: UserGender.Male,
      idCard: '110101199001011234',
      account: 'zhangsan',
      nickname: '三儿',
      email: null,
      createdAt: saved.createdAt,
      updatedAt: saved.updatedAt,
    });
    expect(repo.save).toHaveBeenCalledWith(
      expect.objectContaining({ uuid, name: '李四' }),
    );
  });
});
