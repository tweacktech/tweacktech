import { parseRepoUrl } from './ideGit';

describe('Git repository URLs', () => {
  it('parses GitHub URLs with and without .git', () => {
    expect(parseRepoUrl('https://github.com/tweacktech/tweacktech.git')).toMatchObject({
      host: 'github.com',
      owner: 'tweacktech',
      repo: 'tweacktech',
      branch: '',
      name: 'tweacktech',
    });
    expect(parseRepoUrl('https://github.com/facebook/react')).toMatchObject({
      owner: 'facebook',
      repo: 'react',
    });
  });

  it('reads a branch from a tree URL', () => {
    expect(parseRepoUrl('https://github.com/owner/repo/tree/feature/ide')).toMatchObject({
      branch: 'feature/ide',
    });
  });

  it('accepts GitLab, Bitbucket and Codeberg', () => {
    for (const host of ['gitlab.com', 'bitbucket.org', 'codeberg.org']) {
      expect(parseRepoUrl(`https://${host}/owner/repo`).host).toBe(host);
    }
  });

  it('rejects unsafe or unsupported URLs', () => {
    expect(() => parseRepoUrl('http://github.com/owner/repo')).toThrow(/https/);
    expect(() => parseRepoUrl('https://example.com/owner/repo')).toThrow(/GitHub/);
    expect(() => parseRepoUrl('https://github.com/owner')).toThrow(/owner/);
    expect(() => parseRepoUrl('')).toThrow(/Paste/);
  });
});
