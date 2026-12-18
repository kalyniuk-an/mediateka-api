# mediateka-api

REST API for a personal list of books, movies, series and games. Express 5, Prisma 7 on SQLite, Zod 4, TypeScript run directly by Node 24 (no build step).

## Docs

- `PRD.md`: read before you change what the API does for users (media items, status, rating, completion date, sign-up, login, access to items) or add a feature or rule. It lists the business rules and the open questions that need the user's decision.
- `ROADMAP.md`: read when you choose the next task or when a change touches a planned task.
- `docs/openapi.yaml`: the API description, served at `/docs`. Update it in the same change as any endpoint change; `npm test` fails when its endpoints differ from the routes.
- `specs/`: one spec per feature. Read the feature's spec before you plan, implement or change that feature.

## Checks

Run all four before you report a change. All passed on 2026-12-18.

- `npm run lint`
- `npm run typecheck`
- `npm run format:check`
- `npm test`: deletes and recreates `test.db`, then runs Vitest. It leaves `dev.db` alone.

## Reuse before you write new code

A new route follows the chain router → `validate(...)` → controller → service. Use these:

- `validate({ body, query, params })` in `src/middleware/validate.ts`. The parsed body replaces `req.body`. The parsed query and params go to `res.locals.query` and `res.locals.params`; read them there, typed with `Response<unknown, { query: ... }>` as in `src/media/media.controller.ts`.
- `authenticate` and `getAuthUser(res)` in `src/middleware/authenticate.ts` for the signed-in user. Session cookie helpers live in the same file.
- `applyCompletionRule` in `src/media/completion-rule.ts` for every write of `status`, `rating` or `completedAt`.
- `mediaSelect` in `src/media/media.service.ts` for the fields an item returns.
- `hashToken` in `src/helpers/hash-token.ts` for session tokens.
- Errors: throw `createError(status, message)` from `http-errors`, or a `ZodError`. `errorHandler` in `src/middleware/error-handler.ts` turns both into JSON.
- Schemas in `src/media/media.schema.ts` (`mediaTypeSchema`, `mediaStatusSchema`, `ratingSchema`, `createMediaSchema`, `updateMediaSchema`, `listMediaQuerySchema`, `mediaIdParamsSchema`) and `src/auth/auth.schema.ts` (`registerSchema`, `loginSchema`). Build new schemas from these parts. Write body schemas with `z.strictObject`, so unknown keys return 400.

## Traps

- Scope every media query by `userId`, including update and delete. Another user's item returns 404 `Media item not found`, the same as a missing item.
- The database accepts any integer in `rating` and any `completedAt`. Only `ratingSchema` and `applyCompletionRule` enforce the rating rules, so route every rating or status change through them.
- Relative imports end in `.ts` (`import { x } from "./x.ts"`). `tsconfig.json` allows only erasable syntax: use union types and `as const` objects instead of `enum`, `namespace` and constructor parameter properties.
- The Prisma client is generated into `generated/prisma/` (gitignored). Import enums and types from there. After a change to `prisma/schema.prisma`, run `npx prisma generate`.
- Controllers have no try/catch. Express 5 sends a rejected promise to `errorHandler`; let errors propagate.
- `errorHandler` formats every `HttpError` with status 400 as a body error (`errors.body`), not only malformed JSON.
- In the HTTP tests (`*.router.test.ts`), each test starts with `prisma.user.deleteMany()`; sessions and items are deleted with the user. Use `request.agent(app)` to keep the session cookie between requests.
- `npm run db:reset` wipes `dev.db` and reseeds it. The seed creates `demo@example.com` / `password123` and fails if that user already exists.
