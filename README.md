# Express.js TypeScript Boilerplate

A production-oriented Express 5 API starter written in TypeScript. It includes
validated environment configuration, Helmet security headers, CORS, Pino
request logging, request tracing, rate limiting, typed Zod validation,
centralized error handling, graceful shutdown, and a traced native `fetch`
helper.

## Features

- Express 5 application and server setup
- Strict TypeScript configuration with ES modules
- Zod environment validation at startup
- Helmet security headers
- Origin allowlist-based CORS
- Pino structured logging with `pino-pretty`
- Request IDs via `x-request-id`
- AsyncLocalStorage-backed request context
- General and authentication-oriented rate limiters
- Typed request validation for params, query, and body
- Centralized operational and unexpected error responses
- Native `fetch` wrapper with propagation, timeout, and upstream error handling
- Graceful SIGINT/SIGTERM shutdown

## Tech Stack

| Area            | Technology            |
| --------------- | --------------------- |
| Runtime         | Node.js               |
| Framework       | Express 5             |
| Language        | TypeScript 6, ES2022  |
| Validation      | Zod 4                 |
| Logging         | Pino and pino-http    |
| Security        | Helmet                |
| CORS            | cors                  |
| Rate limiting   | express-rate-limit    |
| Package manager | pnpm                  |
| Tooling         | tsx, ESLint, Prettier |

## Project Structure

```text
src/
├── app.ts                     # Express middleware and route composition
├── server.ts                  # HTTP listener and process lifecycle
├── config/
│   ├── env.ts                 # Zod environment schema and startup validation
│   └── cors.config.ts         # CORS origin policy
├── middlewares/
│   ├── validate-request.ts    # Zod parsing and typed request middleware
│   ├── http-logger.ts         # Request IDs and Pino HTTP logging
│   └── error-handler.ts       # Final centralized error handler
├── routes/
│   └── user-routes.ts         # Example user routes
├── types/
│   └── express.d.ts           # Express request type augmentation
├── utils/
│   ├── AppError.ts            # Operational application error class
│   ├── http-client.ts         # Traced outbound fetch helper
│   ├── logger.ts              # Shared Pino logger
│   ├── request-context.ts     # AsyncLocalStorage request context
│   └── rate-limiter.ts        # API and authentication limiters
└── zod-schemas.ts             # Reusable Zod schemas
```

## Getting Started

### Prerequisites

- Node.js 18 or newer (Node.js native `fetch` is used)
- pnpm

Install pnpm with Corepack or your preferred pnpm installation method:

```bash
corepack enable
pnpm install
```

### Environment Configuration

Copy the example values below into a local `.env` file. Do not commit real
secrets. `.env` and local environment variants are ignored by Git.

```dotenv
NODE_ENV=development
PORT=3000
LOG_LEVEL=debug

DATABASE_URL=postgresql://user:password@localhost:5432/app
JWT_SECRET=replace-this-with-a-secret-at-least-32-chars

CORS_ORIGINS=["http://localhost:3000","http://127.0.0.1:3000"]
ENABLE_SWAGGER=false
```

| Variable         | Required | Default                                           | Description                                                           |
| ---------------- | -------- | ------------------------------------------------- | --------------------------------------------------------------------- |
| `NODE_ENV`       | No       | `development`                                     | One of `development`, `production`, or `test`.                        |
| `PORT`           | No       | `3000`                                            | HTTP port. The server also rejects ports outside 1–65535.             |
| `LOG_LEVEL`      | No       | `debug` in development/test, `info` in production | Pino level: `fatal`, `error`, `warn`, `info`, `debug`, or `trace`.    |
| `DATABASE_URL`   | Yes      | None                                              | Valid URL string. Reserved for future database integration.           |
| `JWT_SECRET`     | Yes      | None                                              | String of at least 32 characters. Reserved for future authentication. |
| `CORS_ORIGINS`   | No       | `["http://localhost:3000"]`                       | JSON array of allowed browser origins.                                |
| `ENABLE_SWAGGER` | No       | `false`                                           | Validated feature flag; Swagger UI is not currently mounted.          |

The application exits during startup if environment validation fails.

## Install and Run

```bash
pnpm install
pnpm dev
```

The development command watches `src/server.ts` and restarts on source changes.
The server listens on `PORT` and logs the active port.

