# giscus-ro

A read-only fork of [giscus](https://github.com/giscus/giscus). The widget only
displays discussions; it never signs users in or writes to GitHub.

## What read-only mode does

Controlled by `READ_ONLY` in [`lib/readonly.ts`](lib/readonly.ts), which is on
unless `NEXT_PUBLIC_GISCUS_READ_ONLY=false` is set at build time.

Server:

- `/api/oauth/authorize`, `/api/oauth/authorized`, `/api/oauth/token` return 404.
- `POST /api/discussions` (create discussion) returns 405.
- `GET /api/discussions` and `GET /api/discussions/categories` ignore any
  `Authorization` header and always read with the app installation token.
- `/widget` ignores the `session` query parameter.
- `GET /api/discussions` answers a missing discussion with HTTP 200 and
  `{ "error": "Discussion not found", "notFound": true }` instead of 404, so
  that pages without a discussion don't log errors in the browser console.

Widget UI:

- No comment box, sign-in button, or reply boxes. In their place is a
  "Comment on GitHub" button linking to the discussion. It is hidden when the
  discussion is locked.
- When no discussion exists for the page, the widget renders nothing at all.
- Reactions and upvotes are shown as counts only; the add-reaction menu is hidden.

`GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET` and `ENCRYPTION_PASSWORD` are unused
in read-only mode and can be left unset. `GITHUB_APP_ID` and
`GITHUB_PRIVATE_KEY` are still required. The GitHub App only needs
Discussions: read-only.

## Branches and syncing with upstream

- `main`: this fork (read-only by default).
- `upstream`: unmodified mirror of `giscus/giscus` `main`.

The upstream code is kept in place and only guarded, so merges stay small:

```bash
git remote add upstream https://github.com/giscus/giscus.git   # once
git fetch upstream
git push origin upstream/main:refs/heads/upstream
git checkout main
git merge upstream/main
```

After merging, `grep -rn READ_ONLY components pages lib` lists every guard, to
check none was dropped and that new upstream write paths are covered.
