/** The default branch of a repository, as people name it in commit subjects. */
export type MainLine = { branch: string; fullName: string };

/**
 * `git pull` on an outdated default branch makes a merge whose second parent is the branch as it
 * was on the server. Following first parents from there would skip everything others had merged.
 * Git's own subject is the only trace this leaves, so a merge with an edited subject is missed.
 */
export function isPullMerge(subject: string, { branch, fullName }: MainLine): boolean {
  const suffix = ` into ${branch}`;
  const merged = subject.endsWith(suffix) ? subject.slice(0, -suffix.length) : subject;
  if (merged === `Merge remote-tracking branch 'origin/${branch}'`) return true;

  const prefix = `Merge branch '${branch}' of `;
  if (!merged.startsWith(prefix)) return false;
  // Pulling the same branch name from a fork is an ordinary merge of someone else's work.
  const source = merged.slice(prefix.length).replace(/(?:\.git)?\/?$/, '');
  const [name, owner] = source.split(/[/:]/).reverse();
  return `${owner}/${name}`.toLowerCase() === fullName.toLowerCase();
}
