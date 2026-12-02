# Python Backend → NestJS Migration Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 将 Flask backend 的 ping / completion、统一信封与 DeepSeek 调用，按语义迁移到当前 NestJS 项目。

**Architecture:** 按功能拆分 `common`（信封、业务码、异常过滤器）、`config`（Zod 环境校验）、`app`（路由与业务）；根模块用 `ConfigModule` + `AiModule.forRootAsync` 组装。全局 `APP_PIPE` / `APP_INTERCEPTOR` / `APP_FILTER` 注册在根模块，保证测试与 `main.ts` 行为一致。

**Tech Stack:** NestJS 12 (ESM)、Vitest、Zod、`@nestjs/config`、`@nestjs/ai`、`@nestjs/resilience`、`ai`、`@ai-sdk/deepseek`、pnpm

**Spec:** `docs/superpowers/specs/2026-12-01-python-backend-migration-design.md`

---

## File map

| Path | Responsibility |
|------|----------------|
| `src/common/http-code.ts` | 业务码枚举 `ApiCode` |
| `src/common/api-response.ts` | `ApiResponse` 类型与工厂 |
| `src/common/business.exception.ts` | `BusinessException` / `FailException` 等 |
| `src/common/envelope.interceptor.ts` | 成功响应包信封 |
| `src/common/business-exception.filter.ts` | 业务异常、校验异常、兜底 → 信封 + HTTP |
| `src/common/envelope.interceptor.spec.ts` | 信封单测 |
| `src/common/business-exception.filter.spec.ts` | 过滤器单测 |
| `src/config/env.schema.ts` | 环境变量 Zod schema |
| `src/app/app.schemas.ts` | completion body schema |
| `src/app/app.service.ts` | 调用 `AiService.generateText` |
| `src/app/app.service.spec.ts` | service 单测（mock Ai） |
| `src/app/app.controller.ts` | `GET /ping`、`POST /app/completion` |
| `src/app/app.module.ts` | `AppFeatureModule` |
| `src/app.module.ts` | 根模块组装 |
| `src/main.ts` | 启动（依赖根模块全局 providers） |
| `.env.example` | 无密钥的环境变量模板 |
| `.env` | 本地密钥（不提交） |
| Delete | `src/app.controller.ts`、`src/app.service.ts`、`src/app.controller.spec.ts` |
| Update | `test/app.e2e-spec.ts`（改为 mock Ai 的轻量冒烟，或删除 Hello World） |
| Update | `.gitignore`（确保忽略 `.env`） |

---

### Task 1: 安装依赖与环境模板

**Files:**
- Create: `.env.example`
- Create: `.env`（从源 backend 复制密钥字段，仅本地）
- Modify: `.gitignore`（确认有 `.env`）
- Modify: `package.json`（由 pnpm 安装写入）

- [ ] **Step 1: 安装依赖**

```bash
cd "c:/Users/tanx/Desktop/study/llm-ops-app"
pnpm add @nestjs/ai @nestjs/resilience @nestjs/config ai @ai-sdk/deepseek zod
```

Expected: 安装成功，`package.json` dependencies 含上述包。若 peer 报错，按报错补齐版本（`@nestjs/ai` 与 `ai` 主版本需匹配；Node ≥ 22）。

- [ ] **Step 2: 确认 Node 版本**

```bash
node -v
```

Expected: `v22.x` 或更高。若低于 22，停止并提示升级后再继续。

- [ ] **Step 3: 写 `.env.example`**

```env
PORT=3000
NODE_ENV=development
DEEPSEEK_API_KEY=
DEEPSEEK_MODEL=deepseek-v4-flash
DEEPSEEK_BASE_URL=https://api.deepseek.com
```

- [ ] **Step 4: 写本地 `.env`（勿提交）**

从 `C:/Users/tanx/Desktop/study/llmOps/backend/.env` 拷贝 `DEEPSEEK_*`，并补上 `PORT` / `NODE_ENV`。确认 `.gitignore` 含 `.env`。

- [ ] **Step 5: Commit（若用户允许提交）**

```bash
git add package.json pnpm-lock.yaml .env.example .gitignore
git commit -m "$(cat <<'EOF'
chore: add Nest AI, config, and DeepSeek dependencies

EOF
)"
```

---

### Task 2: common — 业务码、响应类型、异常类

**Files:**
- Create: `src/common/http-code.ts`
- Create: `src/common/api-response.ts`
- Create: `src/common/business.exception.ts`

