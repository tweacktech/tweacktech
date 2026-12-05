import React, { useEffect, useRef, useState } from 'react';
import {
  Braces,
  Database,
  FileCode2,
  FolderPlus,
  Globe2,
  Loader2,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { PROJECT_TEMPLATES, getTemplate } from '../../lib/ideProjects';
import { LANGUAGES } from '../../lib/ideLanguages';

const ICONS = {
  Sparkles,
  Globe2,
  Braces,
  FileCode2,
  ShieldCheck,
  Database,
};

const Modal = ({ title, description, onClose, children, width = 'max-w-2xl' }) => {
  const panelRef = useRef(null);
  const restoreRef = useRef(null);

  useEffect(() => {
    restoreRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const panel = panelRef.current;
    // Move focus into the dialog, preferring the first field the dialog marks
    // for autofocus so keyboard users never start outside the modal.
    const target =
      panel?.querySelector('[autofocus]') ||
      panel?.querySelector('input, select, textarea') ||
      panel?.querySelector('button') ||
      panel;
    if (target && typeof target.focus === 'function') target.focus();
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

  const trapTab = (event) => {
    if (event.key !== 'Tab') return;
    const panel = panelRef.current;
    if (!panel) return;
    const focusable = Array.from(
      panel.querySelectorAll(
        'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])',
      ),
    ).filter((element) => element.offsetParent !== null);
    if (!focusable.length) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={onClose}
      className="fixed inset-0 z-[130] flex items-center justify-center bg-slate-950/80 p-3 backdrop-blur-sm"
    >
      <div
        ref={panelRef}
        tabIndex={-1}
        onKeyDown={trapTab}
        onClick={(event) => event.stopPropagation()}
        className={`flex max-h-[90vh] w-full ${width} flex-col overflow-hidden rounded-2xl border border-slate-700 bg-slate-900 shadow-2xl outline-none`}
      >
        <div className="flex flex-none items-start justify-between gap-3 border-b border-slate-800 px-4 py-3">
          <div>
            <h2 className="text-sm font-bold text-white">{title}</h2>
            {description && (
              <p className="mt-0.5 max-w-xl text-[11px] leading-5 text-slate-400">
                {description}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
            aria-label="Close dialog"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
};

export const NewProjectDialog = ({
  open,
  onClose,
  onCreate,
  initialLanguage = 'javascript',
  projectCount = 0,
  limit = 40,
}) => {
  const [name, setName] = useState('');
  const [template, setTemplate] = useState('starter');
  const [language, setLanguage] = useState(initialLanguage);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    const definition = getTemplate('starter');
    setName(definition.defaultName);
    setTemplate('starter');
    setLanguage(initialLanguage);
    setError('');
    setBusy(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, initialLanguage]);

  if (!open) return null;
  const definition = getTemplate(template);
  const atLimit = projectCount >= limit;

  const submit = async (event) => {
    event.preventDefault();
    if (busy) return;
    if (atLimit) {
      setError(`You have reached the ${limit} project limit. Delete a project to make room.`);
      return;
    }
    setBusy(true);
    setError('');
    try {
      await onCreate({ name: name.trim() || definition.defaultName, template, language });
      onClose();
    } catch (err) {
      setError(err?.message || 'Could not create that project.');
      setBusy(false);
    }
  };

  return (
    <Modal
      title="New project"
      description="Start from a working template or a single file. Folders, linked CSS and JavaScript, and multi-file Python all run in the browser."
      onClose={onClose}
    >
      <form onSubmit={submit} className="flex min-h-0 flex-1 flex-col">
        <div className="flex-none border-b border-slate-800 px-4 py-3">
          <label htmlFor="project-name" className="text-[11px] font-bold uppercase tracking-widest text-slate-400">
            Project name
          </label>
          <div className="mt-1.5 flex flex-wrap items-center gap-2">
            <input
              id="project-name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              maxLength={80}
              autoFocus
              onFocus={(event) => event.target.select()}
              className="min-w-0 flex-1 rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white outline-none focus:border-red-500"
              placeholder={definition.defaultName}
            />
            {template === 'starter' && (
              <select
                value={language}
                onChange={(event) => setLanguage(event.target.value)}
                className="rounded-lg border border-slate-700 bg-slate-950 px-2 py-2 text-xs text-slate-200 outline-none"
                aria-label="Starter language"
              >
                {LANGUAGES.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.label}
                  </option>
                ))}
              </select>
            )}
          </div>
        </div>

        <div className="min-h-0 flex-1 overflow-auto px-4 py-4">
          <h3 className="mb-2 text-[10px] font-bold uppercase tracking-widest text-slate-500">
            Choose a template
          </h3>
          <div className="grid gap-2 sm:grid-cols-2">
            {PROJECT_TEMPLATES.map((item) => {
              const Icon = ICONS[item.icon] || Sparkles;
              const active = item.id === template;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setTemplate(item.id);
                    if (name === definition.defaultName || !name.trim()) {
                      setName(item.defaultName);
                    }
                  }}
                  className={`flex items-start gap-3 rounded-xl border p-3 text-left transition ${
                    active
                      ? 'border-red-500 bg-red-600/10'
                      : 'border-slate-700 bg-slate-950/50 hover:border-slate-500'
                  }`}
                >
                  <span
                    className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                      active ? 'bg-red-600 text-white' : 'bg-slate-800 text-slate-300'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                  </span>
                  <span className="min-w-0">
                    <span className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-bold text-white">{item.name}</span>
                      <span className="rounded-full bg-slate-800 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-slate-300">
                        {item.tag}
                      </span>
                    </span>
                    <span className="mt-1 block text-[11px] leading-5 text-slate-400">
                      {item.description}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>

          <div className="mt-4 rounded-xl border border-slate-800 bg-slate-950/50 p-3 text-[11px] leading-5 text-slate-400">
            <p className="font-semibold text-slate-200">What you get</p>
            <p className="mt-1">
              A real folder tree, autosave, linked HTML/CSS/JS previews, multi-file Python,
              CommonJS bundling for JavaScript, ZIP import and export, and quick open with{' '}
              <kbd className="rounded border border-slate-700 px-1">Ctrl</kbd>+
              <kbd className="rounded border border-slate-700 px-1">P</kbd>.
            </p>
          </div>
        </div>

        {error && (
          <p className="mx-4 mb-2 rounded-lg border border-red-900/60 bg-red-950/30 px-3 py-2 text-[11px] text-red-300">
            {error}
          </p>
        )}

        <div className="flex flex-none flex-wrap items-center justify-between gap-2 border-t border-slate-800 px-4 py-3">
          <span className="text-[10px] text-slate-500">
            {projectCount} of {limit} projects used
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-700 px-3 py-2 text-xs text-slate-300 hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy || atLimit}
              className="inline-flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-xs font-bold text-white hover:bg-red-500 disabled:opacity-50"
            >
              {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Create project
            </button>
          </div>
        </div>
      </form>
    </Modal>
  );
};

export const RenameProjectDialog = ({ open, currentName, onClose, onRename }) => {
  const [name, setName] = useState(currentName || '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      setName(currentName || '');
      setBusy(false);
      setError('');
    }
  }, [open, currentName]);

  if (!open) return null;

  const submit = async (event) => {
    event.preventDefault();
    if (!name.trim() || busy) return;
    setBusy(true);
    try {
      await onRename(name.trim());
      onClose();
    } catch (err) {
      setError(err?.message || 'Could not rename this project.');
      setBusy(false);
    }
  };

  return (
    <Modal title="Rename project" onClose={onClose} width="max-w-md">
      <form onSubmit={submit}>
        <div className="px-4 py-4">
          <label htmlFor="rename-project" className="text-[10px] font-bold uppercase tracking-widest text-slate-500">
            Project name
          </label>
          <input
            id="rename-project"
            autoFocus
            onFocus={(event) => event.target.select()}
            value={name}
            maxLength={80}
            onChange={(event) => setName(event.target.value)}
            className="mt-1.5 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white outline-none focus:border-red-500"
          />
          {error && <p className="mt-2 text-[11px] text-red-300">{error}</p>}
        </div>
        <div className="flex justify-end gap-2 border-t border-slate-800 px-4 py-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-700 px-3 py-2 text-xs text-slate-300 hover:bg-slate-800"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={busy || !name.trim()}
            className="inline-flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-xs font-bold text-white hover:bg-red-500 disabled:opacity-50"
          >
            {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            Save name
          </button>
        </div>
      </form>
    </Modal>
  );
};

export const NewFolderDialog = ({ open, location, onClose, onCreate }) => {
  const [name, setName] = useState('new-folder');
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      setName('new-folder');
      setError('');
    }
  }, [open]);

  if (!open) return null;

  const submit = (event) => {
    event.preventDefault();
    const value = name.trim();
    if (!value) return;
    const created = onCreate(value);
    if (created === false) {
      setError('A folder with that name already exists here.');
      return;
    }
    onClose();
  };

  return (
    <Modal title="New folder" onClose={onClose} width="max-w-md">
      <form onSubmit={submit}>
        <div className="px-4 py-4">
          <p className="mb-3 flex items-center gap-2 rounded-lg border border-slate-800 bg-slate-950/60 px-3 py-2 text-[11px] text-slate-400">
            <FolderPlus className="h-3.5 w-3.5 text-amber-400" /> Location:{' '}
            <span className="truncate font-mono text-slate-300">{location || 'Project root'}</span>
          </p>
          <label htmlFor="new-folder" className="text-[10px] font-bold uppercase tracking-widest text-slate-500">
            Folder name
          </label>
          <input
            id="new-folder"
            autoFocus
            onFocus={(event) => event.target.select()}
            value={name}
            maxLength={80}
            onChange={(event) => setName(event.target.value)}
            className="mt-1.5 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white outline-none focus:border-red-500"
          />
          {error && <p className="mt-2 text-[11px] text-red-300">{error}</p>}
        </div>
        <div className="flex justify-end gap-2 border-t border-slate-800 px-4 py-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-700 px-3 py-2 text-xs text-slate-300 hover:bg-slate-800"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={!name.trim()}
            className="rounded-lg bg-red-600 px-4 py-2 text-xs font-bold text-white hover:bg-red-500 disabled:opacity-50"
          >
            Create folder
          </button>
        </div>
      </form>
    </Modal>
  );
};

