# Backtrace: specification

Backtrace answers one question: **did a compromised npm package ever reach our code, and if so, when, through which change, and for how long?**

## Why

When a package is hijacked, a scanner that looks at today's code cannot tell you about the version you installed on Monday and replaced on Wednesday. Git can: every version of `package-lock.json` is still there. Backtrace turns that history into something you can query.

## Scope

| Release | In | Out |
| --- | --- | --- |
| 1. Incident Search | Index npm lockfile history, search by package and version, timeline per repository | |
| 2. Daily Scan | Check what is installed now against OSV once a day, link each finding to its timeline | |
| 3. Overview | Check every repository against well-known npm attacks without being asked, list what each repository uses now, copy a report, English and Arabic | |
| Not planned yet | | Private repositories, other ecosystems, yarn/pnpm lockfiles, fix pull requests, accounts and organizations |

Repositories are either public GitHub repositories added by URL or generated sample repositories.

## Rules the product must keep

1. **Exposed is not breached.** A lockfile proves a version was specified. It does not prove it was installed or that it ran. The copy never says "hacked".
2. **No match is not "safe".** Every answer reports what was checked, and lists repositories whose history is incomplete.
3. **Default branch only.** History is read along first parents, except that a `git pull` merge on the default branch is followed to its second parent, where the server's history is. Dates mean "when this was merged". Work pushed directly, without a pull request, carries the date it was committed, which can be earlier.
4. **Never install, never execute.** Lockfiles are parsed as data.
5. **Do not store author email addresses.**

## Core idea: intervals, not snapshots

A lockfile with 1,000 packages changed 500 times would be 500,000 rows if every snapshot were stored. Most of those rows repeat. Backtrace stores one row per *stay*: package, version, the commit that introduced it, and the commit that removed it (null while still present). An incident search becomes an indexed lookup on `(package_name, version)`.

## Reading history without an API key

1. `git clone --bare --filter=blob:none --single-branch`: commits and trees, no file contents.
2. `git log --first-parent --raw`: which commits changed a `package-lock.json`, with blob ids. If the history has `git pull` merges, `git rev-list --parents` and `git diff-tree --stdin` do the same along the corrected path.
3. One `git fetch --stdin` for exactly those blobs.
4. `git cat-file --batch`: stream them oldest first, keeping one snapshot per lockfile in memory.

Pull request numbers come from the subjects GitHub writes (`Merge pull request #12`, `Title (#12)`). A commit without one simply has no pull request.

## Limits

| Limit | Default | When reached |
| --- | --- | --- |
| Commits indexed per repository | 1,500 newest | History is marked truncated. The oldest commit read describes every lockfile there was, dated "on or before" |
| Lockfile size | 25 MB | Snapshot skipped and counted |
| Git command time | 120 s | Indexing fails with `GIT_TIMEOUT` |
| Repositories | 50 | `REPOSITORY_LIMIT_REACHED` |

## HTTP API

Base path `/api/v1`. JSON. Dates are ISO 8601 UTC. Errors: `{ statusCode, code, message }`; `message` is safe to show.

| Method | Path | Result |
| --- | --- | --- |
| GET | `/repositories` | `{ items: Repository[] }` |
| POST | `/repositories` body `{ url }` | 202 `Repository`; the existing one if already added |
| GET | `/repositories/:id` | `Repository` |
| GET | `/repositories/:id/changes?page&limit` | `Page<DependencyChange>`, newest first |
| GET | `/incidents/search?package&version` | `IncidentSearchResult`; `version` is optional and accepts any npm range |
| GET | `/repositories/:id/packages?page&limit&search` | `Page<PresentPackage>`: what the current lockfiles hold, by name |
| GET | `/incidents/known` | `{ items: KnownAttack[]; coverage }`, newest attack first |
| GET | `/packages?prefix` | `{ items: string[] }`, at most 8 names seen in any lockfile |
| GET | `/findings?page&limit&status&severity&repositoryId&orderBy&order` | `Page<Finding>` |
| GET | `/findings/summary` | `FindingsSummary` |
| POST | `/scans` | 202 `{ status: 'queued' }` |
| GET | `/health` | `{ status: 'ok' }` or 503 |