Production-style flow:

```bash
pnpm build
pnpm start
```

`pnpm build` emits JavaScript, source maps, and type declarations to `dist/`.
`pnpm start` runs `dist/server.js`.

## Available Scripts

| Command          | Purpose                                           |
| ---------------- | ------------------------------------------------- |
| `pnpm dev`       | Start the TypeScript server with `tsx` watch mode |
| `pnpm build`     | Compile the project with `tsc -p tsconfig.json`   |
| `pnpm typecheck` | Type-check source files without emitting output   |
| `pnpm start`     | Run the compiled server                           |
| `pnpm lint`      | Lint the `src` directory                          |
| `pnpm lint:fix`  | Apply ESLint fixes                                |
| `pnpm format`    | Format TypeScript source files with Prettier      |

No test script or test framework is included yet.

## HTTP API

All API routes are prefixed with `/api/v1`.

| Method | Path            | Rate limit          | Description                           |
| ------ | --------------- | ------------------- | ------------------------------------- |
| `GET`  | `/`             | None                | Return a basic welcome message        |
| `GET`  | `/health`       | None                | Return application health status      |
| `GET`  | `/api/v1/users` | General API limiter | Example user route                    |
| `POST` | `/api/v1/users` | General API limiter | Example validated user creation route |

### Root

```http
GET /
```

```json
{
  "message": "Hello World!"
}
```

### Health

The health endpoint is intentionally registered before the API rate limiters so
load balancers are not throttled.

```http
GET /health
```

```json
{
  "status": "ok"
}
```

### Example User Routes

```http
GET /api/v1/users
```

```json
{
  "message": "User route is working!"
}
```

```http
POST /api/v1/users
Content-Type: application/json
x-request-id: optional-caller-id

{
  "email": "user@example.com",
  "age": 18
}
```

The example `POST` handler validates:

- `body.email`: valid email address
- `body.age`: integer at least 18
- `params.userId`: string
- `query.page`: integer at least 1, default 1
- `query.limit`: integer from 1 to 100, default 10

The params/query/body middleware is generic and strongly typed. A route that
needs params should include route parameters, for example
`POST /api/v1/users/:userId`, and pass the corresponding Zod schema.

## Request Processing

The middleware order is significant:

1. Trust the first reverse proxy in production.
2. Add Helmet security headers.
3. Apply the CORS allowlist.
4. Generate or propagate a request ID and start Pino HTTP logging.
5. Parse JSON and URL-encoded bodies with a 1 MB JSON limit.
6. Exclude `/health` from rate limiting.
7. Apply API limits to `/api/v1`.
8. Apply the stricter auth limiter to `/api/v1/auth`.
9. Mount application routes.
10. Convert unmatched routes to a 404 `AppError`.
11. Return the final centralized error response.

### Request IDs

If a caller supplies `x-request-id`, that value is reused. Otherwise, the server
generates a UUID. The ID is:

- Added to `res` as `x-request-id`
- Stored on `req.id`
- Included in structured logs
- Propagated by `tracedFetch`
- Returned in JSON error and rate-limit responses

## Validation

`createTypedHandler` combines Zod validation with an Express handler:

```ts
import { createTypedHandler } from '../middlewares/validate-request.js';
import { createUserSchema, querySchema } from '../zod-schemas.js';

router.post(
  '/users',
  ...createTypedHandler(
    { body: createUserSchema, query: querySchema },
    (req, res) => {
      const { email, age } = req.validated.body;
      res.status(201).json({ email, age });
    },
  ),
);
```

Validated values are available under `req.validated`. JSON request bodies are
replaced with the parsed value, while Express 5 read-only query objects remain
unchanged and are exposed only through `req.validated.query`.

Zod validation errors currently fall through to the centralized error handler
as regular `Error` instances. The payload's HTTP status and public message will
depend on the error type as it propagates through the application.

## Logging

The shared Pino logger:

- Uses the configured `LOG_LEVEL`
- Adds `requestId` and optionally `userId` from AsyncLocalStorage
- Redacts `authorization`, `cookie`, `password`, and `token` fields
- Outputs human-readable `pino-pretty` transport logs

Set `userId` in request context where authentication is added:

