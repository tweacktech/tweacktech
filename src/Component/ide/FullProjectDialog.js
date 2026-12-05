import React, { useMemo, useState } from 'react';
import { Download, ExternalLink } from 'lucide-react';
import Modal from './ProjectDialogs';
import {
  BLANK_WORKSPACES,
  IDE_RUNTIME_SUMMARY,
  codespacesUrl,
  gitpodUrl,
  parseGithubRepo,
  stackblitzUrl,
} from '../../lib/ideWorkspaceLinks';

const linkClass =
  'inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-700 px-2.5 py-2 text-[11px] font-semibold text-slate-200 hover:border-slate-500 hover:bg-slate-800';

const REPO_TARGETS = [
  {
    id: 'codespaces',
    label: 'Codespaces',
    url: codespacesUrl,
    note: 'VS Code plus a terminal',
  },
  {
    id: 'stackblitz',
    label: 'StackBlitz',
    url: stackblitzUrl,
    note: 'Node in the browser',
  },
  {
    id: 'gitpod',
    label: 'Gitpod',
    url: gitpodUrl,
    note: 'Container workspace',
  },
];

/**
 * Explains the boundary of the browser IDE and hands the project to a real
 * development environment. Everything here is an outbound link or a download;
 * no server is started and no account is created.
 */
const FullProjectDialog = ({ onClose, onDownloadZip, projectName = 'this project' }) => {
  const [repoInput, setRepoInput] = useState('');
  const repo = useMemo(() => parseGithubRepo(repoInput), [repoInput]);
  const touched = repoInput.trim().length > 0;

  return (
    <Modal
      title="Run a full project"
      description="This editor runs code in your browser. Frameworks that need npm or Composer, a database or a web server need a real workspace — these links open one."
      onClose={onClose}
      width="max-w-xl"
    >
      <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-4 py-4">
        <section>
          <h3 className="text-[11px] font-bold uppercase tracking-widest text-slate-400">
            What runs here
          </h3>
          <ul className="mt-2 space-y-1.5">
            {IDE_RUNTIME_SUMMARY.map((line) => (
              <li key={line} className="flex gap-2 text-xs leading-5 text-slate-300">
                <span aria-hidden="true" className="mt-2 h-1 w-1 shrink-0 rounded-full bg-red-500" />
                <span>{line}</span>
              </li>
            ))}
          </ul>
        </section>

        <section>
          <h3 className="text-[11px] font-bold uppercase tracking-widest text-slate-400">
            Open a GitHub repository in a full workspace
          </h3>
          <label htmlFor="full-project-repo" className="mt-2 block text-xs text-slate-400">
            Repository URL or owner/repo
          </label>
          <input
            id="full-project-repo"
            value={repoInput}
            onChange={(event) => setRepoInput(event.target.value)}
            placeholder="https://github.com/owner/repo"
            autoComplete="off"
            spellCheck={false}
            aria-describedby="full-project-repo-help"
            aria-invalid={touched && !repo ? 'true' : undefined}
            className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-xs text-slate-100 outline-none focus:border-slate-500"
          />
          <p
            id="full-project-repo-help"
            className={`mt-1 text-[11px] ${touched && !repo ? 'text-amber-300' : 'text-slate-500'}`}
          >
            {touched && !repo
              ? 'Enter a github.com repository, for example octocat/Hello-World.'
              : 'Works for repositories you own or can open. Fork someone else’s project first.'}
          </p>

          {repo && (
            <div className="mt-2 grid gap-2 sm:grid-cols-3">
              {REPO_TARGETS.map((target) => (
                <a
                  key={target.id}
                  href={target.url(repo)}
                  target="_blank"
                  rel="noreferrer noopener"
                  className={linkClass}
                >
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  {target.label}
                </a>
              ))}
            </div>
          )}
          {repo && (
            <p className="mt-1.5 text-[11px] text-slate-500">
              Opening {repo.slug} — {REPO_TARGETS.map((target) => `${target.label}: ${target.note}`).join(' · ')}.
            </p>
          )}
        </section>

        <section>
          <h3 className="text-[11px] font-bold uppercase tracking-widest text-slate-400">
            Take this project with you
          </h3>
          <p className="mt-2 text-xs leading-5 text-slate-300">
            Download the files, upload them to a repository, then open that repository above.
          </p>
          <button
            type="button"
            onClick={onDownloadZip}
            className="mt-2 inline-flex items-center gap-1.5 rounded-lg border border-slate-700 px-2.5 py-2 text-[11px] font-semibold text-slate-200 hover:border-slate-500 hover:bg-slate-800"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Download {projectName} as ZIP
          </button>
        </section>

        <section>
          <h3 className="text-[11px] font-bold uppercase tracking-widest text-slate-400">
            Start from an empty workspace
          </h3>
          <ul className="mt-2 space-y-2">
            {BLANK_WORKSPACES.map((workspace) => (
              <li key={workspace.id}>
                <a
                  href={workspace.url}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="group flex items-start gap-2 rounded-lg border border-slate-800 px-3 py-2 hover:border-slate-600"
                >
                  <ExternalLink
                    className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-500 group-hover:text-slate-300"
                    aria-hidden="true"
                  />
                  <span className="min-w-0">
                    <span className="block text-xs font-semibold text-slate-200">
                      {workspace.label}
                    </span>
                    <span className="block text-[11px] leading-4 text-slate-400">
                      {workspace.note}
                    </span>
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </Modal>
  );
};

export default FullProjectDialog;
