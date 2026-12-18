# Spec: API documentation

## Goal

A client developer can learn and try every endpoint of the API from one OpenAPI description, `docs/openapi.yaml`, shown on a Swagger UI page served by the API itself. The description stays in step with the code: an endpoint change ships together with its description.

The API runs only locally. There is no public deployment.

## Behavior

Done when:

1. `GET /docs` returns a Swagger UI page that shows `docs/openapi.yaml`. It works without a session, in every environment.
2. `GET /docs/openapi.yaml` returns the content of `docs/openapi.yaml` unchanged. It works without a session, in every environment.
3. The description covers all 9 endpoints: `POST /auth/register`, `POST /auth/login`, `POST /auth/logout`, `GET /auth/me`, `GET /media`, `POST /media`, `GET /media/{id}`, `PATCH /media/{id}`, `DELETE /media/{id}`.
4. For each endpoint the description gives its inputs (body, query, path parameters), its success response with status code and body, every error status the current code returns for it (from 400, 401, 404, 409), and examples.
5. The description says how sign-in works: `register` and `login` set the `session` cookie, and every endpoint that needs a session returns 401 without one.
6. The description shows the current behavior of the code, including the cases `PRD.md` lists as open questions, with no "may change" labels. Example: another user's item returns 404 `Media item not found`, the same as a missing item.
7. All text in the description is in English.
8. The request body example of `POST /auth/login` is `demo@example.com` / `password123`, so a user can sign in from the page with one click.
9. "Try it out" is on in every environment and sends real requests to the server that served `/docs`. After a sign-in on the page, `/media` requests run as that user.
10. `npm test` fails when the set of method + path pairs in the description differs from the set of routes the app serves. `/docs` and `/docs/openapi.yaml` are left out of this comparison.
11. `npm test` checks that `/docs` and `/docs/openapi.yaml` respond without a session.
12. The Docs section of `CLAUDE.md` has a line: when an endpoint changes, update `docs/openapi.yaml` in the same change.
13. The API behaves as before: every existing test passes unchanged.

## Edge cases

- The demo user does not exist (a database without the seed): the login example returns 401 `Invalid email or password`. The page itself still works.
- A route is added, removed or renamed without a change to the description: the check from item 10 fails.
- An expired or unknown session cookie: endpoints that need a session return 401, the same as no cookie. `/docs` and `/docs/openapi.yaml` ignore the cookie.
- `POST /auth/logout` without a session returns 204.
- A 400 for a malformed JSON body uses the same error shape as a validation error, with the message under `errors.body`.
- A method other than `GET` or `HEAD` on `/docs` or `/docs/openapi.yaml`, for example `POST /docs`: the same response as any unknown route, 404 `Route not found`. `HEAD` works like `GET`.
- Any other path under `/docs`, for example `/docs/index.html`: 404 `Route not found`. Only the files the Swagger UI page needs are served there.

## Out of scope

- Any change to what the API does.
- Generating the description from the request schemas in code.
- Checking that each response matches the schema in the description.
- Publishing the description to an external service, such as Postman.
- Describing `/docs` and `/docs/openapi.yaml` in the description itself.
- Describing 500 `Internal server error`, and 404 `Route not found` for an unknown path.
