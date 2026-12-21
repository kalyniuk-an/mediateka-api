# Spec: filter the list by type

## Goal

A user can see only the items of one type in their list, for example only books, to find what to read, watch or play next. The list without this filter stays as it is now.

## Behavior

Done when:

1. `GET /media?type=<type>` returns only the user's items of that type. The type is one of: `book`, `movie`, `series`, `game`.
2. `GET /media` without `type` returns the list as it does now.
3. `type` works together with `status`. For example, `GET /media?type=book&status=completed` returns only the user's completed books.
4. `type` works together with `sort`. The filtered list follows the same order rules as the whole list: newest to oldest by default, or by rating when `sort` is sent.
5. `type` works together with `page` and `perPage`. Pages split the filtered list: page 2 continues where page 1 ends. `totalItems` and `totalPages` count only the items of that type.
6. When the user has no items of that type, the response is 200 with an empty `items`.
7. The response has the same fields as now: `items`, `page`, `perPage`, `totalItems`, `totalPages`. Each item has the same fields as now.
8. Any value other than the four types returns 400 with the same error shape as an invalid `status` or `sort`: the message is under `errors.type`. Values are case-sensitive: `Book` returns 400. An empty value (`type=`) returns 400.
9. `type` sent more than once in one request returns 400, the same as `status` or `sort` sent more than once today. This holds even when both values are the same.
10. A user filters only their own items. Another user's items never appear in the list.
11. `docs/openapi.yaml` describes `type`, its four values, the 400 case and an example.
12. `PRD.md` lists filtering by type under Features.
13. The API behaves as before when `type` is absent: every existing test passes unchanged.

## Edge cases

- `type` and `status` together match no item, for example no completed games: 200 with an empty `items`.
- `type=book&type=movie`: 400, by item 9.
- `type=Book`, `type=podcast`, `type=`: 400, by item 8.
- A page after the last page of the filtered list: the same response as a page after the last page without `type`.
- An item changes type between two page requests: the item can move into or out of the filtered pages, the same as when an item is added or deleted between requests today.
- A misspelled parameter name, for example `types=book`: ignored, the same as any unknown query parameter today. The response is the whole list, with no error.

## Out of scope

- Several types in one request, for example books or movies.
- A filter for all types except one, for example everything except games.
- Search by title, and filters by other fields.
- The number of items of each type.
- New types, or changes to the four existing types.
- Rejecting unknown query parameters: a separate task.
- Any change to the list when `type` is absent.
- A business rule for the type filter in `PRD.md`. The line under Features is enough.
