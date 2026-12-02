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

  it('creates a user and maps the response', async () => {
    const entity = {
      uuid: '11111111-1111-4111-8111-111111111111',
      name: '张三',
      gender: UserGender.Male,
      idCard: '110101199001011234',
      account: 'zhangsan',
      nickname: '三儿',
    };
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
    ).resolves.toEqual(entity);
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
    const entity = {
      uuid: '11111111-1111-4111-8111-111111111111',
      name: '张三',
      gender: UserGender.Male,
      idCard: '110101199001011234',
      account: 'zhangsan',
      nickname: '三儿',
    };
    repo.findAndCount.mockResolvedValue([[entity], 21]);

    await expect(
      service.findAll({ page: 2, pageSize: 10 }),
    ).resolves.toEqual({
      items: [entity],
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

  it('updates with repository.update and returns the mapped user', async () => {
    const uuid = '11111111-1111-4111-8111-111111111111';
    repo.update.mockResolvedValue({ affected: 1 });
    repo.findOneBy.mockResolvedValue({
      uuid,
      name: '李四',
      gender: UserGender.Female,
      idCard: '110101199001011234',
      account: 'zhangsan',
      nickname: '三儿',
    });

    await expect(service.update(uuid, { name: '李四' })).resolves.toEqual({
      uuid,
      name: '李四',
      gender: UserGender.Female,
      idCard: '110101199001011234',
      account: 'zhangsan',
      nickname: '三儿',
    });
    expect(repo.update).toHaveBeenCalledWith({ uuid }, { name: '李四' });
  });
});