```ts
import { requestContext } from './utils/request-context.js';

requestContext.run({ requestId: 'req-123', userId: 'user-456' }, () => {
  // Application and outbound work
});
```

## Rate Limiting

The general API limiter allows:

- 1,000 requests per 15-minute window in development/test
- 100 requests per 15-minute window in production

The `/api/v1/auth` limiter allows 10 failed requests per 15-minute window.
Successful requests are excluded from that count with
`skipSuccessfulRequests: true`. This limiter is ready for future auth routes,
but no auth route is mounted by default.

Rate-limit responses use standard `draft-8` `RateLimit-*` headers and do not
expose legacy `X-RateLimit-*` headers.

## CORS

CORS origins are parsed from `CORS_ORIGINS` as a JSON array. Requests with no
`Origin` header are allowed, such as curl and server-to-server clients. Browser
requests must use an allowlisted origin.

Allowed methods:

- GET
- POST
- PUT
- PATCH
- DELETE
- OPTIONS

Allowed headers include `Content-Type`, `Authorization`, and `x-request-id`.
The response exposes `x-request-id`.

## Error Responses

Operational HTTP errors can be created with `AppError`:

```ts
throw new AppError('Resource not found', 404);
```

The centralized handler returns:

```json
{
  "status": "fail",
  "requestId": "550e8400-e29b-41d4-a716-446655440000",
  "message": "Resource not found",
  "stack": "N/A"
}
```

- `4xx` responses use `status: "fail"`
- `5xx` responses use `status: "error"`
- Stack traces are included outside production
- Production stack traces are replaced with `"N/A"`
- The active Pino logger warns for 4xx and errors for 5xx

An unknown route returns 404. CORS rejection returns 403.

## Outbound HTTP Helper

Use `tracedFetch` for service-to-service calls:

```ts
import { tracedFetch } from './utils/http-client.js';

interface BillingProfile {
  plan: string;
  active: boolean;
}

const billing = await tracedFetch<BillingProfile>(
  'https://billing.internal/profile',
  {
    method: 'GET',
    timeoutMs: 10_000,
  },
);
```

`tracedFetch`:

- Uses the current request ID when available
- Sends JSON bodies as JSON
- Adds `Content-Type: application/json` automatically for body requests
- Times out after 10 seconds by default
- Returns `504` as `AppError` on timeout
- Maps upstream `5xx` responses to `502`
- Returns upstream `4xx` status codes as `AppError`
- Expects upstream success responses to contain JSON

## Graceful Shutdown

The server handles:

- `uncaughtException`
- `unhandledRejection`
- `SIGTERM`
- `SIGINT`

Shutdown closes the HTTP listener and exits. If connections do not close within
10 seconds, the process forcibly exits with status 1.

## Development Notes

- Source imports use `.js` extensions because `module: nodenext` maps them to
  emitted JavaScript files.
- Strict mode includes `noUncheckedIndexedAccess`, exact optional properties,
  unused checks, and no implicit returns.
- Prettier uses 80-character print width, 2-space indentation, semicolons, and
  single quotes.
- ESLint uses type-checked rules and rejects floating and mismatched promises.
- `.env` is required for startup because `DATABASE_URL` and `JWT_SECRET` are
  mandatory in the environment schema.

## Build Verification

Run the local quality checks:

```bash
pnpm typecheck
pnpm lint
pnpm build
```

---