- [ ] **Step 1: 创建 `src/common/http-code.ts`**

```typescript
/**
 * API 业务状态码（与 HTTP 状态码配合使用，非 Nest @HttpCode）。
 */
export enum ApiCode {
  SUCCESS = 'success',
  FAIL = 'fail',
  UNAUTHORIZED = 'unauthorized',
  FORBIDDEN = 'forbidden',
  NOT_FOUND = 'not_found',
  VALIDATION_ERROR = 'validation_error',
}
```

- [ ] **Step 2: 创建 `src/common/api-response.ts`**

```typescript
import { ApiCode } from './http-code.js';

/**
 * 统一 API 响应信封。
 */
export interface ApiResponse<T = unknown> {
  code: ApiCode;
  message: string;
  data: T;
}

/**
 * 构造成功信封。
 */
export function successResponse<T>(data: T, message = ''): ApiResponse<T> {
  return { code: ApiCode.SUCCESS, message, data };
}

/**
 * 构造失败信封。
 */
export function errorResponse(
  code: ApiCode,
  message: string,
  data: unknown = {},
): ApiResponse {
  return { code, message, data };
}
```

- [ ] **Step 3: 创建 `src/common/business.exception.ts`**

```typescript
import { HttpStatus } from '@nestjs/common';
import { ApiCode } from './http-code.js';

/**
 * 业务异常基类：携带业务码与对应 HTTP 状态。
 */
export class BusinessException extends Error {
  readonly code: ApiCode;
  readonly httpStatus: number;
  readonly data: unknown;

  constructor(
    message: string,
    code: ApiCode = ApiCode.FAIL,
    httpStatus: number = HttpStatus.INTERNAL_SERVER_ERROR,
    data: unknown = {},
  ) {
    super(message);
    this.name = new.target.name;
    this.code = code;
    this.httpStatus = httpStatus;
    this.data = data;
  }
}

/** 通用失败（HTTP 500）。 */
export class FailException extends BusinessException {
  constructor(message: string, data: unknown = {}) {
    super(message, ApiCode.FAIL, HttpStatus.INTERNAL_SERVER_ERROR, data);
  }
}

/** 参数校验失败（HTTP 400）。 */
export class ValidationErrorException extends BusinessException {
  constructor(message: string, data: unknown = {}) {
    super(message, ApiCode.VALIDATION_ERROR, HttpStatus.BAD_REQUEST, data);
  }
}

/** 未授权（HTTP 401）。 */
export class UnauthorizedException extends BusinessException {
  constructor(message: string, data: unknown = {}) {
    super(message, ApiCode.UNAUTHORIZED, HttpStatus.UNAUTHORIZED, data);
  }
}

/** 禁止访问（HTTP 403）。 */
export class ForbiddenException extends BusinessException {
  constructor(message: string, data: unknown = {}) {
    super(message, ApiCode.FORBIDDEN, HttpStatus.FORBIDDEN, data);
  }
}

/** 资源不存在（HTTP 404）。 */
export class NotFoundException extends BusinessException {
  constructor(message: string, data: unknown = {}) {
    super(message, ApiCode.NOT_FOUND, HttpStatus.NOT_FOUND, data);
  }
}
```

注意：不要从 `@nestjs/common` 再导入同名 `UnauthorizedException` 等到同一文件混用；业务类即上表。

- [ ] **Step 4: Commit（若用户允许）**

```bash
git add src/common/http-code.ts src/common/api-response.ts src/common/business.exception.ts
git commit -m "$(cat <<'EOF'
feat: add API envelope types and business exceptions

EOF
)"
```

---

### Task 3: EnvelopeInterceptor（TDD）

**Files:**
- Create: `src/common/envelope.interceptor.spec.ts`
- Create: `src/common/envelope.interceptor.ts`

- [ ] **Step 1: 写失败测试**

```typescript
import { of, firstValueFrom } from 'rxjs';
import { EnvelopeInterceptor } from './envelope.interceptor.js';
import { ApiCode } from './http-code.js';

describe('EnvelopeInterceptor', () => {
  it('wraps handler data in a success envelope', async () => {
    const interceptor = new EnvelopeInterceptor();
    const next = { handle: () => of({ content: 'hi' }) };

    const result = await firstValueFrom(
      interceptor.intercept({} as never, next),
    );

    expect(result).toEqual({
      code: ApiCode.SUCCESS,
      message: '',
      data: { content: 'hi' },
    });
  });
});
```

