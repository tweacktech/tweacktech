import React, { useEffect, useRef, useState } from 'react';
import { FileArchive, FolderOpen, GitBranch, Loader2, Upload, X } from 'lucide-react';
import {
  IDE_LIMITS,
  formatBytes,
  importProjectZip,
  projectFromFiles,
  projectFromJson,
} from '../../lib/ideProjects';
import { cloneRepository } from '../../lib/ideGit';

const readText = (file) =>
  typeof file.text === 'function'
    ? file.text()
    : new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('Could not read that file.'));
        reader.readAsText(file);
      });

const ImportDialog = ({ open, onClose, onImport, api, canClone = false }) => {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [dragging, setDragging] = useState(false);
  const [repoUrl, setRepoUrl] = useState('');
  const [branch, setBranch] = useState('');
  const fileInput = useRef(null);
  const folderInput = useRef(null);
  const panelRef = useRef(null);
  const restoreRef = useRef(null);

  const reset = () => {
    setBusy(false);
    setError('');
    setNotice('');
    setDragging(false);
  };

  const close = () => {
    reset();
    onClose();
  };

  // Keep the latest close handler in a ref so the focus effect only runs when
  // the dialog opens or closes, not on every keystroke.
  const closeRef = useRef(close);
  closeRef.current = close;

  useEffect(() => {
    if (!open) return undefined;
    restoreRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const panel = panelRef.current;
    const target = panel?.querySelector('button') || panel;
    if (target && typeof target.focus === 'function') target.focus();
    const onKey = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        closeRef.current();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      const element = restoreRef.current;
      if (element && document.contains(element) && typeof element.focus === 'function') {
        element.focus();
      }
    };
  }, [open]);

  if (!open) return null;

  const finish = async (project, skipped = 0) => {
    await onImport(project);
    setNotice(
      skipped
        ? `Imported ${project.nodes.filter((node) => node.kind === 'file').length} files. Skipped ${skipped} binary or dependency files.`
        : `Imported ${project.nodes.filter((node) => node.kind === 'file').length} files.`,
    );
    setTimeout(() => {
      reset();
      onClose();
    }, 650);
  };

  const handleZip = async (file) => {
    const result = await importProjectZip(file);
    await finish(result.project, result.skipped);
  };

  const handleJson = async (file) => {
    const text = await readText(file);
    const project = projectFromJson(text, file.name.replace(/\.json$/i, ''));
    await finish(project);
  };

  const handleClone = async (event) => {
    event.preventDefault();
    if (!canClone || !api) {
      setError('Sign in to clone a public repository.');
      return;
    }
    setBusy(true);
    setError('');
    setNotice('Downloading the repository…');
    try {
      const { project, skipped } = await cloneRepository(api, repoUrl, branch);
      setNotice('');
      await finish(project, skipped);
    } catch (err) {
      setNotice('');
      setError(err?.message || 'That repository could not be cloned.');
      setBusy(false);
    }
  };

  const handleFiles = async (fileList, mode = 'files') => {    const files = Array.from(fileList || []);
    if (!files.length) return;
    setBusy(true);
    setError('');
    setNotice('');
    try {
      if (files.length === 1 && /\.zip$/i.test(files[0].name)) {
        await handleZip(files[0]);
      } else if (files.length === 1 && /\.json$/i.test(files[0].name)) {
        await handleJson(files[0]);
      } else {
        const entries = [];
        for (const file of files) {
          if (/\.zip$/i.test(file.name)) {
            throw new Error('Import one ZIP at a time, or choose files and folders instead.');
          }
          if (file.size > IDE_LIMITS.fileBytes) continue;
          entries.push({
            path: file.webkitRelativePath || file.name,
            content: await readText(file),
          });
        }
        const { project, skipped } = projectFromFiles(entries, {
          name:
            mode === 'folder' && files[0]?.webkitRelativePath
              ? files[0].webkitRelativePath.split('/')[0]
              : 'Imported project',
          stripRoot: mode === 'folder',
        });
        await finish(project, skipped);
      }
    } catch (err) {
      setError(err?.message || 'That import could not be read.');
      setBusy(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Import or clone a project"
      onClick={close}
      className="fixed inset-0 z-[130] flex items-center justify-center bg-slate-950/80 p-3 backdrop-blur-sm"
    >
      <div
        ref={panelRef}
        tabIndex={-1}
        onClick={(event) => event.stopPropagation()}
        className="flex max-h-[90vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-slate-700 bg-slate-900 shadow-2xl outline-none"
      >
        <div className="flex items-start justify-between gap-3 border-b border-slate-800 px-4 py-3">
          <div>
            <h2 className="text-sm font-bold text-white">Import or clone a project</h2>
            <p className="mt-0.5 text-[11px] leading-5 text-slate-400">
              Bring a project from your computer, or clone a public repository.
              ZIP archives, JSON exports, folders and individual text files are supported.
            </p>
          </div>
          <button
            type="button"
            onClick={close}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
            aria-label="Close import"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-auto p-4">
          <form
            onSubmit={handleClone}
            className="mb-4 rounded-2xl border border-slate-800 bg-slate-950/50 p-3"
          >
            <p className="flex items-center gap-1.5 text-xs font-semibold text-white">
              <GitBranch className="h-3.5 w-3.5 text-red-400" /> Clone a public repository
            </p>
            <p className="mt-1 text-[11px] leading-5 text-slate-400">
              GitHub, GitLab, Bitbucket or Codeberg. Dependencies, build output and
              binaries are skipped.
            </p>
            <div className="mt-2 flex flex-col gap-2 sm:flex-row">
              <label className="min-w-0 flex-1">
                <span className="sr-only">Repository URL</span>
                <input
                  type="url"
                  inputMode="url"
                  autoComplete="off"
                  spellCheck={false}
                  value={repoUrl}
                  onChange={(event) => setRepoUrl(event.target.value)}
                  disabled={!canClone || busy}
                  placeholder="https://github.com/owner/repository"
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-2 text-xs text-white placeholder:text-slate-500 focus:border-red-500 focus:outline-none focus:ring-1 focus:ring-red-500 disabled:cursor-not-allowed disabled:text-slate-500"
                />
              </label>
              <label className="sm:w-36">
                <span className="sr-only">Branch (optional)</span>
                <input
                  type="text"
                  autoComplete="off"
                  spellCheck={false}
                  value={branch}
                  onChange={(event) => setBranch(event.target.value)}
                  disabled={!canClone || busy}
                  placeholder="branch (optional)"
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-2 text-xs text-white placeholder:text-slate-500 focus:border-red-500 focus:outline-none focus:ring-1 focus:ring-red-500 disabled:cursor-not-allowed disabled:text-slate-500"
                />
              </label>
              <button
                type="submit"
                disabled={!canClone || busy || !repoUrl.trim()}
                className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg bg-red-600 px-3 py-2 text-xs font-bold text-white hover:bg-red-500 disabled:cursor-not-allowed disabled:bg-red-950 disabled:text-red-200"
              >
                {busy ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <GitBranch className="h-3.5 w-3.5" />
                )}
                Clone
              </button>
            </div>
            {!canClone && (
              <p className="mt-2 text-[11px] leading-5 text-amber-300">
                Sign in to clone repositories. Importing files and ZIP archives works
                without an account.
              </p>
            )}
          </form>

          <div
            onDragOver={(event) => {
              event.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(event) => {
              event.preventDefault();
              setDragging(false);
              handleFiles(event.dataTransfer.files);
            }}
            className={`flex flex-col items-center justify-center rounded-2xl border-2 border-dashed px-4 py-8 text-center transition ${
              dragging
                ? 'border-red-500 bg-red-950/20'
                : 'border-slate-700 bg-slate-950/40'
            }`}
          >
            <Upload className={`h-8 w-8 ${dragging ? 'text-red-400' : 'text-slate-400'}`} />
            <p className="mt-3 text-xs font-semibold text-white">
              Drop a ZIP, JSON file or text files here
            </p>
            <p className="mt-1 max-w-sm text-[11px] leading-5 text-slate-400">
              Up to {formatBytes(IDE_LIMITS.importBytes)} and {IDE_LIMITS.importFiles}{' '}
              files. Dependencies, build output and binaries are skipped.
            </p>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              <button
                type="button"
                onClick={() => fileInput.current?.click()}
                disabled={busy}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 px-3 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <FileArchive className="h-3.5 w-3.5" /> Choose ZIP or JSON
              </button>
              <button
                type="button"
                onClick={() => folderInput.current?.click()}
                disabled={busy}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 px-3 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <FolderOpen className="h-3.5 w-3.5" /> Choose folder
              </button>
            </div>
          </div>

          <input
            ref={fileInput}
            type="file"
            accept=".zip,.json,text/*"
            multiple
            className="hidden"
            onChange={(event) => {
              handleFiles(event.target.files);
              event.target.value = '';
            }}
          />
          <input
            ref={folderInput}
            type="file"
            multiple
            webkitdirectory=""
            directory=""
            className="hidden"
            onChange={(event) => {
              handleFiles(event.target.files, 'folder');
              event.target.value = '';
            }}
          />

          {busy && (
            <p className="mt-3 flex items-center gap-2 text-[11px] text-slate-400">
              <Loader2 className="h-3.5 w-3.5 animate-spin" /> Reading the project…
            </p>
          )}
          {error && (
            <p className="mt-3 rounded-lg border border-red-900/60 bg-red-950/30 px-3 py-2 text-[11px] leading-5 text-red-300">
              {error}
            </p>
          )}
          {notice && (
            <p className="mt-3 rounded-lg border border-emerald-900/60 bg-emerald-950/20 px-3 py-2 text-[11px] leading-5 text-emerald-300">
              {notice}
            </p>
          )}

          <div className="mt-4 rounded-xl border border-slate-800 bg-slate-950/50 p-3 text-[11px] leading-5 text-slate-400">
            <p className="font-semibold text-slate-200">Moving from another IDE</p>
            <p className="mt-1">
              Export a ZIP from VS Code, Replit or GitHub, then drop it here. Folder
              structure is kept, and the first HTML file opens automatically.
            </p>
          </div>
        </div>

        <div className="flex flex-none justify-end border-t border-slate-800 px-4 py-3">
          <button
            type="button"
            onClick={close}
            className="rounded-lg border border-slate-700 px-3 py-2 text-xs text-slate-300 hover:bg-slate-800"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

export default ImportDialog;
