import React, { useEffect, useRef } from 'react';
import {
  Check,
  Cloud,
  CloudOff,
  Copy,
  Download,
  FileArchive,
  HardDrive,
  LogIn,
  Pencil,
  Plus,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { formatBytes } from '../../lib/ideProjects';

const relativeTime = (value) => {
  const time = new Date(value).getTime();
  if (!Number.isFinite(time)) return 'just now';
  const seconds = Math.round((Date.now() - time) / 1000);
  if (seconds < 60) return 'just now';
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  if (days < 30) return `${days}d ago`;
  return new Date(value).toLocaleDateString();
};

const ProjectMenu = ({
  projects,
  activeId,
  activeProject,
  guest,
  user,
  saveState,
  localCount,
  projectLimit,
  usedBytes = 0,
  quotaBytes = 0,
  onClose,
  onOpen,
  onCreate,
  onImport,
  onRename,
  onDuplicate,
  onDelete,
  onExportJson,
  onExportZip,
  onSignIn,
  onImportLocal,
  onRetrySync,
}) => {
  const panelRef = useRef(null);
  const restoreRef = useRef(null);

  useEffect(() => {
    restoreRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const panel = panelRef.current;
    if (panel) panel.focus();
    const onKey = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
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
  }, [onClose]);

  return (
  <>
    <div
      className="fixed inset-0 z-[90] bg-slate-950/50 sm:bg-transparent"
      onClick={onClose}
      aria-hidden="true"
    />
    <div
      ref={panelRef}
      id="ide-project-menu"
      role="dialog"
      aria-modal="true"
      aria-label="Projects"
      tabIndex={-1}
      className="fixed inset-x-3 top-14 z-[100] flex max-h-[calc(100dvh-4.5rem)] flex-col overflow-hidden rounded-2xl border border-slate-700 bg-slate-900 shadow-2xl outline-none sm:absolute sm:inset-x-auto sm:top-full sm:left-0 sm:mt-2 sm:w-[24rem] sm:max-w-[calc(100vw-1rem)]"
    >
      <div className="flex items-start justify-between gap-3 border-b border-slate-800 px-4 py-3">
        <div>
          <h2 className="text-sm font-bold text-white">Your projects</h2>
          <p className="mt-0.5 text-[11px] text-slate-400">
            {guest
              ? `${projects.length} saved in this browser`
              : `${projects.length} of ${projectLimit} cloud projects${
                  quotaBytes ? ` · ${formatBytes(usedBytes)} of ${formatBytes(quotaBytes)}` : ''
                }`}
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
          aria-label="Close projects"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto p-2">
        {projects.length ? (
          projects.map((project) => (
            <button
              key={project.id}
              type="button"
              aria-current={project.id === activeId ? 'true' : undefined}
              onClick={() => {
                onOpen(project.id);
                onClose();
              }}
              className={`mb-1 flex w-full items-start gap-2 rounded-xl px-2.5 py-2 text-left transition ${
                project.id === activeId
                  ? 'bg-red-600/15 text-white ring-1 ring-inset ring-red-500/40'
                  : 'text-slate-300 hover:bg-slate-800'
              }`}
            >
              <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-slate-800 text-[11px] font-bold text-amber-400">
                {project.name.slice(0, 1).toUpperCase()}
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-1.5">
                  <span className="truncate text-xs font-semibold">{project.name}</span>
                  {project.id === activeId && <Check className="h-3 w-3 shrink-0 text-red-400" />}
                </span>
                <span className="mt-0.5 block truncate text-[11px] text-slate-400">
                  {project.fileCount || 0} files · {formatBytes(project.byteSize)} ·{' '}
                  {relativeTime(project.updatedAt)}
                </span>
              </span>
            </button>
          ))
        ) : (
          <p className="px-3 py-6 text-center text-xs text-slate-500">
            No projects yet. Create one to get started.
          </p>
        )}
      </div>

      <div className="grid flex-none grid-cols-2 gap-1.5 border-t border-slate-800 p-2">
        <button
          type="button"
          onClick={() => {
            onCreate();
            onClose();
          }}
          className="flex items-center gap-2 rounded-lg bg-red-600 px-2.5 py-2 text-xs font-bold text-white hover:bg-red-500"
        >
          <Plus className="h-3.5 w-3.5" /> New project
        </button>
        <button
          type="button"
          onClick={() => {
            onImport();
            onClose();
          }}
          className="flex items-center gap-2 rounded-lg border border-slate-700 px-2.5 py-2 text-xs text-slate-200 hover:bg-slate-800"
        >
          <Upload className="h-3.5 w-3.5" /> Import / clone
        </button>
        <button
          type="button"
          onClick={() => {
            onRename();
            onClose();
          }}
          disabled={!activeProject}
          className="flex items-center gap-2 rounded-lg border border-slate-700 px-2.5 py-2 text-xs text-slate-200 hover:bg-slate-800 disabled:cursor-not-allowed disabled:text-slate-500"
        >
          <Pencil className="h-3.5 w-3.5" /> Rename
        </button>
        <button
          type="button"
          onClick={() => {
            onDuplicate();
            onClose();
          }}
          disabled={!activeProject}
          className="flex items-center gap-2 rounded-lg border border-slate-700 px-2.5 py-2 text-xs text-slate-200 hover:bg-slate-800 disabled:cursor-not-allowed disabled:text-slate-500"
        >
          <Copy className="h-3.5 w-3.5" /> Duplicate
        </button>
        <button
          type="button"
          onClick={() => {
            onExportZip();
            onClose();
          }}
          disabled={!activeProject}
          className="flex items-center gap-2 rounded-lg border border-slate-700 px-2.5 py-2 text-xs text-slate-200 hover:bg-slate-800 disabled:cursor-not-allowed disabled:text-slate-500"
        >
          <FileArchive className="h-3.5 w-3.5" /> Download .zip
        </button>
        <button
          type="button"
          onClick={() => {
            onExportJson();
            onClose();
          }}
          disabled={!activeProject}
          className="flex items-center gap-2 rounded-lg border border-slate-700 px-2.5 py-2 text-xs text-slate-200 hover:bg-slate-800 disabled:cursor-not-allowed disabled:text-slate-500"
        >
          <Download className="h-3.5 w-3.5" /> Export JSON
        </button>
        <button
          type="button"
          onClick={() => {
            onDelete();
            onClose();
          }}
          disabled={!activeProject}
          className="col-span-2 flex items-center gap-2 rounded-lg border border-red-900/60 px-2.5 py-2 text-xs text-red-300 hover:bg-red-950/40 disabled:cursor-not-allowed disabled:text-slate-500"
        >
          <Trash2 className="h-3.5 w-3.5" /> Delete this project
        </button>
      </div>

      <div className="flex-none border-t border-slate-800 px-3 py-2.5">
        {guest ? (
          <div className="rounded-xl border border-red-900/50 bg-red-950/20 p-2.5">
            <p className="text-[11px] font-semibold text-white">
              Save this project to your account
            </p>
            <p className="mt-1 text-[11px] leading-5 text-slate-400">
              Sign in to sync every folder and file across devices, and keep your work
              when this browser is cleared.
            </p>
            <button
              type="button"
              onClick={onSignIn}
              className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-white px-2.5 py-1.5 text-[11px] font-bold text-slate-900 hover:bg-slate-200"
            >
              <LogIn className="h-3 w-3" /> Sign in to sync
            </button>
          </div>
        ) : (
          <div className="space-y-2">
            <p className="flex items-center gap-1.5 text-[11px] text-slate-400">
              <Cloud className="h-3.5 w-3.5 text-emerald-400" />
              {user?.firstName ? `${user.firstName}, your work is` : 'Your work is'}{' '}
              {saveState === 'saving'
                ? 'saving…'
                : saveState === 'error'
                ? 'not saved yet'
                : 'saved to your account'}
            </p>
            {saveState === 'error' && (
              <button
                type="button"
                onClick={onRetrySync}
                className="inline-flex items-center gap-1.5 rounded-lg border border-amber-700 px-2 py-1 text-[11px] font-semibold text-amber-300 hover:bg-amber-950/30"
              >
                <CloudOff className="h-3 w-3" /> Retry save
              </button>
            )}
            {localCount > 0 && (
              <button
                type="button"
                onClick={onImportLocal}
                className="flex w-full items-center gap-2 rounded-lg border border-slate-700 px-2.5 py-2 text-left text-[11px] text-slate-300 hover:bg-slate-800"
              >
                <HardDrive className="h-3.5 w-3.5" />
                Import {localCount} project{localCount === 1 ? '' : 's'} saved in this browser
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  </>
  );
};

export default ProjectMenu;