- [ ] **Step 2: 跑测试确认失败**

```bash
pnpm exec vitest run src/common/envelope.interceptor.spec.ts
```

Expected: FAIL（模块不存在或类未定义）。

- [ ] **Step 3: 实现 interceptor**

```typescript
import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { Observable, map } from 'rxjs';
import { successResponse } from './api-response.js';

/**
 * 将控制器返回值包装为统一成功信封。
 */
@Injectable()
export class EnvelopeInterceptor implements NestInterceptor {
  intercept(
    _context: ExecutionContext,
    next: CallHandler,
  ): Observable<unknown> {
    return next.handle().pipe(map((data) => successResponse(data ?? {})));
  }
}
```

- [ ] **Step 4: 跑测试确认通过**

```bash
pnpm exec vitest run src/common/envelope.interceptor.spec.ts
```

Expected: PASS

- [ ] **Step 5: Commit（若用户允许）**

```bash
git add src/common/envelope.interceptor.ts src/common/envelope.interceptor.spec.ts
git commit -m "$(cat <<'EOF'
feat: wrap successful responses in API envelope

EOF
)"
```

---

### Task 4: BusinessExceptionFilter（TDD）

**Files:**
- Create: `src/common/business-exception.filter.spec.ts`
- Create: `src/common/business-exception.filter.ts`

- [ ] **Step 1: 写失败测试**

```typescript
import { BadRequestException, HttpStatus } from '@nestjs/common';
import { BusinessExceptionFilter } from './business-exception.filter.js';
import { FailException } from './business.exception.js';
import { ApiCode } from './http-code.js';

function mockHost(status = vi.fn(), json = vi.fn()) {
  const response = { status: status.mockReturnThis(), json };
  return {
    host: {
      switchToHttp: () => ({ getResponse: () => response }),
    } as never,
    status,
    json,
  };
}

describe('BusinessExceptionFilter', () => {
  const filter = new BusinessExceptionFilter();

  it('maps FailException to HTTP 500 and fail code', () => {
    const { host, status, json } = mockHost();
    filter.catch(new FailException('Ping failed'), host);
    expect(status).toHaveBeenCalledWith(HttpStatus.INTERNAL_SERVER_ERROR);
    expect(json).toHaveBeenCalledWith({
      code: ApiCode.FAIL,
      message: 'Ping failed',
      data: {},
    });
  });

  it('maps BadRequestException to validation_error and HTTP 400', () => {
    const { host, status, json } = mockHost();
    filter.catch(
      new BadRequestException({
        message: ['query must be between 5 and 100 characters'],
        error: 'Bad Request',
        statusCode: 400,
      }),
      host,
    );
    expect(status).toHaveBeenCalledWith(HttpStatus.BAD_REQUEST);
    expect(json).toHaveBeenCalledWith(
      expect.objectContaining({
        code: ApiCode.VALIDATION_ERROR,
        message: 'query must be between 5 and 100 characters',
      }),
    );
  });

  it('maps unknown errors to fail and HTTP 500', () => {
    const { host, status, json } = mockHost();
    filter.catch(new Error('boom'), host);
    expect(status).toHaveBeenCalledWith(HttpStatus.INTERNAL_SERVER_ERROR);
    expect(json).toHaveBeenCalledWith(
      expect.objectContaining({
        code: ApiCode.FAIL,
        message: 'boom',
      }),
    );
  });
});
```

- [ ] **Step 2: 跑测试确认失败**

```bash
pnpm exec vitest run src/common/business-exception.filter.spec.ts
```

Expected: FAIL

- [ ] **Step 3: 实现 filter**

