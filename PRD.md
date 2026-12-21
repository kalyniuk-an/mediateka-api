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

- An item type is one of: book, movie, series, game.
- An item status is one of: planned, in progress, completed. A new item without a status is planned.
- A title is 1 to 100 characters after leading and trailing spaces are removed.
- When an item becomes completed, the API sets its completion date to the current time. The user cannot set this date.
- While an item stays completed, its completion date does not change. Its rating stays unless a new rating is sent.
- When an item stops being completed, the API removes its rating and its completion date. A rating sent with a non-completed status is rejected.
- Another user's item returns 404 "not found", the same as an item that does not exist.
- An email address is registered only once. Email addresses are compared in lower case.
- A password is at least 8 characters.
- A session lasts 7 days.
- The list shows 20 items per page by default, 100 at most.

## Open questions

The product owner has not decided these yet. The current behaviour stays until they decide.

1. Can the user remove the rating of a completed item? Now they cannot.
2. What happens to the completion date when an item stops being completed? Now it is removed.
3. Can the user set the completion date, for example "finished last year"? Now they cannot.
4. Which status code does another user's item return? Now 404. The rule only says that users never see each other's items.
5. Which language do error messages use? Now English.
