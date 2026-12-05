import {
  BadGatewayException,
  BadRequestException,
  Injectable,
  PayloadTooLargeException,
} from '@nestjs/common';

const MAX_ARCHIVE_BYTES = 30_000_000;
const FETCH_TIMEOUT_MS = 25_000;

const ALLOWED_HOSTS = new Set([
  'github.com',
  'www.github.com',
  'gitlab.com',
  'www.gitlab.com',
  'bitbucket.org',
  'www.bitbucket.org',
  'codeberg.org',
  'www.codeberg.org',
]);

export interface GitTarget {
  host: string;
  owner: string;
  repo: string;
  branch: string;
  name: string;
  archiveUrl: string;
}

/** Parse a public repository URL into the pieces needed to fetch an archive. */
export const parseRepoUrl = (raw: unknown, branchInput?: unknown): GitTarget => {
  if (typeof raw !== 'string' || !raw.trim()) {
    throw new BadRequestException('Enter a repository URL.');
  }
  let url: URL;
  try {
    url = new URL(raw.trim());
  } catch {
    throw new BadRequestException('That does not look like a repository URL.');
  }
  if (url.protocol !== 'https:') {
    throw new BadRequestException('Only https:// repository URLs are supported.');
  }
  const host = url.hostname.toLowerCase();
  if (!ALLOWED_HOSTS.has(host)) {
    throw new BadRequestException(
      'Clone from GitHub, GitLab, Bitbucket or Codeberg. Other hosts are not supported yet.',
    );
  }

  const parts = url.pathname
    .replace(/\.git$/i, '')
    .split('/')
    .filter(Boolean);
  if (parts.length < 2) {
    throw new BadRequestException('The URL needs an owner and a repository name.');
  }
  const owner = decodeURIComponent(parts[0]);
  const repo = decodeURIComponent(parts[1]).replace(/\.git$/i, '');
  if (!/^[\w.-]{1,100}$/.test(owner) || !/^[\w.-]{1,100}$/.test(repo)) {
    throw new BadRequestException('That repository URL is not valid.');
  }

  const treeIndex = parts.findIndex((part) => part === 'tree' || part === '-');
  const urlBranch =
    treeIndex !== -1 && parts[treeIndex + 1] ? parts.slice(treeIndex + 1).join('/') : '';
  const branch =
    (typeof branchInput === 'string' && branchInput.trim()) || urlBranch || '';
  if (branch && !/^[\w./-]{1,120}$/.test(branch)) {
    throw new BadRequestException('That branch name is not valid.');
  }

  const base = host.replace(/^www\./, '');
  const encodedOwner = encodeURIComponent(owner);
  const encodedRepo = encodeURIComponent(repo);
  const ref = branch ? encodeURIComponent(branch) : 'HEAD';
  let archiveUrl: string;
  if (base === 'github.com') {
    archiveUrl = `https://codeload.github.com/${encodedOwner}/${encodedRepo}/zip/${ref}`;
  } else if (base === 'gitlab.com') {
    archiveUrl = `https://gitlab.com/${encodedOwner}/${encodedRepo}/-/archive/${ref}/${encodedRepo}-${ref}.zip`;
  } else if (base === 'codeberg.org') {
    archiveUrl = `https://codeberg.org/${encodedOwner}/${encodedRepo}/archive/${ref}.zip`;
  } else {
    archiveUrl = `https://bitbucket.org/${encodedOwner}/${encodedRepo}/get/${ref}.zip`;
  }

  return { host: base, owner, repo, branch, name: repo, archiveUrl };
};

@Injectable()
export class IdeGitService {
  /** Download a public repository as a ZIP archive for the browser importer. */
  async download(raw: unknown, branch?: unknown) {
    const target = parseRepoUrl(raw, branch);
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
    try {
      const response = await fetch(target.archiveUrl, {
        redirect: 'follow',
        signal: controller.signal,
        headers: {
          'User-Agent': 'TweackTech-IDE/1.0 (+https://tweacktech.vercel.app)',
          Accept: 'application/zip, application/octet-stream',
        },
      });
      if (response.status === 404) {
        throw new BadRequestException(
          'That repository or branch could not be found. Check the URL and make sure it is public.',
        );
      }
      if (!response.ok) {
        throw new BadGatewayException('The repository host did not return an archive.');
      }
      const declared = Number(response.headers.get('content-length')) || 0;
      if (declared > MAX_ARCHIVE_BYTES) {
        throw new PayloadTooLargeException(
          `That repository archive is larger than ${Math.round(MAX_ARCHIVE_BYTES / 1_000_000)} MB.`,
        );
      }
      const buffer = Buffer.from(await response.arrayBuffer());
      if (buffer.byteLength > MAX_ARCHIVE_BYTES) {
        throw new PayloadTooLargeException(
          `That repository archive is larger than ${Math.round(MAX_ARCHIVE_BYTES / 1_000_000)} MB.`,
        );
      }
      return { ...target, buffer };
    } catch (error) {
      if (error instanceof BadRequestException || error instanceof PayloadTooLargeException) {
        throw error;
      }
      if (error instanceof BadGatewayException) throw error;
      if ((error as Error)?.name === 'AbortError') {
        throw new BadGatewayException('The repository host took too long to respond.');
      }
      throw new BadGatewayException('Could not reach the repository host.');
    } finally {
      clearTimeout(timeout);
    }
  }
}