```typescript
import {
  ArgumentsHost,
  BadRequestException,
  Catch,
  ExceptionFilter,
  HttpStatus,
} from '@nestjs/common';
import type { Response } from 'express';
import { errorResponse } from './api-response.js';
import { BusinessException } from './business.exception.js';
import { ApiCode } from './http-code.js';

/**
 * 将业务异常、校验异常与未知错误统一为信封响应。
 */
@Catch()
export class BusinessExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost): void {
    const res = host.switchToHttp().getResponse<Response>();

    if (exception instanceof BusinessException) {
      res
        .status(exception.httpStatus)
        .json(
          errorResponse(exception.code, exception.message, exception.data),
        );
      return;
    }

    if (exception instanceof BadRequestException) {
      const body = exception.getResponse();
      const { message, data } = this.normalizeBadRequest(body);
      res
        .status(HttpStatus.BAD_REQUEST)
        .json(errorResponse(ApiCode.VALIDATION_ERROR, message, data));
      return;
    }

    const message =
      exception instanceof Error ? exception.message : 'Internal server error';
    res
      .status(HttpStatus.INTERNAL_SERVER_ERROR)
      .json(errorResponse(ApiCode.FAIL, message, {}));
  }

  /**
   * 从 Nest BadRequestException 载荷中取出首条文案与字段错误。
   */
  private normalizeBadRequest(body: string | object): {
    message: string;
    data: unknown;
  } {
    if (typeof body === 'string') {
      return { message: body, data: {} };
    }
    const record = body as { message?: string | string[] };
    if (Array.isArray(record.message)) {
      return {
        message: record.message[0] ?? 'Validation error',
        data: { errors: record.message },
      };
    }
    if (typeof record.message === 'string') {
      return { message: record.message, data: body };
    }
    return { message: 'Validation error', data: body };
  }
}
```

- [ ] **Step 4: 跑测试确认通过**

```bash
pnpm exec vitest run src/common/business-exception.filter.spec.ts
```

Expected: PASS

- [ ] **Step 5: Commit（若用户允许）**

```bash
git add src/common/business-exception.filter.ts src/common/business-exception.filter.spec.ts
git commit -m "$(cat <<'EOF'
feat: map exceptions to enveloped API errors

EOF
)"
```

---

### Task 5: 环境变量 schema

**Files:**
- Create: `src/config/env.schema.ts`

- [ ] **Step 1: 创建 env schema**

```typescript
import { z } from 'zod';

/**
 * 启动时校验的环境变量 schema。
 */
export const envSchema = z.object({
  PORT: z.coerce.number().int().positive().default(3000),
  NODE_ENV: z
    .enum(['development', 'production', 'test'])
    .default('development'),
  DEEPSEEK_API_KEY: z.string().min(1),
  DEEPSEEK_MODEL: z.string().min(1).default('deepseek-v4-flash'),
  DEEPSEEK_BASE_URL: z.string().url().optional(),
});

export type Env = z.infer<typeof envSchema>;

/**
 * 供 ConfigModule.forRoot({ validate }) 使用。
 */
export function validateEnv(config: Record<string, unknown>): Env {
  return envSchema.parse(config);
}
```

- [ ] **Step 2: Commit（若用户允许）**

```bash
git add src/config/env.schema.ts
git commit -m "$(cat <<'EOF'
feat: validate env with Zod at startup

EOF
)"
```

---

### Task 6: App feature — schema、service（TDD）、controller、module

**Files:**
- Create: `src/app/app.schemas.ts`
- Create: `src/app/app.service.spec.ts`
- Create: `src/app/app.service.ts`
- Create: `src/app/app.controller.ts`
- Create: `src/app/app.module.ts`
- Delete: `src/app.controller.ts`、`src/app.service.ts`、`src/app.controller.spec.ts`

- [ ] **Step 1: 创建 `src/app/app.schemas.ts`**

```typescript
import { z } from 'zod';

/**
 * POST /app/completion 请求体。
 */
export const completionBodySchema = z.object({
  query: z
    .string()
    .trim()
    .min(5, 'query must be between 5 and 100 characters')
    .max(100, 'query must be between 5 and 100 characters'),
});

export type CompletionBody = z.infer<typeof completionBodySchema>;
```

- [ ] **Step 2: 写 AppService 失败测试**

```typescript
import { Test } from '@nestjs/testing';
import { AiService } from '@nestjs/ai';
import { AppService } from './app.service.js';

describe('AppService', () => {
  it('returns content from AiService.generateText', async () => {
    const generateText = vi.fn().mockResolvedValue({ text: 'hello world' });
    const moduleRef = await Test.createTestingModule({
      providers: [
        AppService,
        { provide: AiService, useValue: { generateText } },
      ],
    }).compile();

    const service = moduleRef.get(AppService);
    await expect(service.completion('hello there')).resolves.toEqual({
      content: 'hello world',
    });
    expect(generateText).toHaveBeenCalledWith({
      prompt: 'hello there',
      label: 'app-completion',
    });
  });
});
```

