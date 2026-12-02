import { FakeModel, overrideModels } from '@nestjs/ai/testing';
import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';
import { ApiCode } from '../src/common/http-code.js';
import { UserGender } from '../src/users/user.entity.js';

describe('Users (e2e)', () => {
  let app: INestApplication<App>;
  const suffix = Date.now().toString();
  const payload = {
    name: '张三',
    gender: UserGender.Male,
    idCard: `11010119900101${suffix.slice(-4)}`,
    account: `user_${suffix}`,
    nickname: '三儿',
    email: `user_${suffix}@example.com`,
  };

  beforeAll(async () => {
    const model = new FakeModel(['unused']);
    const moduleFixture: TestingModule = await overrideModels(
      Test.createTestingModule({ imports: [AppModule] }),
      { default: model },
    ).compile();

    app = moduleFixture.createNestApplication();
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('supports create / list / get / update / delete', async () => {
    const created = await request(app.getHttpServer())
      .post('/user/users')
      .send(payload);
    expect(created.status).toBe(201);
    expect(created.body.code).toBe(ApiCode.SUCCESS);
    expect(created.body.data).toMatchObject({
      name: payload.name,
      gender: payload.gender,
      idCard: payload.idCard,
      account: payload.account,
      nickname: payload.nickname,
      email: payload.email,
    });
    expect(created.body.data.uuid).toBeTruthy();
    expect(created.body.data.createdAt).toBeTruthy();
    expect(created.body.data.updatedAt).toBeTruthy();

    const uuid = created.body.data.uuid as string;
    const createdAt = created.body.data.createdAt as string;

    const listed = await request(app.getHttpServer()).get('/user/users');
    expect(listed.status).toBe(200);
    expect(listed.body.code).toBe(ApiCode.SUCCESS);
    expect(typeof listed.body.data.total).toBe('number');
    expect(listed.body.data.total).toBeGreaterThanOrEqual(1);
    expect(listed.body.data.items.length).toBeLessThanOrEqual(10);
    expect(
      listed.body.data.items.some(
        (item: { uuid: string }) => item.uuid === uuid,
      ),
    ).toBe(true);

    const paged = await request(app.getHttpServer()).get(
      '/user/users?page=1&pageSize=1',
    );
    expect(paged.status).toBe(200);
    expect(paged.body.data.items).toHaveLength(1);
    expect(paged.body.data.total).toBeGreaterThanOrEqual(1);

    const one = await request(app.getHttpServer()).get(`/user/${uuid}`);
    expect(one.status).toBe(200);
    expect(one.body.data.account).toBe(payload.account);

    await new Promise((resolve) => setTimeout(resolve, 20));

    const updated = await request(app.getHttpServer())
      .patch(`/user/${uuid}`)
      .send({ nickname: '新昵称' });
    expect(updated.status).toBe(200);
    expect(updated.body.data.nickname).toBe('新昵称');
    expect(updated.body.data.createdAt).toBe(createdAt);
    expect(new Date(updated.body.data.updatedAt).getTime()).toBeGreaterThanOrEqual(
      new Date(createdAt).getTime(),
    );

    const removed = await request(app.getHttpServer()).delete(`/user/${uuid}`);
    expect(removed.status).toBe(200);
    expect(removed.body.data).toEqual({ uuid });

    const missing = await request(app.getHttpServer()).get(`/user/${uuid}`);
    expect(missing.status).toBe(404);
    expect(missing.body.code).toBe(ApiCode.NOT_FOUND);
  });
});