export const NewFileDialog = ({
  open,
  onClose,
  onCreate,
  language,
  onLanguage,
  name,
  onName,
  folders,
  parentId,
  onParent,
  defaultName,
}) => {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (event) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const submit = (event) => {
    event.preventDefault();
    onCreate({ language, name, parentId });
  };

  return (
    <Modal
      title="New file"
      description="Pick a language and a folder. Every language has a runnable starter."
      onClose={onClose}
      width="max-w-2xl"
    >
      <form onSubmit={submit} className="flex min-h-0 flex-1 flex-col">
        <div className="grid flex-none gap-3 border-b border-slate-800 px-4 py-3 sm:grid-cols-[1fr_12rem]">
          <div>
            <label htmlFor="new-file-name" className="text-[10px] font-bold uppercase tracking-widest text-slate-500">
              File name
            </label>
            <input
              id="new-file-name"
              autoFocus
              value={name}
              onChange={(event) => onName(event.target.value)}
              onFocus={(event) => event.target.select()}
              className="mt-1.5 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-xs text-white outline-none focus:border-red-500"
              placeholder={defaultName}
            />
          </div>
          <div>
            <label htmlFor="new-file-folder" className="text-[10px] font-bold uppercase tracking-widest text-slate-500">
              Folder
            </label>
            <select
              id="new-file-folder"
              value={parentId || ''}
              onChange={(event) => onParent(event.target.value || null)}
              className="mt-1.5 w-full rounded-lg border border-slate-700 bg-slate-950 px-2 py-2 text-xs text-slate-200 outline-none"
            >
              <option value="">Project root</option>
              {folders.map((folder) => (
                <option key={folder.id} value={folder.id}>
                  {folder.path}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="min-h-0 flex-1 space-y-5 overflow-auto px-4 py-4">
          {[
            ['browser', 'Runs in your browser', 'JavaScript, TypeScript, Python, SQL, JSON and YAML'],
            ['preview', 'Live preview', 'HTML, CSS and Markdown render when you press Run'],
            ['remote', 'Free remote runner', 'Compiled languages run on Judge0 CE'],
            ['text', 'Text and config', 'Stored in the project and editable, not executed'],
          ].map(([mode, label, hint]) => {
            const items = LANGUAGES.filter((item) => item.mode === mode);
            if (!items.length) return null;
            return (
              <section key={mode}>
                <h3 className="mb-2 flex flex-wrap items-baseline gap-2 text-[11px] font-bold uppercase tracking-widest text-slate-400">
                  {label}
                  <span className="text-[11px] font-normal normal-case tracking-normal text-slate-400">
                    {hint}
                  </span>
                </h3>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {items.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onLanguage(item.id)}
                      className={`flex items-center justify-between rounded-lg border px-3 py-2 text-left text-xs transition ${
                        language === item.id
                          ? 'border-red-500 bg-red-600/15 text-white'
                          : 'border-slate-700 bg-slate-950/60 text-slate-300 hover:border-slate-500 hover:text-white'
                      }`}
                    >
                      <span className="font-semibold">{item.label}</span>
                      <span className="font-mono text-[10px] text-slate-500">.{item.ext}</span>
                    </button>
                  ))}
                </div>
              </section>
            );
          })}
        </div>
        <div className="flex flex-none justify-end gap-2 border-t border-slate-800 px-4 py-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-700 px-3 py-2 text-xs text-slate-300 hover:bg-slate-800"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="min-w-0 truncate rounded-lg bg-red-600 px-4 py-2 text-xs font-bold text-white hover:bg-red-500"
          >
            Create {name || defaultName}
          </button>
        </div>
      </form>
    </Modal>
  );
};

export const ConfirmDialog = ({ open, title, description, confirmLabel, onClose, onConfirm }) => {
  if (!open) return null;
  return (
    <Modal title={title} description={description} onClose={onClose} width="max-w-md">
      <div className="flex justify-end gap-2 px-4 py-4">
        <button
          type="button"
          onClick={onClose}
          className="rounded-lg border border-slate-700 px-3 py-2 text-xs text-slate-300 hover:bg-slate-800"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={onConfirm}
          className="rounded-lg bg-red-600 px-4 py-2 text-xs font-bold text-white hover:bg-red-500"
        >
          {confirmLabel}
        </button>
      </div>
    </Modal>
  );
};

export default Modal;
