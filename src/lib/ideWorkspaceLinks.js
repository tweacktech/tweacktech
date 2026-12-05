/**
 * Links that hand a project to a full development environment.
 *
 * The browser IDE runs single files and small multi-file scripts. Frameworks
 * that need a package manager, a database or a server need a real machine, so
 * these helpers build the deep links for the services that provide one. They
 * are pure string functions so the dialog can preview a link before it opens.
 */

const OWNER = /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,38})$/;
const REPO = /^[A-Za-z0-9._-]+$/;
const GITHUB_HOSTS = new Set(['github.com', 'www.github.com']);

/**
 * Read a GitHub repository from a URL, an SSH clone address or `owner/repo`.
 * Returns `{ owner, repo, slug }` or null. Any extra path (tree, blob) is
 * ignored; a trailing `.git` is stripped.
 */
export const parseGithubRepo = (value) => {
  const raw = String(value || '').trim();
  if (!raw) return null;

  const ssh = raw.match(/^git@github\.com:([^/\s]+)\/([^/\s]+)$/i);
  if (ssh) {
    const owner = ssh[1];
    const repo = ssh[2].replace(/\.git$/i, '');
    return OWNER.test(owner) && REPO.test(repo) ? { owner, repo, slug: `${owner}/${repo}` } : null;
  }

  // Allow the short `owner/repo` form, but only when it is unambiguous: a
  // GitHub owner cannot contain a dot, so `example.com/thing` is rejected.
  if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(raw)) {
    const short = raw.replace(/^\/+|\/+$/g, '');
    const parts = short.split('/');
    if (parts.length === 2 && OWNER.test(parts[0])) {
      const repo = parts[1].replace(/\.git$/i, '');
      if (REPO.test(repo)) return { owner: parts[0], repo, slug: `${parts[0]}/${repo}` };
    }
  }

  let url;
  try {
    url = new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(raw) ? raw : `https://${raw}`);
  } catch {
    return null;
  }
  if (!GITHUB_HOSTS.has(url.hostname.toLowerCase())) return null;
  const parts = url.pathname.split('/').filter(Boolean);
  if (parts.length < 2) return null;
  const owner = parts[0];
  const repo = parts[1].replace(/\.git$/i, '');
  if (!OWNER.test(owner) || !REPO.test(repo)) return null;
  return { owner, repo, slug: `${owner}/${repo}` };
};

export const codespacesUrl = (repo) => `https://codespaces.new/${repo.slug}`;
export const stackblitzUrl = (repo) => `https://stackblitz.com/github/${repo.slug}`;
export const gitpodUrl = (repo) => `https://gitpod.io/#https://github.com/${repo.slug}`;

/** Starting points for a workspace without an existing repository. */
export const BLANK_WORKSPACES = [
  {
    id: 'codespaces',
    label: 'GitHub Codespaces',
    url: 'https://codespaces.new/github/codespaces-blank',
    note: 'A full VS Code window with a terminal. Personal GitHub accounts get a free monthly allowance.',
  },
  {
    id: 'stackblitz',
    label: 'StackBlitz',
    url: 'https://stackblitz.com/fork/vite',
    note: 'Node and Vite in a browser tab with no install. JavaScript and TypeScript only.',
  },
  {
    id: 'gitpod',
    label: 'Gitpod',
    url: 'https://gitpod.io/new',
    note: 'A container workspace you can connect to a Git repository.',
  },
];

/** What this editor can actually run, shown next to the outbound links. */
export const IDE_RUNTIME_SUMMARY = [
  'JavaScript, TypeScript, Python, SQL and YAML run on your device.',
  'HTML, CSS and Markdown preview with linked local files inlined.',
  'PHP, Go, Bash, C, C++, Java, C#, Ruby and Rust run one file at a time on a free remote runner.',
  'Multi-file JavaScript (require) and Python projects run too; npm, Composer, pip and Cargo installs do not.',
];
