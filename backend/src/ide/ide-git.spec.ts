import { BadRequestException } from '@nestjs/common';
import { parseRepoUrl } from './ide-git.service';

describe('ide git URL parsing', () => {
  it('builds a GitHub archive URL', () => {
    expect(parseRepoUrl('https://github.com/facebook/react')).toMatchObject({
      owner: 'facebook',
      repo: 'react',
      branch: '',
      archiveUrl: 'https://codeload.github.com/facebook/react/zip/HEAD',
    });
  });

  it('accepts a branch and strips .git', () => {
    expect(
      parseRepoUrl('https://github.com/owner/repo.git', 'main'),
    ).toMatchObject({
      repo: 'repo',
      branch: 'main',
      archiveUrl: 'https://codeload.github.com/owner/repo/zip/main',
    });
  });

  it('supports GitLab, Bitbucket and Codeberg', () => {
    expect(parseRepoUrl('https://gitlab.com/owner/repo').archiveUrl).toContain(
      'gitlab.com/owner/repo/-/archive/HEAD/',
    );
    expect(parseRepoUrl('https://bitbucket.org/owner/repo').archiveUrl).toBe(
      'https://bitbucket.org/owner/repo/get/HEAD.zip',
    );
    expect(parseRepoUrl('https://codeberg.org/owner/repo').archiveUrl).toBe(
      'https://codeberg.org/owner/repo/archive/HEAD.zip',
    );
  });

  it('rejects unsupported hosts and schemes', () => {
    expect(() => parseRepoUrl('http://github.com/owner/repo')).toThrow(
      /https/,
    );
    expect(() => parseRepoUrl('https://example.com/owner/repo')).toThrow(
      BadRequestException,
    );
    expect(() => parseRepoUrl('https://github.com/owner')).toThrow(/owner/);
    expect(() => parseRepoUrl('')).toThrow(/repository URL/);
  });
});
