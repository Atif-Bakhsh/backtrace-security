import { parseGithubUrl } from './github-url';

describe('parseGithubUrl', () => {
  it.each([
    'https://github.com/acme/web-app',
    'http://www.github.com/acme/web-app/',
    'github.com/acme/web-app.git',
    'https://github.com/acme/web-app/pull/12?tab=files#top',
    '  acme/web-app ',
  ])('accepts %s', (input) => {
    expect(parseGithubUrl(input)).toEqual({ owner: 'acme', name: 'web-app' });
  });

  it.each([
    '',
    'acme',
    'https://gitlab.com/acme/web-app',
    'https://github.com.evil.test/acme/web-app',
    'https://evil.test/github.com/acme',
    'git@github.com:acme/web-app.git',
    'file:///etc/passwd',
    '--upload-pack=touch/pwned',
    'acme/..',
    'acme/web app',
    'acme/web/app',
  ])('rejects %s', (input) => {
    expect(parseGithubUrl(input)).toBeNull();
  });
});
