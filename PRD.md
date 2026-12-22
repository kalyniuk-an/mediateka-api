# mediateka-api: product requirements

## Product

A REST API where one person keeps a personal list of books, movies, series and games. There is no frontend; clients call the API over HTTP.

## Users

- Each user account belongs to one person.
- Each user has one personal list.
- There are no roles: no admins, no shared lists.

## Features

- Sign up, log in, log out, and see the current user. The session is kept in a cookie.
- Add an item to the list: title, type, status, and a rating for completed items.
- View one item, or view the list page by page, filtered by status and by type, and sorted by rating.
- Change an item.
- Delete an item.

There are no other features.

## Business rules

### Confirmed by the product owner

1. A user sees and changes only their own items. Users never see each other's items.
2. A rating is an integer from 1 to 5.
3. Only a completed item has a rating.
4. Any status can change to any other status.
5. By default, the list is sorted from newest to oldest.
6. The user can sort the list by rating, from highest to lowest or from lowest to highest.
7. When the list is sorted by rating, items without a rating come last, in both directions.
8. When the list is sorted by rating, items with the same rating, and items without a rating, are sorted from newest to oldest.
9. There are no other product rules. For example, two items can have the same title.

### Implemented in code, not separately confirmed

- An item type is one of: book, movie, series, game. (`prisma/schema.prisma:11-16`, `src/media/media.schema.ts:4`)
- An item status is one of: planned, in progress, completed. A new item without a status is planned. (`prisma/schema.prisma:18-22`, `src/media/media.schema.ts:5`, `src/media/media.schema.ts:16`)
- A title is 1 to 100 characters after leading and trailing spaces are removed. (`src/media/media.schema.ts:7`)
- When an item becomes completed, the API sets its completion date to the current time. The user cannot set this date. (`src/media/completion-rule.ts:43`, `src/media/media.schema.ts:13-18`, `src/media/media.schema.ts:21-26`)
- While an item stays completed, its completion date does not change. Its rating stays unless a new rating is sent. (`src/media/completion-rule.ts:35-41`)
- When an item stops being completed, the API removes its rating and its completion date. A rating sent with a non-completed status is rejected. (`src/media/completion-rule.ts:22-33`)
- Another user's item returns 404 "not found", the same as an item that does not exist. (`src/media/media.service.ts:13`, `src/media/media.service.ts:87-93`, `src/media/media.service.ts:120`, `src/media/media.service.ts:140-145`)
- An email address is registered only once. Email addresses are compared in lower case. (`prisma/schema.prisma:26`, `src/auth/auth.service.ts:48-53`, `src/auth/auth.schema.ts:3`)
- A password is at least 8 characters. (`src/auth/auth.schema.ts:7`)
- A session lasts 7 days. (`src/auth/auth.service.ts:9`, `src/auth/auth.service.ts:32`, `src/auth/auth.service.ts:91-94`, `src/middleware/authenticate.ts:27`)
- The list shows 20 items per page by default, 100 at most. (`src/media/media.schema.ts:38`)

## Open questions

The product owner has not decided these yet. The current behaviour stays until they decide.

1. Can the user remove the rating of a completed item? Now they cannot.
2. What happens to the completion date when an item stops being completed? Now it is removed.
3. Can the user set the completion date, for example "finished last year"? Now they cannot.
4. Which status code does another user's item return? Now 404. The rule only says that users never see each other's items.
5. Which language do error messages use? Now English.
