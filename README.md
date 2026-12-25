# Backtrace

[![CI](https://github.com/Atif-Bakhsh/backtrace-security/actions/workflows/ci.yml/badge.svg)](https://github.com/Atif-Bakhsh/backtrace-security/actions/workflows/ci.yml)

**Find out whether a compromised npm package ever reached your code: when, through which pull request, and for how long.**

When a package is hijacked, scanners tell you about the code you have today. They cannot tell you about the version you merged on Monday and replaced on Wednesday. Git remembers. Backtrace reads the past versions of `package-lock.json` on the default branch and makes that history searchable.

![Overview listing well-known npm attacks and which repositories each one reached](docs/images/overview.jpg)

The whole app is in English and Arabic:

![Arabic search result showing when debug 4.4.2 was present](docs/images/search-arabic.jpg)

## Try it

Requires Node.js 22.13 or newer, pnpm 11, git, and Docker.

```bash
docker compose up -d
pnpm install
cp apps/api/.env.example apps/api/.env
pnpm run setup   # build the API, create tables, add sample repositories
pnpm dev
```

Open [localhost:3000/overview](http://localhost:3000/overview) to see which well-known attacks reached the sample repositories, or search for `debug` `4.4.2`. Arabic is at [localhost:3000/ar](http://localhost:3000/ar). The API reference is at [localhost:3001/api/docs](http://localhost:3001/api/docs).

The four sample repositories have invented teams but use package versions from real incidents. Only their names and versions are written to lockfiles. Nothing is downloaded or installed. You can also add any public GitHub repository by its URL. No API key is needed.

To run everything in containers instead:

```bash
docker compose --profile app up --build -d --wait
docker compose exec api node dist/scripts/seed-demo.js   # add sample repositories
```

## How it works

```mermaid
flowchart LR
    Web[Next.js] --> API[NestJS API]
    API --> PG[(PostgreSQL)]
    API -- add job --> Redis[(Redis)]
    Redis -- refresh job --> Worker[Worker]
    Worker -- commits and lockfiles --> GitHub[Git over HTTPS]
    Worker -- installed versions --> OSV[OSV database]
    Worker --> PG
```

**It stores stays, not snapshots.** A lockfile with 1,000 packages that changed 500 times would be half a million rows. Backtrace keeps one row for each continuous stay of a package version, with the commit that introduced it and the commit that removed it. A search is a lookup on one index. For `actions/checkout`, 59 lockfile versions come to 33,298 package rows, stored as 1,751 stays.

**It checks famous attacks for you.** You do not need to know which package to look for: the overview compares every repository with a [list of well-known npm attacks](apps/api/src/modules/incidents/known-attacks.ts), each version confirmed in OSV.

**It reads history with git, not the GitHub API.** A partial clone downloads commits and folders without file contents. One request then fetches only the lockfiles. That avoids API keys and the limit of 60 unauthenticated requests an hour.

**One job does everything.** Adding a repository and the daily scan both run the same refresh: update history if the branch moved, then compare what is installed now with [OSV](https://osv.dev). The job is safe to repeat, and a repository never has two queued at once. If the app was off when a daily scan was due, it catches up when it starts.

## What an answer means

- **Exposed is not breached.** A lockfile shows that a version was specified, not that it was installed or that it ran.
- **No match is not proof of safety.** Every result says how many repositories were searched and names those with incomplete history.
- Dates are when a change was merged. Work pushed directly carries its commit date, which can be earlier. Other branches are not read.
- When someone runs `git pull` on the default branch and pushes the merge, Backtrace recognizes git's own commit message and follows the history that was on the server. If that message was edited, changes behind the merge can be dated late or missed.
- Pull request numbers come from the commit subjects GitHub writes, so some changes only have a commit.

## Limits

Public repositories and npm's `package-lock.json` only. For each repository it reads up to 1,500 of the newest commits that changed a `package-lock.json`, and says when older history was left out.

There are no user accounts: anyone who can open an instance can add a repository to it, up to 50. Only someone with access to the server can remove one, with `pnpm --filter @backtrace/api forget owner/name`. The API listens on this computer only unless `HOST` says otherwise. A public instance needs a proxy in front of the web app that overwrites `X-Forwarded-For`, because request limits rely on it. Package names and versions are sent to OSV to look up advisories.

## Code

| Path | Contents |
| --- | --- |
| [`apps/api/src/modules/history`](apps/api/src/modules/history) | Git reader, lockfile parser, interval tracking |
| [`apps/api/src/modules/incidents`](apps/api/src/modules/incidents) | Incident search and known attacks |
| [`apps/api/src/modules/findings`](apps/api/src/modules/findings) | OSV client and daily scan |
| [`apps/api/src/modules/refresh`](apps/api/src/modules/refresh) | Queue, worker and schedule |
| [`apps/web`](apps/web) | Next.js front end, with its text in [`messages`](apps/web/messages) |
| [`SPEC.md`](SPEC.md) | Scope, rules and API contract |

```bash
pnpm check   # formatting, lint, types and tests for both apps
```

The API tests use real git repositories and a real PostgreSQL database. Only GitHub, OSV and the queue are replaced.
