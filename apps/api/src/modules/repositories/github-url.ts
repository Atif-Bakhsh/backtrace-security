export type GithubRepositoryName = { owner: string; name: string };

const OWNER = /^[a-z\d](?:[a-z\d-]{0,38})$/i;
const NAME = /^[\w.-]{1,100}$/;

/** Accepts a github.com link or `owner/name`. Anything else returns null. */
export function parseGithubUrl(input: string): GithubRepositoryName | null {
  const path = input
    .trim()
    .replace(/^(?:https?:\/\/)?(?:www\.)?github\.com\//i, '')
    .replace(/[?#].*$/, '');
  const [owner = '', repository = '', ...rest] = path.split('/');
  // Links copied from a page deep inside a repository are fine, other hosts are not.
  const hasOwnHost = path !== input.trim();
  if (rest.some(Boolean) && !hasOwnHost) return null;

  const name = repository.replace(/\.git$/i, '');
  if (!OWNER.test(owner) || !NAME.test(name) || name === '.' || name === '..') return null;
  return { owner, name };
}
