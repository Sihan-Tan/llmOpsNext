# Python backend → NestJS 语义迁移设计

**日期：** 2026-12-01  
**状态：** 待用户审阅  
**源项目：** `C:\Users\tanx\Desktop\study\llmOps\backend`（Flask）  
**目标项目：** `llm-ops-app`（NestJS 12 / ESM / Vitest）

## 1. 目标与决策

将现有 Flask LLM Ops 后端的能力按模块迁移到当前 Nest 项目，采用**语义迁移**而非 1:1 兼容。

| 决策点 | 选择 |
|--------|------|
| API 风格 | Nest 惯用写法（校验 pipe、异常过滤器、按功能分模块） |
| LLM | `@nestjs/ai` + `@ai-sdk/deepseek` |
| 响应格式 | 保留 `{ code, message, data }`，且与 HTTP 状态码对齐 |
| `/ping` | 故意失败，用于验证业务异常与信封 |
| 结构策略 | 按功能模块拆分（`common` / `config` / `app` + `AiModule`） |

## 2. 范围

### 纳入

- `GET /ping`：抛出业务失败异常
- `POST /app/completion`：校验 `query`（5–100 字符）后调用 DeepSeek，返回 `{ content }`
- 统一响应信封、业务码、业务异常与全局过滤器
- `@nestjs/config` + Zod 环境变量校验
- 聚焦单元/轻量集成测试（信封、过滤器、service mock）

### 不纳入（本轮）

- 流式输出、Agent / tools、数据库、鉴权、OpenAPI、Observe
- 原 `app.py`、`test.py` 脚本迁移
- 与旧 Flask 客户端的严格契约兼容（例如一律 HTTP 200）

## 3. 架构与模块

```
src/
  main.ts
  app.module.ts
  common/
    http-code.ts
    api-response.ts
    business.exception.ts
    envelope.interceptor.ts
    business-exception.filter.ts
  config/
    env.schema.ts
  app/
    app.module.ts
    app.controller.ts
    app.service.ts
    app.schemas.ts
```

| Python | Nest |
|--------|------|
| `Router` + `AppHandler` | `app/` controller + service |
| `pkg/response` + `exception` | `common/` |
| `FlaskConfig` + `.env` | `@nestjs/config` + `env.schema.ts` |
| `OpenAI(DeepSeek)` | `AiModule.forRootAsync` + `@ai-sdk/deepseek` |
| Injector | Nest DI |

脚手架自带 Hello World controller/service 删除或并入 `app/`，避免双根路由。

`AppModule` 组装：`ConfigModule`、`AiModule.forRootAsync`、`AppFeatureModule`（及 common 的全局 interceptor / filter 注册）。

## 4. API / 信封 / 错误处理

### 路由

| 方法 | 路径 | 行为 |
|------|------|------|
| `GET` | `/ping` | 抛出 `FailException` |
| `POST` | `/app/completion` | body `{ query }` → 模型补全 → `{ content }` |

### 成功响应

HTTP 200，body：

```json
{ "code": "success", "message": "", "data": { "content": "..." } }
```

由 `EnvelopeInterceptor` 包装控制器返回值。

### 业务码与 HTTP

| `code` | HTTP | 场景 |
|--------|------|------|
| `success` | 200 | 正常 |
| `validation_error` | 400 | Zod / 参数校验失败 |
| `unauthorized` | 401 | 预留 |
| `forbidden` | 403 | 预留 |
| `not_found` | 404 | 预留 |
| `fail` | 500 | `FailException`、未预期错误；`/ping` |

失败体同样为 `{ code, message, data }`。校验失败时 `message` 取第一条错误文案，`data` 可含字段级错误。

### 校验

- 全局 `StandardSchemaValidationPipe`
- `query`：字符串，trim 后长度 5–100

### 异常流

1. `BusinessException` → filter → 信封 + 上表 HTTP 状态
2. 校验失败 → `validation_error` + 400
3. 其它异常 → `fail` + 500（开发环境可保留更详细 `message`）

## 5. LLM / 配置

### 依赖

- `@nestjs/ai`、`@nestjs/resilience`、`ai`、`zod`
- `@ai-sdk/deepseek`
- `@nestjs/config`

### 环境变量

| 变量 | 说明 |
|------|------|
| `PORT` | 默认 `3000` |
| `NODE_ENV` | `development` / `production` |
| `DEEPSEEK_API_KEY` | 必填 |
| `DEEPSEEK_MODEL` | 默认 `deepseek-v4-flash` |
| `DEEPSEEK_BASE_URL` | 可选；传入 `createDeepSeek({ baseURL })` |

密钥仅来自环境 / 本地 `.env`，不写入仓库。从源项目复制本地 `.env` 时只作开发使用。

`AiModule.forRootAsync` 用 `ConfigService` 创建 `default` 模型；`AppService` 调用：

```ts
ai.generateText({ prompt: query, label: 'app-completion' })
```

将 `text` 映射为 `{ content }`。

### 数据流

`POST /app/completion` → Zod 校验 → `AppService` → `AiService.generateText` → interceptor 包信封。

## 6. 测试

1. 信封 interceptor：成功数据包装为 `code: success`
2. 异常 filter：`FailException` → 500 + `fail`；校验失败 → 400 + `validation_error`
3. `AppService`：mock `AiService`，断言 completion 返回 `{ content }`
4. 可选：controller 对 `/ping` 与非法 body 的轻量冒烟

不做本轮大而全 e2e。

## 7. 风险与约束

- `@nestjs/ai` 需要 Node.js 22+ 与匹配的 `ai` 主版本；实现前以当前文档与已发布包为准核对。
- DeepSeek 模型 ID 以配置为准，默认 `deepseek-v4-flash`。
- 信封 interceptor 与异常 filter 的注册顺序需保证：成功走 interceptor，失败走 filter（过滤器不经过成功拦截器的「包装」路径）。

## 8. 验收标准

- `GET /ping` 返回 HTTP 500，body `code` 为 `fail`
- `POST /app/completion` 合法 `query` 时返回 200 + 信封 + `data.content`
- `query` 过短/过长/缺失时返回 400 + `validation_error`
- 缺少 `DEEPSEEK_API_KEY` 时应用启动失败（配置校验）
- 相关单元测试通过；`pnpm test` / `pnpm build` 通过
