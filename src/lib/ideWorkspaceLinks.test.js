import {
  BLANK_WORKSPACES,
  codespacesUrl,
  gitpodUrl,
  parseGithubRepo,
  stackblitzUrl,
} from './ideWorkspaceLinks';

describe('parseGithubRepo', () => {
  test('reads a full repository URL', () => {
    expect(parseGithubRepo('https://github.com/octocat/Hello-World')).toEqual({
      owner: 'octocat',
      repo: 'Hello-World',
      slug: 'octocat/Hello-World',
    });
  });

  test('ignores extra path segments, .git and lookalike hosts', () => {
    expect(parseGithubRepo('https://github.com/vitejs/vite/tree/main/packages').slug).toBe(
      'vitejs/vite',
    );
    expect(parseGithubRepo('https://github.com/vitejs/vite.git').slug).toBe('vitejs/vite');
    expect(parseGithubRepo('https://gitlab.com/vitejs/vite')).toBeNull();
    expect(parseGithubRepo('https://example.com/a/b')).toBeNull();
    expect(parseGithubRepo('https://notgithub.com/a/b')).toBeNull();
  });

  test('accepts ssh addresses and owner/repo shorthand', () => {
    expect(parseGithubRepo('git@github.com:facebook/react.git').slug).toBe('facebook/react');
    expect(parseGithubRepo(' facebook/react ').slug).toBe('facebook/react');
    expect(parseGithubRepo('example.com/thing')).toBeNull();
  });

  test('rejects incomplete or unsafe input', () => {
    expect(parseGithubRepo('')).toBeNull();
    expect(parseGithubRepo('github.com')).toBeNull();
    expect(parseGithubRepo('https://github.com/onlyowner')).toBeNull();
    expect(parseGithubRepo('https://github.com/-bad/repo')).toBeNull();
    expect(parseGithubRepo("https://github.com/a/b?x='><script>")).toEqual({
      owner: 'a',
      repo: 'b',
      slug: 'a/b',
    });
  });
});

describe('workspace links', () => {
  const repo = { owner: 'octocat', repo: 'Hello-World', slug: 'octocat/Hello-World' };

  test('point at the repository on each provider', () => {
    expect(codespacesUrl(repo)).toBe('https://codespaces.new/octocat/Hello-World');
    expect(stackblitzUrl(repo)).toBe('https://stackblitz.com/github/octocat/Hello-World');
    expect(gitpodUrl(repo)).toBe('https://gitpod.io/#https://github.com/octocat/Hello-World');
  });

  test('blank workspaces are https links', () => {
    expect(BLANK_WORKSPACES.length).toBeGreaterThanOrEqual(2);
    BLANK_WORKSPACES.forEach((workspace) => {
      expect(workspace.url).toMatch(/^https:\/\//);
      expect(workspace.label).toBeTruthy();
    });
  });
});