- [ ] **Step 3: 跑测试确认失败**

```bash
pnpm exec vitest run src/app/app.service.spec.ts
```

Expected: FAIL

- [ ] **Step 4: 实现 AppService**

```typescript
import { Injectable } from '@nestjs/common';
import { AiService } from '@nestjs/ai';

/**
 * 应用域业务：补全等。
 */
@Injectable()
export class AppService {
  constructor(private readonly ai: AiService) {}

  /**
   * 调用默认模型完成文本补全。
   */
  async completion(query: string): Promise<{ content: string }> {
    const { text } = await this.ai.generateText({
      prompt: query,
      label: 'app-completion',
    });
    return { content: text };
  }
}
```

- [ ] **Step 5: 跑测试确认通过**

```bash
pnpm exec vitest run src/app/app.service.spec.ts
```

Expected: PASS

- [ ] **Step 6: 实现 controller 与 feature module**

`src/app/app.controller.ts`:

```typescript
import { Body, Controller, Get, Post } from '@nestjs/common';
import { FailException } from '../common/business.exception.js';
import { AppService } from './app.service.js';
import {
  completionBodySchema,
  type CompletionBody,
} from './app.schemas.js';

/**
 * 应用 HTTP 入口（对应原 Flask AppHandler）。
 */
@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  /**
   * 故意失败，用于验证业务异常信封。
   */
  @Get('ping')
  ping(): never {
    throw new FailException('Ping failed');
  }

  /**
   * DeepSeek 文本补全。
   */
  @Post('app/completion')
  completion(
    @Body({ schema: completionBodySchema }) body: CompletionBody,
  ): Promise<{ content: string }> {
    return this.appService.completion(body.query);
  }
}
```

`src/app/app.module.ts`:

```typescript
import { Module } from '@nestjs/common';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';

/**
 * 应用功能模块。
 */
@Module({
  controllers: [AppController],
  providers: [AppService],
})
export class AppFeatureModule {}
```

- [ ] **Step 7: 删除脚手架 Hello World 文件**

删除：

- `src/app.controller.ts`
- `src/app.service.ts`
- `src/app.controller.spec.ts`

- [ ] **Step 8: Commit（若用户允许）**

```bash
git add src/app src/common
git add -u src/app.controller.ts src/app.service.ts src/app.controller.spec.ts
git commit -m "$(cat <<'EOF'
feat: add app completion and ping endpoints

EOF
)"
```

---

### Task 7: 根模块组装 + main

**Files:**
- Modify: `src/app.module.ts`
- Modify: `src/main.ts`
- Modify: `test/app.e2e-spec.ts`
- Modify: `vitest.config.ts`（如需 `test.env`）

- [ ] **Step 1: 重写 `src/app.module.ts`**

```typescript
import { createDeepSeek } from '@ai-sdk/deepseek';
import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_FILTER, APP_INTERCEPTOR, APP_PIPE } from '@nestjs/core';
import { AiModule } from '@nestjs/ai';
import { StandardSchemaValidationPipe } from '@nestjs/common';
import { AppFeatureModule } from './app/app.module.js';
import { BusinessExceptionFilter } from './common/business-exception.filter.js';
import { EnvelopeInterceptor } from './common/envelope.interceptor.js';
import { validateEnv } from './config/env.schema.js';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      validate: validateEnv,
    }),
    AiModule.forRootAsync({
      isGlobal: true,
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const apiKey = config.getOrThrow<string>('DEEPSEEK_API_KEY');
        const modelId = config.getOrThrow<string>('DEEPSEEK_MODEL');
        const baseURL = config.get<string>('DEEPSEEK_BASE_URL');
        const deepseek = createDeepSeek({
          apiKey,
          ...(baseURL ? { baseURL } : {}),
        });
        return {
          models: {
            default: deepseek(modelId),
          },
          defaults: { timeout: '30s' },
        };
      },
    }),
    AppFeatureModule,
  ],
  providers: [
    {
      provide: APP_PIPE,
      useValue: new StandardSchemaValidationPipe(),
    },
    {
      provide: APP_INTERCEPTOR,
      useClass: EnvelopeInterceptor,
    },
    {
      provide: APP_FILTER,
      useClass: BusinessExceptionFilter,
    },
  ],
})
export class AppModule {}
```

若 `StandardSchemaValidationPipe` 的导入路径与当前 `@nestjs/common` 版本不一致，以本机类型定义为准调整。