```ts
type Page<T> = { items: T[]; meta: { page: number; limit: number; total: number; totalPages: number } };

type Repository = {
  id: string; source: 'github' | 'demo';
  owner: string; name: string; fullName: string; url: string | null; // null for demo
  defaultBranch: string | null;
  status: 'queued' | 'indexing' | 'ready' | 'failed';
  failureCode: 'REPOSITORY_NOT_ACCESSIBLE' | 'GIT_TIMEOUT' | 'INDEXING_FAILED' | null;
  lockfileCount: number; snapshotCount: number; skippedSnapshotCount: number;
  historyTruncated: boolean; latestSnapshotUnreadable: boolean; openFindingCount: number;
  indexedAt: string | null; // stored history last changed
  checkedAt: string | null; // branch last compared with stored history
  lastScannedAt: string | null; createdAt: string;
};

type CommitRef = {
  sha: string; shortSha: string; url: string | null; committedAt: string;
  authorName: string; subject: string;
  pullRequest: { number: number; url: string | null } | null;
};

type DependencyChange = {
  commit: CommitRef; addedCount: number; removedCount: number; // totals; lists hold at most 20 each
  added: { packageName: string; version: string }[];
  removed: { packageName: string; version: string }[];
};

type IncidentSearchResult = {
  query: { packageName: string; versionRange: string | null };
  verdict: 'exposed' | 'previously_exposed' | 'no_match';
  coverage: {
    repositoriesTotal: number; repositoriesSearched: number;
    checkedAt: string | null; // the oldest among searched repositories
    gaps: { repositoryId: string; fullName: string;
      reason: 'not_indexed' | 'failed' | 'update_failed' | 'no_lockfile' | 'history_truncated'
        | 'latest_snapshot_unreadable' | 'snapshots_skipped' }[];
  };
  matches: Exposure[]; // present first, then most recently introduced
};

type Exposure = {
  id: string; repository: { id: string; fullName: string; source: 'github' | 'demo' };
  lockfilePath: string; packageName: string; version: string;
  isDirect: boolean | null;          // when introduced; null: a v1 lockfile does not say
  isDevOnly: boolean;
  dependencyPath: string[] | null;   // ['eslint', 'debug']; null when unknown
  introduced: CommitRef; introducedOnOrBefore: boolean;
  removed: CommitRef | null; removedOnOrBefore: boolean; status: 'present' | 'removed';
  exposedForSeconds: number;         // until removal, or until now
};

type KnownAttack = {
  id: string; occurredOn: string; advisoryId: string; advisoryUrl: string;
  packages: { name: string; versions: string[] }[];
  verdict: 'exposed' | 'previously_exposed' | 'no_match'; exposures: Exposure[];
};

type PresentPackage = {
  id: string; lockfilePath: string; packageName: string; version: string;
  isDirect: boolean | null; isDevOnly: boolean;
  introduced: CommitRef; introducedOnOrBefore: boolean; openFindingCount: number;
};

type Severity = 'critical' | 'high' | 'moderate' | 'low' | 'unknown';

type Finding = {
  id: string; status: 'open' | 'resolved';
  repository: { id: string; fullName: string; source: 'github' | 'demo' };
  lockfilePath: string; packageName: string; version: string; fixedVersion: string | null;
  firstDetectedAt: string; lastDetectedAt: string; resolvedAt: string | null;
  advisory: { id: string; aliases: string[]; summary: string; severity: Severity;
    isMalware: boolean; publishedAt: string | null; url: string };
};

type FindingsSummary = {
  open: Record<Severity, number> & { malware: number; total: number }; lastScannedAt: string | null; // the oldest
  unscannedRepositoryCount: number; // indexed, but no scan has finished
};
```

`orderBy` is `severity` (default), `firstDetectedAt` or `packageName`; `order` is `asc` or `desc` (default).

Error codes: `VALIDATION_FAILED`, `INVALID_REPOSITORY_URL`, `INVALID_VERSION_RANGE`, `REPOSITORY_NOT_FOUND`, `REPOSITORY_NOT_ACCESSIBLE` (422), `REPOSITORY_LIMIT_REACHED`, `ROUTE_NOT_FOUND`, `RATE_LIMITED`, `SERVICE_UNAVAILABLE`, `INTERNAL_ERROR`.

## Known attacks

`known-attacks.ts` lists well-known attacks and the exact versions involved. Each version was checked against OSV before it was added. It is a short list of famous cases, not a feed: the daily scan covers everything else.

## Languages

English at `/`, Arabic at `/ar`, laid out right to left. The API returns codes and data; every sentence belongs to the front end. In Arabic, time on the timeline still runs left to right, like the dates and versions beside it.

## Sample data

Four generated git repositories with invented people, using package versions from real, documented incidents:

| Repository | Story |
| --- | --- |
| `demo/storefront` | `debug@4.4.2` arrived through `eslint` on 8 September 2025, removed two days later |
| `demo/booking-api` | `chalk@5.6.1` added directly on 8 September 2025, reverted the same day |
| `demo/admin-portal` | `ua-parser-js@0.7.29` in October 2021; clean in 2025 |
| `demo/legacy-reports` | Abandoned in 2018 with `flatmap-stream@0.1.1` through `event-stream`; still present |

They are indexed by the same code as real repositories. Only lockfiles are written; no package is ever downloaded.

## Done means

- Searching `debug` `4.4.2` names `demo/storefront`, the correct pull request, dates and duration.
- Searching `flatmap-stream` reports a current exposure.
- A public GitHub repository can be added by URL and searched.
- A daily scan records findings from OSV, and resolves them when the package leaves. Scans missed while the app was off run when it starts.
- If OSV is unreachable, no finding is resolved.
- Lint, types, unit tests, database tests and builds pass.
