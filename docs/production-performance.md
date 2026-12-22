# Production operations

## Checks

Run `bun run typecheck`, `bun run lint`, `bun test`, and `bun run build` in CI. The test suite includes a synthetic 200-request concurrency test. It exercises the local capacity limiter without calling an AI provider or a database.

## Deployment

Generate the Prisma client with `bunx prisma generate` and apply checked-in migrations using `bunx prisma migrate deploy` against the intended deployment database. Review the new conversation and message indexes with the database operator before deploying to a large existing database, since index creation can hold locks.

The application exposes `/api/health` for process liveness and `/api/ready` for database readiness. The current application routing requires a signed-in request for these endpoints. Configure an authenticated deployment probe or use the hosting platform's process probe. Readiness does not verify the external AI provider.

## Capacity

`DB_POOL_MAX` defaults to 5 connections per process. Size the total across all replicas below the database connection budget. `AI_MAX_CONCURRENT` defaults to 24 active AI requests per process, and `AI_MAX_WAITING` defaults to 48 queued requests. Requests wait up to 1.5 seconds before receiving a busy response with a retry hint.

These limits are local to each process. Multiple replicas require capacity planning against the provider's shared quotas and database limits. Studio projects and preferences currently use browser storage and do not synchronize across devices.

Before a public launch, run staging tests with multiple signed-in accounts, real PostgreSQL and a test AI provider account. Measure response latency, error rates, connection usage, provider quotas and behavior during rolling restarts. The synthetic test does not establish production throughput.