```mermaid
%% Generated by https://gitdiagram.com/Abhijit47/express-js-typescript-boilerplate
flowchart TD

subgraph group_runtime["API Runtime"]
  node_server["Server Lifecycle<br/>[server.ts]"]
  node_app["Express App<br/>[app.ts]"]
end

subgraph group_request["Request Handling"]
  node_routes["User Routes<br/>[user-routes.ts]"]
  node_validation["Typed Validation"]
  node_schemas["Zod Schemas<br/>[zod-schemas.ts]"]
  node_cors["CORS Policy<br/>[cors.config.ts]"]
  node_rate["Rate Limits<br/>[rate-limiter.ts]"]
end

subgraph group_observability["Tracing &amp; Logging"]
  node_http_log["HTTP Logging<br/>[http-logger.ts]"]
  node_context["Request Context<br/>[request-context.ts]"]
  node_logger["Logger<br/>[logger.ts]"]
  node_outbound["Traced HTTP Client<br/>[http-client.ts]"]
end

subgraph group_support["Configuration &amp; Errors"]
  node_errors["Error Handler<br/>[error-handler.ts]"]
  node_app_error["AppError<br/>[AppError.ts]"]
  node_env["Environment Config<br/>[env.ts]"]
end

node_client(("HTTP Client"))
node_upstream(("Upstream Service"))

node_client -->|"sends requests"| node_server
node_server -->|"listens with"| node_app
node_app -->|"mounts routes"| node_routes
node_routes -->|"creates handler"| node_validation
node_routes -->|"validates with"| node_schemas
node_app -->|"configures CORS"| node_cors
node_app -->|"applies limits"| node_rate
node_app -->|"installs logger"| node_http_log
node_app -->|"installs last"| node_errors
node_http_log -->|"uses context"| node_context
node_http_log -->|"logs requests"| node_logger
node_logger -->|"reads context"| node_context
node_outbound -->|"reads context"| node_context
node_outbound -->|"logs calls"| node_logger
node_outbound -->|"sends HTTP"| node_upstream
node_errors -->|"recognizes errors"| node_app_error
node_errors -->|"logs failures"| node_logger
node_app -->|"creates 404"| node_app_error
node_app -->|"reads settings"| node_env
node_server -->|"reads port"| node_env
node_logger -->|"reads log config"| node_env
node_rate -->|"sets limits"| node_env
node_cors -->|"checks origins"| node_env

click node_server "https://github.com/abhijit47/express-js-typescript-boilerplate/blob/main/src/server.ts"
click node_app "https://github.com/abhijit47/express-js-typescript-boilerplate/blob/main/src/app.ts"
click node_routes "https://github.com/abhijit47/express-js-typescript-boilerplate/blob/main/src/routes/user-routes.ts"
click node_validation "https://github.com/abhijit47/express-js-typescript-boilerplate/blob/main/src/middlewares/validate-request.ts"
click node_schemas "https://github.com/abhijit47/express-js-typescript-boilerplate/blob/main/src/zod-schemas.ts"
click node_cors "https://github.com/abhijit47/express-js-typescript-boilerplate/blob/main/src/config/cors.config.ts"
click node_rate "https://github.com/abhijit47/express-js-typescript-boilerplate/blob/main/src/utils/rate-limiter.ts"
click node_http_log "https://github.com/abhijit47/express-js-typescript-boilerplate/blob/main/src/middlewares/http-logger.ts"
click node_context "https://github.com/abhijit47/express-js-typescript-boilerplate/blob/main/src/utils/request-context.ts"
click node_logger "https://github.com/abhijit47/express-js-typescript-boilerplate/blob/main/src/utils/logger.ts"
click node_outbound "https://github.com/abhijit47/express-js-typescript-boilerplate/blob/main/src/utils/http-client.ts"
click node_errors "https://github.com/abhijit47/express-js-typescript-boilerplate/blob/main/src/middlewares/error-handler.ts"
click node_app_error "https://github.com/abhijit47/express-js-typescript-boilerplate/blob/main/src/utils/AppError.ts"
click node_env "https://github.com/abhijit47/express-js-typescript-boilerplate/blob/main/src/config/env.ts"

classDef toneNeutral fill:#f8fafc,stroke:#334155,stroke-width:1.5px,color:#0f172a
classDef toneBlue fill:#dbeafe,stroke:#2563eb,stroke-width:1.5px,color:#172554
classDef toneAmber fill:#fef3c7,stroke:#d97706,stroke-width:1.5px,color:#78350f
classDef toneMint fill:#dcfce7,stroke:#16a34a,stroke-width:1.5px,color:#14532d
classDef toneRose fill:#ffe4e6,stroke:#e11d48,stroke-width:1.5px,color:#881337
classDef toneIndigo fill:#e0e7ff,stroke:#4f46e5,stroke-width:1.5px,color:#312e81
classDef toneTeal fill:#ccfbf1,stroke:#0f766e,stroke-width:1.5px,color:#134e4a
class node_server,node_app,node_client toneBlue
class node_routes,node_validation,node_schemas,node_cors,node_rate toneAmber
class node_http_log,node_context,node_logger,node_outbound toneMint
class node_errors,node_app_error,node_env toneRose
class node_upstream toneIndigo
```
