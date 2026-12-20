# Spec: sort the list by rating

## Goal

A user can see their list ordered by rating, highest first or lowest first, to find their best and worst rated items. The default order of the list stays as it is now.

## Behavior

Done when:

1. `GET /media` without the `sort` query parameter returns the list in the current default order: newest to oldest.
2. `GET /media?sort=rating_desc` returns the list ordered by rating from highest to lowest. `GET /media?sort=rating_asc` returns it ordered from lowest to highest.
3. In both directions, items without a rating come after all items with a rating.
4. Items with the same rating, and the items without a rating, keep the default order among themselves: newest to oldest. The rating direction does not change this order.
5. `sort` works together with the `status` filter and with `page` and `perPage`. Pages split the sorted list: page 2 continues where page 1 ends.
6. The response has the same fields as now: `items`, `page`, `perPage`, `totalItems`, `totalPages`. Each item has the same fields as now.
7. Any other `sort` value returns 400 with the same error shape as an invalid `status`, `page` or `perPage`: the message is under `errors.sort`. Values are case-sensitive: `RATING_DESC` returns 400.
8. `sort` sent more than once in one request returns 400, the same as `status` sent more than once today. This holds even when both values are the same.
9. A user sorts only their own items. Another user's items never appear in the list.
10. `docs/openapi.yaml` describes `sort`, its two values, the 400 case and an example.
11. `PRD.md` lists sorting by rating under Features and the sort order rules from items 1 to 4 under Business rules.
12. The API behaves as before when `sort` is absent: every existing test passes unchanged.

## Edge cases

- A completed item without a rating counts as an item without a rating.
- `status=planned` or `status=in_progress` with `sort`: no item has a rating, so the list is in the default order, newest to oldest.
- All items have the same rating: the list is in the default order, newest to oldest.
- An empty list, or a page after the last page: the same response as without `sort`.
- An item changes rating or status between two page requests: the item can move to another page, the same as when an item is added or deleted between requests today.
- An empty value (`sort=`) is not one of the two values: 400.
- A misspelled parameter name, for example `sorting=rating_desc`: ignored, the same as any unknown query parameter today. The list is in the default order, with no error.

## Out of scope

- A `sort` value for the default order. The default order comes only from a request without `sort`.
- Sorting by other fields: title, type, completion date, creation date from oldest to newest.
- Sorting by several fields chosen by the client.
- Filtering by type: a separate task in `ROADMAP.md`.
- Rejecting unknown query parameters: a separate task.
- Any change to the rating rules: a rating is an integer from 1 to 5, and only a completed item has a rating.
- Any change to the order of the list without `sort`.
