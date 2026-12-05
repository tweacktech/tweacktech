import { BadRequestException } from '@nestjs/common';
import { IdeGitService, parseRepoUrl } from './ide-git.service';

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

describe('IdeGitService', () => {
  const service = new IdeGitService();
  const originalFetch = global.fetch;

  afterEach(() => {
    global.fetch = originalFetch;
  });

  it('streams the archive bytes for a valid repository', async () => {
    const bytes = new Uint8Array([80, 75, 3, 4]);
    global.fetch = jest.fn().mockResolvedValue(
      new Response(bytes, {
        status: 200,
        headers: { 'content-type': 'application/zip' },
      }),
    ) as unknown as typeof fetch;

    const result = await service.download('https://github.com/owner/repo');
    expect(result.name).toBe('repo');
    expect(result.buffer.byteLength).toBe(bytes.byteLength);
  });

  it('explains a missing repository', async () => {
    global.fetch = jest.fn().mockResolvedValue(
      new Response('not found', { status: 404 }),
    ) as unknown as typeof fetch;

    await expect(
      service.download('https://github.com/owner/missing'),
    ).rejects.toThrow(/could not be found/);
  });

  it('reports an unreachable host', async () => {
    global.fetch = jest
      .fn()
      .mockRejectedValue(new TypeError('fetch failed')) as unknown as typeof fetch;

    await expect(service.download('https://github.com/owner/repo')).rejects.toThrow(
      /Could not reach/,
    );
  });
});
