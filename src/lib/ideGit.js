/**
 * Clone a public Git repository into the IDE.
 *
 * The API streams the repository as a ZIP archive (GitHub/GitLab/Bitbucket/
 * Codeberg), and the browser hands those bytes to the same importer used for
 * local archives. Cloning only reads public repositories; nothing is pushed
 * back to the host.
 */
import { importProjectZip } from './ideProjects';

const HOSTS = new Set([
  'github.com',
  'www.github.com',
  'gitlab.com',
  'www.gitlab.com',
  'bitbucket.org',
  'www.bitbucket.org',
  'codeberg.org',
  'www.codeberg.org',
]);

/** Parse `https://host/owner/repo[/tree/branch]` without touching the network. */
export const parseRepoUrl = (raw) => {
  const value = String(raw || '').trim();
  if (!value) throw new Error('Paste a repository URL to clone.');
  let url;
  try {
    url = new URL(value);
  } catch {
    throw new Error('That does not look like a repository URL.');
  }
  if (url.protocol !== 'https:') {
    throw new Error('Use an https:// repository URL.');
  }
  if (!HOSTS.has(url.hostname.toLowerCase())) {
    throw new Error('Clone from GitHub, GitLab, Bitbucket or Codeberg.');
  }
  const parts = url.pathname
    .replace(/\.git$/i, '')
    .split('/')
    .filter(Boolean);
  if (parts.length < 2) {
    throw new Error('The URL needs an owner and a repository name.');
  }
  const owner = decodeURIComponent(parts[0]);
  const repo = decodeURIComponent(parts[1]).replace(/\.git$/i, '');
  const treeIndex = parts.findIndex((part) => part === 'tree');
  const branch =
    treeIndex !== -1 && parts[treeIndex + 1]
      ? parts.slice(treeIndex + 1).join('/')
      : '';
  return {
    host: url.hostname.replace(/^www\./, ''),
    owner,
    repo,
    branch,
    name: repo,
    url: `https://${url.hostname.replace(/^www\./, '')}/${owner}/${repo}`,
  };
};

/**
 * Fetch the archive and turn it into a project. Throws a readable error when
 * the host rejects the request or the repo has no text files.
 */
export const cloneRepository = async (api, rawUrl, branch = '') => {
  const target = parseRepoUrl(rawUrl);
  let response;
  try {
    response = await api.post(
      '/ide/git/clone',
      { url: target.url, branch: branch.trim() || target.branch || undefined },
      { responseType: 'blob', timeout: 60000, maxBodyLength: 35_000_000 },
    );
  } catch (error) {
    const body = error?.response?.data;
    if (body instanceof Blob) {
      try {
        const parsed = JSON.parse(await body.text());
        throw new Error(parsed?.message || 'That repository could not be cloned.');
      } catch (parseError) {
        if (parseError instanceof Error && parseError.message !== 'Unexpected end of JSON input') {
          throw parseError;
        }
      }
    }
    throw new Error(
      error?.response?.data?.message ||
        error?.message ||
        'That repository could not be cloned.',
    );
  }

  const blob =
    response.data instanceof Blob
      ? response.data
      : new Blob([response.data], { type: 'application/zip' });
  if (!blob.size) throw new Error('The repository host returned an empty archive.');
  const { project, skipped } = await importProjectZip(blob, target.name);
  return { project, skipped, target };
};
