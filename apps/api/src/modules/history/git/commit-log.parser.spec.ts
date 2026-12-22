import { parseCommitLog, pullRequestNumberIn } from './commit-log.parser';

const ZERO = '0'.repeat(40);
const BLOB = 'a'.repeat(40);

describe('parseCommitLog', () => {
  it('reads commits with created, changed and deleted lockfiles', () => {
    const output =
      `\0sha2\0${1757484000}\0Sara\0Add app (#7)\0\n\n` +
      `:100644 100644 ${BLOB} ${BLOB} M\tpackage-lock.json\n` +
      `:000000 100644 ${ZERO} ${BLOB} A\tapps/my app/package-lock.json\n` +
      `\0sha1\0${1757397600}\0Omar\0Remove app\0\n\n` +
      `:100644 000000 ${BLOB} ${ZERO} D\tpackage-lock.json\n`;

    const [second, first] = parseCommitLog(output);

    expect(second).toMatchObject({ sha: 'sha2', authorName: 'Sara', pullRequestNumber: 7 });
    expect(second?.committedAt.toISOString()).toBe('2025-09-10T06:00:00.000Z');
    expect(second?.changes).toEqual([
      { path: 'package-lock.json', blobId: BLOB, existedBefore: true },
      { path: 'apps/my app/package-lock.json', blobId: BLOB, existedBefore: false },
    ]);
    expect(first?.changes).toEqual([
      { path: 'package-lock.json', blobId: null, existedBefore: true },
    ]);
  });

  it('returns nothing for a repository without lockfiles', () => {
    expect(parseCommitLog('')).toEqual([]);
  });
});

describe('pullRequestNumberIn', () => {
  it.each([
    ['Merge pull request #42 from acme/fix', 42],
    ['Bump debug to 4.4.3 (#108)', 108],
    ['Revert "Bump debug (#108)" (#109)', 109],
    ['Fixes #12 in the parser', null],
    ['Revert "Bump debug (#108)"', null],
    ['Imported from tracker (#20240915001)', null],
  ])('%s', (subject, expected) => {
    expect(pullRequestNumberIn(subject)).toBe(expected);
  });
});
