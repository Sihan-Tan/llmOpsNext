import { FakeModel, overrideModels } from '@nestjs/ai/testing';
import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { DataSource } from 'typeorm';
import { AppModule } from '../src/app.module.js';
import { ApiCode } from '../src/common/http-code.js';

describe('App (e2e)', () => {
  let app: INestApplication<App>;

  beforeEach(async () => {
    const model = new FakeModel(['mocked reply']);
    const moduleFixture: TestingModule = await overrideModels(
      Test.createTestingModule({ imports: [AppModule] }),
      { default: model },
    ).compile();

    app = moduleFixture.createNestApplication();
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  it('connects to PostgreSQL via TypeORM', () => {
    const dataSource = app.get(DataSource);
    expect(dataSource.isInitialized).toBe(true);
  });

  it('GET /app/ping returns fail envelope', async () => {
    const res = await request(app.getHttpServer()).get('/app/ping');
    expect(res.status).toBe(500);
    expect(res.body.code).toBe(ApiCode.FAIL);
    expect(res.body.message).toBe('Ping failed');
  });

  it('POST /app/completion returns success envelope', async () => {
    const res = await request(app.getHttpServer())
      .post('/app/completion')
      .send({ query: 'hello world' });
    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      code: ApiCode.SUCCESS,
      message: '',
      data: { content: 'mocked reply' },
    });
  });

  it('POST /app/completion rejects short query', async () => {
    const res = await request(app.getHttpServer())
      .post('/app/completion')
      .send({ query: 'hi' });
    expect(res.status).toBe(400);
    expect(res.body.code).toBe(ApiCode.VALIDATION_ERROR);
  });
});