- [ ] **Step 2: 更新 `src/main.ts`**

```typescript
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  await app.listen(process.env.PORT ?? 3000);
}

await bootstrap();
```

（pipe / interceptor / filter 已由 `APP_*` 提供，不必在 `main` 再挂一遍。）

- [ ] **Step 3: 为 Vitest 提供测试环境变量**

在 `vitest.config.ts` 的 `test` 中增加（或等价方式）：

```typescript
env: {
  DEEPSEEK_API_KEY: 'test-key',
  DEEPSEEK_MODEL: 'deepseek-v4-flash',
  NODE_ENV: 'test',
},
```

`vitest.config.e2e.ts` 同样加上，避免 e2e 启动时 Config 校验失败。

- [ ] **Step 4: 重写轻量 e2e（mock Ai，不打真实 API）**

`test/app.e2e-spec.ts`:

```typescript
import { INestApplication } from '@nestjs/common';
import { AiService } from '@nestjs/ai';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';
import { ApiCode } from '../src/common/http-code.js';

describe('App (e2e)', () => {
  let app: INestApplication<App>;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(AiService)
      .useValue({
        generateText: vi.fn().mockResolvedValue({ text: 'mocked reply' }),
      })
      .compile();

    app = moduleFixture.createNestApplication();
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  it('GET /ping returns fail envelope', async () => {
    const res = await request(app.getHttpServer()).get('/ping');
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
```

注意：若 `AiService` 无法通过 `overrideProvider` 替换（token 特殊），改为在测试模块中只导入 `AppFeatureModule` + 手写 providers（pipe/filter/interceptor + mock Ai），不要调用真实 DeepSeek。

- [ ] **Step 5: 跑全部测试与构建**

```bash
pnpm test
pnpm run test:e2e
pnpm run build
```

Expected: 全部 PASS；build 成功。

- [ ] **Step 6: Commit（若用户允许）**

```bash
git add src/app.module.ts src/main.ts test/app.e2e-spec.ts vitest.config.ts vitest.config.e2e.ts
git commit -m "$(cat <<'EOF'
feat: wire config, AI module, and global envelope pipeline

EOF
)"
```

---

### Task 8: 验收对照

- [ ] **Step 1: 对照 spec 验收标准逐项确认**

| 标准 | 如何验证 |
|------|----------|
| `GET /ping` → 500 + `fail` | e2e 或手动 `curl` |
| 合法 completion → 200 + 信封 + `content` | e2e（mock）或本地真密钥手动测 |
| 非法 query → 400 + `validation_error` | e2e |
| 缺 `DEEPSEEK_API_KEY` 启动失败 | 临时去掉密钥后 `pnpm start` 应抛 Zod 错误 |
| `pnpm test` / `pnpm build` 通过 | Task 7 Step 5 |

- [ ] **Step 2: 可选手动冒烟（需本地 `.env` 真密钥；勿在后台常驻）**

```bash
pnpm start
# 另开终端：
curl -s http://127.0.0.1:3000/ping
curl -s -X POST http://127.0.0.1:3000/app/completion -H "Content-Type: application/json" -d "{\"query\":\"hello world\"}"
# 测完后结束该进程（不要后台挂起）
```

---

## Spec coverage self-check

| Spec 项 | 对应 Task |
|---------|-----------|
| `/ping` 故意失败 | Task 6 controller + Task 7 e2e |
| `/app/completion` + query 5–100 | Task 6 schemas/controller + Task 7 e2e |
| `{ code, message, data }` + HTTP 对齐 | Task 2–4 |
| `@nestjs/config` + Zod env | Task 5 + Task 7 |
| `@nestjs/ai` + DeepSeek | Task 1 + Task 7 |
| 信封 / filter / service 测试 | Task 3、4、6、7 |
| 不做流式/Agent/DB/鉴权/OpenAPI/Observe | 全计划未包含 |
| 删除 Hello World | Task 6 Step 7 |

## Placeholder / consistency notes

- 业务码枚举名用 `ApiCode`（避免与 Nest `@HttpCode` 混淆）；响应字段值仍为 `success` / `fail` 等，与 spec 一致。
- 功能模块类名 `AppFeatureModule`，根模块仍为 `AppModule`。
- Commit 步骤标注「若用户允许」：执行时遵循用户「未要求则不提交」规则；用户明确要求提交时再执行 commit 步骤。
