import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  ChevronDown,
  CircleAlert,
  Cloud,
  CloudOff,
  ExternalLink,
  FilePlus2,
  FolderGit2,
  FolderPlus,
  HardDrive,
  HelpCircle,
  Loader2,
  Maximize2,
  Minimize2,
  PanelLeft,
  Play,
  Search,
  Terminal,
  X,
} from 'lucide-react';
import { useAuth } from '../AuthContext';
import { LANGUAGES, getLanguage, renameExtension } from '../lib/ideLanguages';
import { runFile } from '../lib/ideRunner';
import { highlightSegments, tokenColor } from '../lib/ideHighlight';
import {
  IDE_LIMITS,
  addFile,
  addFolder,
  cloneProject,
  createProject,
  descendantsOf,
  downloadNode,
  downloadProjectJson,
  downloadProjectZip,
  duplicateNode,
  formatBytes,
  loadLocalProjects,
  moveNode,
  nextFileInFolder,
  nodePath,
  normalizeProject,
  projectProblems,
  projectSummary,
  readActiveProjectId,
  readImportedIds,
  readProjectUiState,
  rememberImportedIds,
  removeNode,
  renameNode,
  saveLocalProjects,
  writeActiveProjectId,
  writeProjectUiState,
} from '../lib/ideProjects';
import {
  createCloudProject,
  deleteCloudProject,
  getCloudProject,
  listCloudProjects,
  projectErrorMessage,
  updateCloudProject,
} from '../lib/ideCloud';
import FileTree from './ide/FileTree';
import FullProjectDialog from './ide/FullProjectDialog';
import ImportDialog from './ide/ImportDialog';
import NodeMenu from './ide/NodeMenu';
import ProjectMenu from './ide/ProjectMenu';
import QuickOpen from './ide/QuickOpen';
import {
  ConfirmDialog,
  NewFileDialog,
  NewFolderDialog,
  NewProjectDialog,
  RenameProjectDialog,
} from './ide/ProjectDialogs';

const LINE_HEIGHT = 24;

// Injected into HTML previews so script errors can be reported with a line
// number. Kept on one line to make the offset calculation trivial.
const PREVIEW_HOOK = `<script>(function(){window.addEventListener('error',function(e){parent.postMessage({source:'tweack-ide-preview',message:e.message,line:e.lineno,column:e.colno},'*');return true;});window.addEventListener('unhandledrejection',function(e){parent.postMessage({source:'tweack-ide-preview',message:String(e.reason),line:1,column:1},'*');});})();</script>`;

const injectHook = (html) => {
  const head = /<head[^>]*>/i.exec(html);
  const doctype = /<!doctype[^>]*>/i.exec(html);
  if (head) {
    const index = head.index + head[0].length;
    return {
      doc: `${html.slice(0, index)}${PREVIEW_HOOK}${html.slice(index)}`,
      offset: html.slice(0, index).split('\n').length - 1,
    };
  }
  if (doctype) {
    const index = doctype.index + doctype[0].length;
    return {
      doc: `${html.slice(0, index)}\n${PREVIEW_HOOK}${html.slice(index)}`,
      offset: html.slice(0, index).split('\n').length,
    };
  }
  return { doc: `${PREVIEW_HOOK}\n${html}`, offset: 1 };
};

const firstFile = (nodes) => (nodes || []).find((node) => node.kind === 'file');

const pendingLocalCount = (userId) => {
  if (!userId) return 0;
  const imported = readImportedIds(userId);
  return loadLocalProjects().filter((project) => !imported.has(project.id)).length;
};

const relativeProjectName = (name, projects) => {
  const used = new Set(projects.map((project) => project.name.toLowerCase()));
  if (!used.has(name.toLowerCase())) return name;
  let index = 2;
  while (used.has(`${name} ${index}`.toLowerCase())) index += 1;
  return `${name} ${index}`;
};

/**
 * Project-based code workspace.
 *
 * Guests keep projects in localStorage. Signed-in learners get the same
 * folders and files, saved through /api/ide/projects so they can open the IDE
 * on another device. Editing, switching and previewing stay available without
 * an account; the cloud only adds durability and sync.
 */
const IdeWorkspace = ({
  initialLanguage = null,
  heading = 'Free online IDE',
  guideOpen: guideOpenProp,
  onToggleGuide,
}) => {
  const { user, api, isAuthenticated, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [localGuideOpen, setLocalGuideOpen] = useState(false);
  const guideOpen = guideOpenProp ?? localGuideOpen;
  const setGuideOpenState = useCallback(
    (open) => {
      if (onToggleGuide) onToggleGuide(open);
      else setLocalGuideOpen(open);
    },
    [onToggleGuide],
  );

  const [project, setProject] = useState(null);
  const [projects, setProjects] = useState([]);
  const [scope, setScope] = useState('guest');
  const [scopeCloudLimits, setCloudLimits] = useState({});
  const [bootError, setBootError] = useState('');
  const [bootLoading, setBootLoading] = useState(true);
  const [bootNonce, setBootNonce] = useState(0);
  const [loadingProject, setLoadingProject] = useState(false);
  const [saveState, setSaveState] = useState('local');
  const [syncError, setSyncError] = useState('');
  const [localPending, setLocalPending] = useState(0);
  const [notice, setNotice] = useState(null);

  const [output, setOutput] = useState([]);
  const [diagnostics, setDiagnostics] = useState([]);
  const [preview, setPreview] = useState(null);
  const [previewOffset, setPreviewOffset] = useState(1);
  const [running, setRunning] = useState(false);
  const [status, setStatus] = useState('Ready');
  const [cursor, setCursor] = useState({ line: 1, column: 1 });
  const [tab, setTab] = useState('console');
  const [resultsOpen, setResultsOpen] = useState(true);

  const [expanded, setExpanded] = useState(() => new Set());
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [explorerOpen, setExplorerOpen] = useState(true);
  const [isMobileViewport, setIsMobileViewport] = useState(
    () =>
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(max-width: 639px)').matches,
  );
  const [contextMenu, setContextMenu] = useState(null);
  const [renamingId, setRenamingId] = useState(null);
  const [projectMenuOpen, setProjectMenuOpen] = useState(false);
  const [quickOpen, setQuickOpen] = useState(false);
  const [newProjectOpen, setNewProjectOpen] = useState(false);
  const [renameProjectOpen, setRenameProjectOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [fullProjectOpen, setFullProjectOpen] = useState(false);
  const [newFileOpen, setNewFileOpen] = useState(false);
  const [newFileParent, setNewFileParent] = useState(null);
  const [newFileLanguage, setNewFileLanguage] = useState('javascript');
  const [newFileName, setNewFileName] = useState('');
  const [newFolderOpen, setNewFolderOpen] = useState(false);
  const [newFolderParent, setNewFolderParent] = useState(null);
  const [confirm, setConfirm] = useState(null);

  const rootRef = useRef(null);
  const [fullscreen, setFullscreen] = useState(false);
  const [fullscreenSupported, setFullscreenSupported] = useState(false);

  const editorRef = useRef(null);
  const highlightedPreRef = useRef(null);
  const outputRef = useRef(null);
  const previewToken = useRef(Math.random().toString(36).slice(2));
  const projectRef = useRef(null);
  const projectsRef = useRef([]);
  const scopeRef = useRef('guest');
  const savedProjectRef = useRef(null);
  const saveTimerRef = useRef(null);
  const saveChainRef = useRef(Promise.resolve());
  const initialLanguageRef = useRef(initialLanguage);

  useEffect(() => {
    projectRef.current = project;
  }, [project]);

  useEffect(() => {
    projectsRef.current = projects;
  }, [projects]);

  const active = project?.nodes.find((node) => node.id === project.activeId) || firstFile(project?.nodes);
  const language = getLanguage(active?.language);
  const projectLimit =
    scope === 'cloud'
      ? Number(scopeCloudLimits.projects) || IDE_LIMITS.projects
      : IDE_LIMITS.localProjects;
  const cloudUsedBytes =
    scope === 'cloud' ? Number(scopeCloudLimits.usedBytes) || 0 : 0;
  const cloudQuotaBytes =
    scope === 'cloud'
      ? Number(scopeCloudLimits.quotaBytes) || 1_073_741_824
      : 0;

  /* ---------------------------------------------------------------------- */
  /* Loading projects                                                        */
  /* ---------------------------------------------------------------------- */

  const adoptProject = useCallback((raw) => {
    const ui = readProjectUiState(raw?.id);
    const next = normalizeProject({
      ...raw,
      activeId: ui?.activeId || raw?.activeId,
      openIds: ui?.openIds?.length ? ui.openIds : raw?.openIds,
    });
    projectRef.current = next;
    savedProjectRef.current = next;
    setProject(next);
    setExpanded(
      new Set(next.nodes.filter((node) => node.kind === 'folder').map((node) => node.id)),
    );
    writeActiveProjectId(next.id);
    writeProjectUiState(next.id, { activeId: next.activeId, openIds: next.openIds });
    setSaveState(scopeRef.current === 'guest' ? 'local' : 'saved');
    setSyncError('');
    setOutput([]);
    setDiagnostics([]);
    setPreview(null);
    setStatus('Ready');
    setTab('console');
    setRenamingId(null);
    setContextMenu(null);
    setSidebarOpen(false);
  }, []);

  useEffect(() => {
    if (authLoading) return undefined;
    let cancelled = false;

    const boot = async () => {
      setBootLoading(true);
      setBootError('');
      try {
        if (isAuthenticated) {
          const payload = await listCloudProjects(api);
          if (cancelled) return;
          let summaries = payload.projects;
          setCloudLimits(payload.limits || {});

          const local = loadLocalProjects();
          const imported = readImportedIds(user?.id);
          const pending = local.filter((item) => !imported.has(item.id));

          // First sign-in with an empty account: carry browser projects over
          // instead of showing an empty workspace.
          if (!summaries.length && pending.length) {
            const limit = Number(payload.limits?.projects) || IDE_LIMITS.projects;
            const moved = [];
            for (const draft of pending.slice(0, limit)) {
              try {
                await createCloudProject(api, draft);
                moved.push(draft.id);
              } catch {
                break;
              }
            }
            if (moved.length) {
              rememberImportedIds(user?.id, moved);
              const refreshed = await listCloudProjects(api);
              if (cancelled) return;
              summaries = refreshed.projects;
              setCloudLimits(refreshed.limits || {});
              setNotice({
                tone: 'success',
                text: `Moved ${moved.length} browser project${moved.length === 1 ? '' : 's'} into your account.`,
              });
            }
          }

          scopeRef.current = 'cloud';
          setScope('cloud');
          setProjects(summaries);
          setLocalPending(pendingLocalCount(user?.id));

          if (!summaries.length) {
            const draft = createProject({
              template: 'starter',
              language: initialLanguageRef.current || 'javascript',
            });
            const created = await createCloudProject(api, draft);
            if (cancelled) return;
            const next = normalizeProject(created);
            setProjects([projectSummary(next)]);
            adoptProject(next);
          } else {
            const preferred = readActiveProjectId();
            const target = summaries.find((item) => item.id === preferred) || summaries[0];
            const full = await getCloudProject(api, target.id);
            if (cancelled) return;
            adoptProject(full);
          }
        } else {
          let local = loadLocalProjects();
          if (!local.length) {
            const draft = createProject({
              template: 'starter',
              language: initialLanguageRef.current || 'javascript',
            });
            saveLocalProjects([draft]);
            local = [draft];
          }
          scopeRef.current = 'guest';
          setScope('guest');
          setCloudLimits({});
          setProjects(local.map(projectSummary));
          setLocalPending(0);
          const preferred = readActiveProjectId();
          adoptProject(local.find((item) => item.id === preferred) || local[0]);
        }
      } catch (error) {
        if (!cancelled) setBootError(projectErrorMessage(error));
      } finally {
        if (!cancelled) setBootLoading(false);
      }
    };

    boot();
    return () => {
      cancelled = true;
    };
  }, [authLoading, isAuthenticated, user?.id, api, bootNonce, adoptProject]);

  // Follow a language link such as /ide/python while the workspace is open.
  useEffect(() => {
    if (!initialLanguage || initialLanguageRef.current === initialLanguage) return;
    initialLanguageRef.current = initialLanguage;
    const current = projectRef.current;
    if (!current) return;
    const existing = current.nodes.find(
      (node) => node.kind === 'file' && node.language === initialLanguage,
    );
    if (existing) {
      setProject((prev) =>
        prev
          ? {
              ...prev,
              activeId: existing.id,
              openIds: prev.openIds.includes(existing.id)
                ? prev.openIds
                : [...prev.openIds, existing.id].slice(-8),
            }
          : prev,
      );
      return;
    }
    const { nodes, file } = addFile(current.nodes, { language: initialLanguage });
    setProject((prev) =>
      prev
        ? {
            ...prev,
            nodes,
            activeId: file.id,
            openIds: [...prev.openIds, file.id].slice(-8),
            updatedAt: new Date().toISOString(),
          }
        : prev,
    );
  }, [initialLanguage]);

  // Keep the active file's folder chain open, including files chosen with
  // quick open or reached from a run diagnostic.
  useEffect(() => {
    const current = projectRef.current;
    if (!current?.activeId) return;
    const byId = new Map(current.nodes.map((node) => [node.id, node]));
    let node = byId.get(current.activeId);
    setExpanded((prev) => {
      const next = new Set(prev);
      let changed = false;
      while (node?.parentId) {
        if (!next.has(node.parentId)) {
          next.add(node.parentId);
          changed = true;
        }
        node = byId.get(node.parentId);
      }
      return changed ? next : prev;
    });
  }, [project?.activeId, project?.id]);

  const projectId = project?.id;
  const projectActiveId = project?.activeId;
  const projectOpenIds = project?.openIds;

  useEffect(() => {
    if (!projectId) return;
    writeActiveProjectId(projectId);
    writeProjectUiState(projectId, {
      activeId: projectActiveId,
      openIds: projectOpenIds,
    });
  }, [projectId, projectActiveId, projectOpenIds]);

  useEffect(() => {
    if (outputRef.current) outputRef.current.scrollTop = outputRef.current.scrollHeight;
  }, [output, tab]);

  useEffect(() => {
    if (!notice) return undefined;
    // Errors stay until the reader dismisses them; confirmations can fade.
    if (notice.tone === 'error') return undefined;
    const timer = setTimeout(() => setNotice(null), 8000);
    return () => clearTimeout(timer);
  }, [notice]);

  useEffect(() => {
    if (!projectMenuOpen || !isAuthenticated || !user?.id) return;
    setLocalPending(pendingLocalCount(user.id));
  }, [projectMenuOpen, isAuthenticated, user?.id]);

  /* ---------------------------------------------------------------------- */
  /* Autosave and cloud sync                                                 */
  /* ---------------------------------------------------------------------- */

  const persistProject = useCallback(
    async (snapshot) => {
      if (!snapshot) return true;
      const problem = projectProblems(snapshot);
      if (problem) {
        setSyncError(problem);
        setSaveState('error');
        return false;
      }

      if (scopeRef.current === 'guest') {
        const local = loadLocalProjects();
        const next = [...local.filter((item) => item.id !== snapshot.id), snapshot];
        if (!saveLocalProjects(next)) {
          setSyncError('This browser could not store the project. Free some space and try again.');
          setSaveState('error');
          return false;
        }
        savedProjectRef.current = snapshot;
        setProjects(next.map(projectSummary));
        setSyncError('');
        if (projectRef.current === snapshot) setSaveState('local');
        return true;
      }

      setSaveState('saving');
      try {
        const previousBytes =
          projectsRef.current.find((item) => item.id === snapshot.id)?.byteSize || 0;
        const saved = await updateCloudProject(api, snapshot.id, snapshot);
        savedProjectRef.current = snapshot;
        setSyncError('');
        setProjects((prev) =>
          prev.map((item) => (item.id === saved.id ? projectSummary(saved) : item)),
        );
        setCloudLimits((prev) => {
          if (!prev || prev.quotaBytes === undefined) return prev;
          const quota = Number(prev.quotaBytes) || 1_073_741_824;
          const usedBytes = Math.max(
            0,
            (Number(prev.usedBytes) || 0) - previousBytes,
          ) + (Number(saved.byteSize) || 0);
          const projects =
            usedBytes >= quota * 0.75 ? 2 : usedBytes >= quota * 0.5 ? 3 : 5;
          return {
            ...prev,
            usedBytes,
            remainingBytes: Math.max(0, quota - usedBytes),
            projects,
          };
        });
        if (projectRef.current === snapshot) setSaveState('saved');
        return true;
      } catch (error) {
        setSyncError(projectErrorMessage(error));
        setSaveState('error');
        return false;
      }
    },
    [api],
  );

  const enqueueSave = useCallback(
    (snapshot) => {
      saveChainRef.current = saveChainRef.current
        .catch(() => {})
        .then(() => persistProject(snapshot))
        .catch(() => {});
    },
    [persistProject],
  );

  const saveNow = useCallback(async () => {
    if (saveTimerRef.current) {
      clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }
    const snapshot = projectRef.current;
    if (!snapshot) return true;
    const run = saveChainRef.current
      .catch(() => true)
      .then(() => persistProject(snapshot));
    saveChainRef.current = run.catch(() => {});
    return run.catch(() => false);
  }, [persistProject]);

  useEffect(() => {
    if (!project) return undefined;
    if (project === savedProjectRef.current) return undefined;
    setSaveState(scope === 'guest' ? 'local' : 'dirty');
    const snapshot = project;
    const delay = scope === 'guest' ? 350 : 1100;
    const timer = setTimeout(() => {
      saveTimerRef.current = null;
      enqueueSave(snapshot);
    }, delay);
    saveTimerRef.current = timer;
    return () => {
      clearTimeout(timer);
      if (saveTimerRef.current === timer) saveTimerRef.current = null;
    };
  }, [project, scope, enqueueSave]);

  // Save once more when the tab is hidden (closing, switching apps). The
  // request may not finish if the tab is being destroyed, but it usually does.
  useEffect(() => {
    const onHidden = () => {
      if (document.visibilityState === 'hidden' && projectRef.current) {
        saveNow();
      }
    };
    document.addEventListener('visibilitychange', onHidden);
    return () => document.removeEventListener('visibilitychange', onHidden);
  }, [saveNow]);

  // Track the mobile breakpoint so ARIA state (drawer vs sidebar) stays honest.
  useEffect(() => {
    const media =
      typeof window !== 'undefined' && typeof window.matchMedia === 'function'
        ? window.matchMedia('(max-width: 639px)')
        : null;
    if (!media) return undefined;
    const apply = (event) => setIsMobileViewport(event.matches);
    apply({ matches: media.matches });
    if (typeof media.addEventListener === 'function') {
      media.addEventListener('change', apply);
      return () => media.removeEventListener('change', apply);
    }
    if (typeof media.addListener === 'function') {
      media.addListener(apply);
      return () => media.removeListener(apply);
    }
    return undefined;
  }, []);

  // Explorer means the inline sidebar on desktop and the slide-over on phones.
  const toggleExplorer = useCallback(() => {
    if (isMobileViewport) setSidebarOpen((open) => !open);
    else setExplorerOpen((open) => !open);
  }, [isMobileViewport]);

  // Fullscreen. Mobile Safari on iPhone has no element fullscreen, so the
  // control only appears where the browser can actually honour it. The state is
  // driven by the fullscreenchange event so the button stays correct when the
  // reader leaves fullscreen with Escape or F11.
  const activeProjectId = project && project.id;
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return undefined;
    const canRequest =
      typeof root.requestFullscreen === 'function' ||
      typeof root.webkitRequestFullscreen === 'function';
    const enabled =
      document.fullscreenEnabled === true || document.webkitFullscreenEnabled === true;
    setFullscreenSupported(canRequest && enabled);

    const sync = () => {
      setFullscreen(Boolean(document.fullscreenElement || document.webkitFullscreenElement));
    };
    sync();
    document.addEventListener('fullscreenchange', sync);
    document.addEventListener('webkitfullscreenchange', sync);
    return () => {
      document.removeEventListener('fullscreenchange', sync);
      document.removeEventListener('webkitfullscreenchange', sync);
    };
    // The workspace only mounts once a project has loaded, so this has to run
    // again when the first project arrives.
  }, [activeProjectId]);

  const toggleFullscreen = useCallback(async () => {
    const root = rootRef.current;
    if (!root) return;
    const active = document.fullscreenElement || document.webkitFullscreenElement;
    try {
      if (active) {
        if (typeof document.exitFullscreen === 'function') await document.exitFullscreen();
        else if (typeof document.webkitExitFullscreen === 'function') document.webkitExitFullscreen();
        return;
      }
      if (typeof root.requestFullscreen === 'function') await root.requestFullscreen();
      else if (typeof root.webkitRequestFullscreen === 'function') root.webkitRequestFullscreen();
    } catch {
      setNotice({
        tone: 'error',
        text: 'Fullscreen was blocked by the browser. Press F11 (or fn+F) instead.',
      });
    }
  }, []);

  // Escape closes the top-most open IDE surface. Overlay state lives in the
  // component, so each value is read directly; the handler re-registers when
  // the stack changes.
  useEffect(() => {
    const onKey = (event) => {
      if (String(event.key || '').toLowerCase() !== 'escape') return;
      const closeOrder = [
        contextMenu,
        projectMenuOpen,
        quickOpen,
        newProjectOpen,
        renameProjectOpen,
        importOpen,
        newFileOpen,
        newFolderOpen,
        fullProjectOpen,
        Boolean(confirm),
        sidebarOpen,
      ];
      for (const open of closeOrder) {
        if (!open) continue;
        if (contextMenu) setContextMenu(null);
        else if (projectMenuOpen) setProjectMenuOpen(false);
        else if (quickOpen) setQuickOpen(false);
        else if (newProjectOpen) setNewProjectOpen(false);
        else if (renameProjectOpen) setRenameProjectOpen(false);
        else if (importOpen) setImportOpen(false);
        else if (newFileOpen) setNewFileOpen(false);
        else if (newFolderOpen) setNewFolderOpen(false);
        else if (fullProjectOpen) setFullProjectOpen(false);
        else if (confirm) setConfirm(null);
        else if (sidebarOpen) setSidebarOpen(false);
        break;
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [
    contextMenu,
    projectMenuOpen,
    quickOpen,
    newProjectOpen,
    renameProjectOpen,
    importOpen,
    newFileOpen,
    newFolderOpen,
    fullProjectOpen,
    confirm,
    sidebarOpen,
  ]);

  // Study mode: the workspace stays put until Exit IDE is used.
  useEffect(() => {
    const blockRefresh = (event) => {
      const key = String(event.key || '').toLowerCase();
      if (key === 'f5' || ((event.ctrlKey || event.metaKey) && key === 'r')) {
        event.preventDefault();
        event.stopPropagation();
      }
    };
    const warnOnLeave = (event) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('keydown', blockRefresh, true);
    window.addEventListener('beforeunload', warnOnLeave);
    return () => {
      window.removeEventListener('keydown', blockRefresh, true);
      window.removeEventListener('beforeunload', warnOnLeave);
    };
  }, []);

  useEffect(() => {
    const onKey = (event) => {
      const mod = event.metaKey || event.ctrlKey;
      const key = String(event.key || '').toLowerCase();
      // Keep the browser out of the way: dev tools shortcuts and reloads should
      // never interrupt the editor. Real IDE shortcuts (Ctrl+P/S/B/Enter) still win.
      const isDevToolShortcut =
        key === 'f12' ||
        ((event.ctrlKey || event.metaKey) && event.shiftKey && ['i', 'c', 'j'].includes(key));
      if (isDevToolShortcut) {
        event.preventDefault();
        return;
      }
      if (!mod) {
        if (key === 'f2' && projectRef.current?.activeId) {
          event.preventDefault();
          setRenamingId(projectRef.current.activeId);
        }
        return;
      }
      if (key === 'p') {
        event.preventDefault();
        setQuickOpen(true);
      } else if (key === 's') {
        event.preventDefault();
        saveNow();
      } else if (key === 'b') {
        event.preventDefault();
        toggleExplorer();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [saveNow, toggleExplorer]);

  /* ---------------------------------------------------------------------- */
  /* Project actions                                                         */
  /* ---------------------------------------------------------------------- */

  const openProject = useCallback(
    async (id, options = {}) => {
      if (!id) return;
      if (!options.force && projectRef.current?.id === id) {
        setProjectMenuOpen(false);
        return;
      }
      setProjectMenuOpen(false);

      const current = projectRef.current;
      if (current && current !== savedProjectRef.current) {
        const saved = await saveNow();
        if (!saved) {
          const proceed = window.confirm(
            'Your latest changes could not be saved. Open another project and lose them?',
          );
          if (!proceed) return;
        }
      }

      setLoadingProject(true);
      try {
        let next;
        if (scopeRef.current === 'cloud') {
          next = await getCloudProject(api, id);
        } else {
          next = loadLocalProjects().find((item) => item.id === id);
          if (!next) throw new Error('That project is no longer in this browser.');
        }
        adoptProject(next);
      } catch (error) {
        setNotice({ tone: 'error', text: projectErrorMessage(error) });
      } finally {
        setLoadingProject(false);
      }
    },
    [api, adoptProject, saveNow],
  );

  const createFromDraft = useCallback(
    async (draft) => {
      if (scopeRef.current === 'cloud') {
        if (projectsRef.current.length >= projectLimit) {
          throw new Error(
            `You have reached the ${projectLimit} project limit. Delete a project to make room.`,
          );
        }
        const created = await createCloudProject(api, draft);
        const next = normalizeProject({
          ...created,
          activeId: draft.activeId,
          openIds: draft.openIds,
        });
        setProjects((prev) => [projectSummary(next), ...prev]);
        adoptProject(next);
        return next;
      }

      const local = loadLocalProjects();
      if (local.length >= IDE_LIMITS.localProjects) {
        throw new Error(
          `Guests can keep ${IDE_LIMITS.localProjects} projects in this browser. Sign in to save more, or delete one.`,
        );
      }
      const next = normalizeProject(draft);
      if (!saveLocalProjects([...local, next])) {
        throw new Error('This browser could not store another project. Free some space and try again.');
      }
      setProjects([...local, next].map(projectSummary));
      adoptProject(next);
      return next;
    },
    [api, adoptProject, projectLimit],
  );

  const createNewProject = useCallback(
    async ({ name, template, language }) => {
      const draft = createProject({
        name: relativeProjectName(name, projectsRef.current),
        template,
        language,
      });
      await createFromDraft(draft);
      setNotice({ tone: 'success', text: `Created ${draft.name}.` });
    },
    [createFromDraft],
  );

  const duplicateActiveProject = useCallback(async () => {
    const current = projectRef.current;
    if (!current) return;
    try {
      const draft = cloneProject(
        current,
        relativeProjectName(`${current.name} copy`, projectsRef.current),
      );
      await createFromDraft(draft);
      setNotice({ tone: 'success', text: `Duplicated as ${draft.name}.` });
    } catch (error) {
      setNotice({ tone: 'error', text: projectErrorMessage(error) });
    }
  }, [createFromDraft]);

  const renameActiveProject = useCallback(async (name) => {
    const current = projectRef.current;
    if (!current) return;
    const next = { ...current, name, updatedAt: new Date().toISOString() };
    projectRef.current = next;
    setProject(next);
    setProjects((prev) =>
      prev.map((item) => (item.id === current.id ? { ...item, name } : item)),
    );
  }, []);

  const deleteActiveProject = useCallback(async () => {
    const current = projectRef.current;
    if (!current) return;
    try {
      if (scopeRef.current === 'cloud') {
        await deleteCloudProject(api, current.id);
      } else {
        const local = loadLocalProjects();
        if (!saveLocalProjects(local.filter((item) => item.id !== current.id))) {
          throw new Error('This browser could not update your projects.');
        }
      }
    } catch (error) {
      setNotice({ tone: 'error', text: projectErrorMessage(error) });
      return;
    }

    const remaining = projectsRef.current.filter((item) => item.id !== current.id);
    setProjects(remaining);
    projectRef.current = null;
    savedProjectRef.current = null;
    setProject(null);

    if (remaining.length) {
      await openProject(remaining[0].id, { force: true });
    } else {
      const draft = createProject({
        template: 'starter',
        language: initialLanguageRef.current || 'javascript',
      });
      try {
        await createFromDraft(draft);
      } catch (error) {
        setBootError(projectErrorMessage(error));
      }
    }
    setNotice({ tone: 'info', text: 'Project deleted.' });
  }, [api, createFromDraft, openProject]);

  const importLocalProjects = useCallback(async () => {
    if (scopeRef.current !== 'cloud' || !user?.id) return;
    const local = loadLocalProjects();
    const imported = readImportedIds(user.id);
    const pending = local.filter((item) => !imported.has(item.id));
    if (!pending.length) {
      setNotice({ tone: 'info', text: 'Every browser project is already in your account.' });
      return;
    }
    const room = projectLimit - projectsRef.current.length;
    if (room <= 0) {
      setNotice({
        tone: 'error',
        text: `Your account already has ${projectLimit} projects. Delete one before importing.`,
      });
      return;
    }
    const targets = pending.slice(0, room);
    const moved = [];
    for (const draft of targets) {
      try {
        await createCloudProject(api, draft);
        moved.push(draft.id);
      } catch (error) {
        setNotice({ tone: 'error', text: projectErrorMessage(error) });
        break;
      }
    }
    rememberImportedIds(user.id, moved);
    if (moved.length) {
      const refreshed = await listCloudProjects(api);
      setProjects(refreshed.projects);
      setCloudLimits(refreshed.limits || {});
      setLocalPending(pendingLocalCount(user.id));
      setNotice({
        tone: 'success',
        text: `Imported ${moved.length} project${moved.length === 1 ? '' : 's'} into your account.`,
      });
    }
  }, [api, projectLimit, user?.id]);

  /* ---------------------------------------------------------------------- */
  /* File tree actions                                                       */
  /* ---------------------------------------------------------------------- */

  const changeNodes = useCallback((nodes, activeId, open = false) => {
    setProject((prev) => {
      if (!prev) return prev;
      const fileIds = new Set(
        nodes.filter((node) => node.kind === 'file').map((node) => node.id),
      );
      const fallback = firstFile(nodes);
      const nextActive =
        activeId && fileIds.has(activeId)
          ? activeId
          : fileIds.has(prev.activeId)
          ? prev.activeId
          : fallback?.id;
      let openIds = prev.openIds.filter((id) => fileIds.has(id));
      if (nextActive) {
        if (open) {
          openIds = [...openIds.filter((id) => id !== nextActive), nextActive];
        } else if (!openIds.includes(nextActive)) {
          openIds = [...openIds, nextActive];
        }
      }
      if (openIds.length > 8) openIds = openIds.slice(openIds.length - 8);
      const next = {
        ...prev,
        nodes,
        activeId: nextActive,
        openIds,
        updatedAt: new Date().toISOString(),
      };
      projectRef.current = next;
      return next;
    });
  }, []);

  const commitNodes = useCallback(
    (nodes, activeId, open = false) => {
      const current = projectRef.current;
      if (!current) return false;
      const problem = projectProblems({ ...current, nodes });
      if (problem) {
        setNotice({ tone: 'error', text: problem });
        return false;
      }
      changeNodes(nodes, activeId, open);
      return true;
    },
    [changeNodes],
  );

  const openFile = useCallback((id) => {
    setProject((prev) => {
      if (!prev) return prev;
      if (!prev.nodes.some((node) => node.id === id && node.kind === 'file')) return prev;
      let openIds = prev.openIds.includes(id) ? prev.openIds : [...prev.openIds, id];
      if (openIds.length > 8) {
        const victim =
          openIds.find((item) => item !== id && item !== prev.activeId) || openIds[0];
        openIds = openIds.filter((item) => item !== victim);
      }
      const next = { ...prev, activeId: id, openIds };
      projectRef.current = next;
      return next;
    });
    setContextMenu(null);
    setSidebarOpen(false);
  }, []);

  const closeTab = useCallback((id) => {
    setProject((prev) => {
      if (!prev) return prev;
      const openIds = prev.openIds.filter((item) => item !== id);
      if (!openIds.length) return prev;
      const activeId =
        prev.activeId === id ? openIds[openIds.length - 1] : prev.activeId;
      const next = { ...prev, openIds, activeId };
      projectRef.current = next;
      return next;
    });
  }, []);

  const updateActive = useCallback((patch) => {
    setProject((prev) => {
      if (!prev) return prev;
      const next = {
        ...prev,
        nodes: prev.nodes.map((node) =>
          node.id === prev.activeId ? { ...node, ...patch } : node,
        ),
        updatedAt: new Date().toISOString(),
      };
      projectRef.current = next;
      return next;
    });
  }, []);

  const openNewFileDialog = useCallback(
    (parentId = null) => {
      const current = projectRef.current;
      const folderId =
        parentId !== null && parentId !== undefined
          ? parentId
          : current?.nodes.find((node) => node.id === current.activeId)?.parentId || null;
      const activeFile = current?.nodes.find((node) => node.id === current.activeId);
      setNewFileParent(folderId);
      setNewFileLanguage(activeFile?.language || initialLanguageRef.current || 'javascript');
      setNewFileName('');
      setNewFileOpen(true);
      setContextMenu(null);
      if (folderId) setExpanded((prev) => new Set(prev).add(folderId));
    },
    [],
  );

  const createFileFromDialog = useCallback(
    ({ language: languageId, name, parentId }) => {
      const current = projectRef.current;
      if (!current) return;
      const { nodes, file } = addFile(current.nodes, {
        language: languageId,
        name,
        parentId,
      });
      if (!commitNodes(nodes, file.id, true)) return;
      if (parentId) setExpanded((prev) => new Set(prev).add(parentId));
      setStatus(`Created ${file.name}`);
      setNewFileOpen(false);
      setNewFileName('');
    },
    [commitNodes],
  );

  const openNewFolderDialog = useCallback((parentId = null) => {
    const current = projectRef.current;
    const folderId =
      parentId !== null && parentId !== undefined
        ? parentId
        : current?.nodes.find((node) => node.id === current.activeId)?.parentId || null;
    setNewFolderParent(folderId);
    setNewFolderOpen(true);
    setContextMenu(null);
  }, []);

  const createFolder = useCallback(
    (name) => {
      const current = projectRef.current;
      if (!current) return false;
      const { nodes, folder } = addFolder(current.nodes, {
        name,
        parentId: newFolderParent,
      });
      if (!commitNodes(nodes)) return false;
      setExpanded((prev) => {
        const next = new Set(prev);
        next.add(folder.id);
        if (newFolderParent) next.add(newFolderParent);
        return next;
      });
      setNewFolderOpen(false);
      setStatus(`Created ${folder.name}`);
      return true;
    },
    [commitNodes, newFolderParent],
  );

  const renameFileNode = useCallback(
    (id, name) => {
      const current = projectRef.current;
      if (!current || !name.trim()) {
        setRenamingId(null);
        return;
      }
      changeNodes(renameNode(current.nodes, id, name));
      setRenamingId(null);
    },
    [changeNodes],
  );

  const duplicateFileNode = useCallback(
    (node) => {
      const current = projectRef.current;
      if (!current) return;
      const { nodes, newId } = duplicateNode(current.nodes, node.id);
      if (!commitNodes(nodes, node.kind === 'file' ? newId : undefined, true)) return;
      if (node.kind === 'folder') {
        setExpanded((prev) => {
          const next = new Set(prev);
          if (node.parentId) next.add(node.parentId);
          if (newId) next.add(newId);
          return next;
        });
      }
    },
    [commitNodes],
  );

  const requestDeleteNode = useCallback((node) => {
    const current = projectRef.current;
    if (!current) return;
    const files = current.nodes.filter((item) => item.kind === 'file');
    const deletingFiles =
      node.kind === 'file'
        ? 1
        : descendantsOf(current.nodes, node.id).filter((item) => item.kind === 'file').length;
    if (files.length - deletingFiles < 1) {
      setNotice({
        tone: 'error',
        text: 'A project needs at least one file. Create a replacement before deleting this one.',
      });
      return;
    }
    setConfirm({ kind: 'node', node });
  }, []);

  const changeActiveLanguage = useCallback(
    (languageId) => {
      const current = projectRef.current;
      if (!current) return;
      const file = current.nodes.find((node) => node.id === current.activeId);
      if (!file) return;
      const renamed = renameNode(
        current.nodes,
        file.id,
        renameExtension(file.name, languageId),
      );
      changeNodes(
        renamed.map((node) =>
          node.id === file.id ? { ...node, language: languageId } : node,
        ),
      );
      setStatus(`Language set to ${getLanguage(languageId).label}`);
    },
    [changeNodes],
  );

  const handleDropNode = useCallback(
    (draggedId, parentId) => {
      const current = projectRef.current;
      if (!current) return;
      const nodes = moveNode(current.nodes, draggedId, parentId);
      if (nodes === current.nodes) return;
      changeNodes(nodes);
      if (parentId) setExpanded((prev) => new Set(prev).add(parentId));
    },
    [changeNodes],
  );

  const handleRootDrop = useCallback(
    (draggedId) => {
      const current = projectRef.current;
      if (!current) return;
      changeNodes(moveNode(current.nodes, draggedId, null));
    },
    [changeNodes],
  );

  const toggleFolder = useCallback((id) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const openNodeMenu = useCallback((event, node) => {
    event.preventDefault?.();
    setContextMenu({ x: event.clientX || 0, y: event.clientY || 0, node });
  }, []);

  const toggleProjectMenu = useCallback(() => {
    setProjectMenuOpen((open) => !open);
  }, []);

  /* ---------------------------------------------------------------------- */
  /* Import, export and running                                              */
  /* ---------------------------------------------------------------------- */

  const importProject = useCallback(
    async (draft) => {
      const problem = projectProblems(draft);
      if (problem) throw new Error(problem);
      const next = normalizeProject({
        ...draft,
        name: relativeProjectName(draft.name, projectsRef.current),
      });
      await createFromDraft(next);
      setNotice({
        tone: 'success',
        text: `Imported ${next.nodes.filter((node) => node.kind === 'file').length} files.`,
      });
    },
    [createFromDraft],
  );

  const exportJson = useCallback(() => {
    const current = projectRef.current;
    if (!current) return;
    downloadProjectJson(current);
    setNotice({ tone: 'success', text: 'Project JSON downloaded.' });
  }, []);

  const exportZip = useCallback(async () => {
    const current = projectRef.current;
    if (!current) return;
    try {
      await downloadProjectZip(current);
      setNotice({ tone: 'success', text: 'Project ZIP downloaded.' });
    } catch (error) {
      setNotice({
        tone: 'error',
        text: 'The ZIP could not be created. Try the JSON export instead.',
      });
    }
  }, []);

  const downloadFileNode = useCallback((node) => {
    const current = projectRef.current;
    if (!current || node.kind !== 'file') return;
    downloadNode(current, node);
    setNotice({ tone: 'success', text: `Downloaded ${node.name}.` });
  }, []);

  const confirmDelete = useCallback(async () => {
    const target = confirm;
    setConfirm(null);
    if (!target) return;
    if (target.kind === 'project') {
      await deleteActiveProject();
      return;
    }
    const current = projectRef.current;
    if (!current) return;
    changeNodes(removeNode(current.nodes, target.node.id));
    setNotice({ tone: 'info', text: `Deleted ${target.node.name}.` });
  }, [changeNodes, confirm, deleteActiveProject]);

  const run = useCallback(async () => {
    const current = projectRef.current;
    const file = current?.nodes.find((node) => node.id === current.activeId);
    if (running || !file) return;
    setRunning(true);
    setOutput([]);
    setDiagnostics([]);
    setPreview(null);
    setTab('console');
    setStatus('Preparing…');
    try {
      const result = await runFile({ file, project: current, onProgress: setStatus });
      setOutput(result.lines || []);
      setDiagnostics(result.diagnostics || []);
      if (result.preview) {
        const { doc, offset } = result.rawDocument
          ? injectHook(result.preview)
          : { doc: result.preview, offset: 1 };
        previewToken.current = Math.random().toString(36).slice(2);
        setPreview(doc);
        setPreviewOffset(offset);
      }
      setStatus(
        result.diagnostics?.length
          ? `${result.diagnostics.length} problem${result.diagnostics.length === 1 ? '' : 's'}`
          : 'Finished',
      );
      if (result.diagnostics?.length) setTab('problems');
    } catch (error) {
      setOutput([{ kind: 'err', text: String(error?.message || error) }]);
      setStatus('Run failed');
    } finally {
      setRunning(false);
    }
  }, [running]);

  const onEditorKeyDown = (event) => {
    if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
      event.preventDefault();
      run();
      return;
    }
    if (event.key !== 'Tab') return;
    // Leave Ctrl/Cmd/Alt combos alone: Ctrl/Cmd+Tab switches browser tabs and
    // Alt+Tab switches apps. Tab indents; Shift+Tab outdents.
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    event.preventDefault();

    const target = event.target;
    const start = target.selectionStart;
    const end = target.selectionEnd;
    const value = active.code;
    const blockStart = value.lastIndexOf('\n', Math.max(0, start - 1)) + 1;
    const blockEndIndex = value.indexOf('\n', end);
    const blockEnd = blockEndIndex === -1 ? value.length : blockEndIndex;
    const block = value.slice(blockStart, blockEnd);
    const lines = block.split('\n');
    const nextLines = event.shiftKey
      ? lines.map((line) => line.replace(/^ {1,2}/, ''))
      : lines.map((line) => (line ? `  ${line}` : line));
    const nextValue =
      value.slice(0, blockStart) + nextLines.join('\n') + value.slice(blockEnd);

    // Map the old selection onto the re-indented block.
    const shiftAt = (position) => {
      let shift = 0;
      let acc = 0;
      for (let index = 0; index < lines.length; index += 1) {
        const oldLength = lines[index].length;
        const delta = nextLines[index].length - oldLength;
        if (position <= acc + oldLength) return shift + (position - acc) + delta;
        shift += delta;
        acc += oldLength + 1;
      }
      return shift;
    };
    const newStart = Math.max(blockStart, blockStart + shiftAt(start));
    const newEnd = Math.max(newStart, Math.min(nextValue.length, blockStart + shiftAt(end)));

    updateActive({ code: nextValue });
    requestAnimationFrame(() => {
      const editor = event.target;
      editor.setSelectionRange(newStart, Math.max(newStart, newEnd));
    });
  };

  const updateCursor = (event) => {
    const before = event.target.value.slice(0, event.target.selectionStart);
    const lines = before.split('\n');
    setCursor({ line: lines.length, column: lines[lines.length - 1].length + 1 });
  };

  const jumpTo = (item) => {
    const target = editorRef.current;
    if (!target || !active) return;
    const lines = active.code.split('\n');
    const line = Math.min(Math.max(1, item.line || 1), lines.length);
    const offset = lines.slice(0, line - 1).reduce((sum, row) => sum + row.length + 1, 0);
    target.focus();
    target.setSelectionRange(offset, offset + (lines[line - 1] || '').length);
    target.scrollTop = Math.max(0, (line - 4) * LINE_HEIGHT);
    setCursor({ line, column: 1 });
  };

  useEffect(() => {
    const onPreviewMessage = (event) => {
      const data = event.data;
      if (!data || data.source !== 'tweack-ide-preview') return;
      setDiagnostics((prev) => [
        ...prev,
        {
          message: String(data.message || 'Script error'),
          line: Math.max(1, Number(data.line || 1) - previewOffset),
          column: Math.max(1, Number(data.column || 1)),
          kind: 'error',
        },
      ]);
      setTab('problems');
    };
    window.addEventListener('message', onPreviewMessage);
    return () => window.removeEventListener('message', onPreviewMessage);
  }, [previewOffset]);

  const errorLines = useMemo(() => {
    const set = new Set();
    diagnostics.forEach((item) => {
      if (item.line) set.add(Number(item.line));
    });
    return set;
  }, [diagnostics]);

  const lineNumbers = useMemo(
    () =>
      Array.from(
        { length: Math.max((active?.code || '').split('\n').length, 1) },
        (_, index) => index + 1,
      ),
    [active?.code],
  );

  const highlightedLines = useMemo(
    () => highlightSegments(active?.code || '', active?.language || 'javascript'),
    [active?.code, active?.language],
  );

  const folders = useMemo(() => {
    if (!project) return [];
    return project.nodes
      .filter((node) => node.kind === 'folder')
      .map((node) => ({ id: node.id, path: nodePath(project.nodes, node.id) }))
      .sort((a, b) => a.path.localeCompare(b.path));
  }, [project]);

  const defaultNewFile = project
    ? nextFileInFolder(project.nodes, newFileParent, newFileLanguage)
    : 'page.js';
  const fileCount = project
    ? project.nodes.filter((node) => node.kind === 'file').length
    : 0;
  const folderPath = project && newFolderParent ? nodePath(project.nodes, newFolderParent) : '';
  const saveLabel =
    scope === 'guest'
      ? saveState === 'error'
        ? 'Not saved'
        : 'Saved in this browser'
      : saveState === 'saving'
      ? 'Saving…'
      : saveState === 'dirty'
      ? 'Unsaved changes'
      : saveState === 'error'
      ? 'Retry save'
      : 'Saved to account';

  const liveText = `${saveLabel}. ${status}.`;

  /* ---------------------------------------------------------------------- */
  /* Render                                                                  */
  /* ---------------------------------------------------------------------- */

  if (!project) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-3 bg-slate-950 px-5 text-center text-slate-300">
        <Terminal className="h-8 w-8 text-red-500" />
        {bootError ? (
          <>
            <p className="max-w-md text-sm font-semibold text-white">
              Your workspace could not be opened
            </p>
            <p className="max-w-md text-xs leading-6 text-slate-400">{bootError}</p>
            <div className="mt-2 flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => setBootNonce((value) => value + 1)}
                className="rounded-lg bg-red-600 px-3 py-2 text-xs font-bold text-white hover:bg-red-500"
              >
                Try again
              </button>
              <Link
                to="/"
                className="rounded-lg border border-slate-700 px-3 py-2 text-xs font-semibold text-slate-300 hover:bg-slate-800"
              >
                Exit IDE
              </Link>
            </div>
          </>
        ) : (
          <>
            <Loader2 className="h-5 w-5 animate-spin text-slate-500" />
            <p className="text-xs text-slate-400">
              {bootLoading ? 'Loading your projects…' : 'Preparing the editor…'}
            </p>
            <Link
              to="/"
              className="text-[11px] font-semibold text-slate-400 underline-offset-4 hover:text-white hover:underline"
            >
              Exit IDE
            </Link>
          </>
        )}
      </div>
    );
  }

  const explorer = (
    <>
      <div className="flex flex-none items-center justify-between border-b border-slate-800 px-3 py-2">
        <span className="text-[11px] font-bold uppercase tracking-widest text-slate-400">
          Explorer
        </span>
        <div className="flex items-center gap-0.5">
          <button
            type="button"
            onClick={() => openNewFileDialog()}
            className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
            aria-label="New file"
            title="New file"
          >
            <FilePlus2 className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => openNewFolderDialog()}
            className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
            aria-label="New folder"
            title="New folder"
          >
            <FolderPlus className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-white sm:hidden"
            aria-label="Close explorer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-auto py-1">
        <FileTree
          nodes={project.nodes}
          activeId={project.activeId}
          expanded={expanded}
          onToggle={toggleFolder}
          onOpen={openFile}
          onContextMenu={openNodeMenu}
          onRenameRequest={(node) => {
            setRenamingId(node.id);
            setContextMenu(null);
          }}
          onDropNode={handleDropNode}
          onRootDrop={handleRootDrop}
          renamingId={renamingId}
          onRename={renameFileNode}
          onCancelRename={() => setRenamingId(null)}
        />
      </div>

      <div className="flex-none border-t border-slate-800 px-3 py-2 text-[11px] leading-4 text-slate-400">
        <p className="flex items-center gap-1.5">
          {scope === 'cloud' ? (
            <Cloud className="h-3 w-3 text-emerald-400" />
          ) : (
            <HardDrive className="h-3 w-3 text-amber-400" />
          )}
          {scope === 'cloud' ? 'Synced to your account' : 'Saved in this browser'}
        </p>
        <p className="mt-1">
          {fileCount} files ·{' '}
          {scope === 'cloud'
            ? `max ${projectLimit} projects · ${formatBytes(cloudUsedBytes)} of ${formatBytes(cloudQuotaBytes)}`
            : `${projects.length}/${IDE_LIMITS.localProjects} projects`}
        </p>
      </div>
    </>
  );

  const openTabs = project.openIds
    .map((id) => project.nodes.find((node) => node.id === id))
    .filter(Boolean);

  return (
    <div
      ref={rootRef}
      className="flex h-full min-h-0 flex-col overflow-hidden bg-slate-950 text-slate-100"
    >
      <header className="flex flex-none items-center gap-1.5 border-b border-slate-800 bg-slate-950 px-2 py-1.5 sm:gap-2 sm:px-3">
        <Link
          to="/"
          className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-700 px-2 py-1.5 text-[11px] font-semibold text-slate-300 hover:border-slate-500 hover:text-white sm:px-2.5 sm:text-xs"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Exit<span className="hidden sm:inline"> IDE</span>
        </Link>

        <div className="relative flex min-w-0 items-center">
          <button
            type="button"
            onClick={toggleProjectMenu}
            aria-expanded={projectMenuOpen}
            aria-haspopup="dialog"
            aria-controls="ide-project-menu"
            className="flex min-w-0 items-center gap-1.5 rounded-lg border border-slate-700 px-2 py-1.5 text-xs font-semibold text-slate-200 hover:border-slate-500 hover:text-white"
          >
            <FolderGit2 className="h-3.5 w-3.5 shrink-0 text-red-400" />
            <span className="max-w-[7.5rem] truncate sm:max-w-[13rem]">{project.name}</span>
            <ChevronDown className="h-3 w-3 shrink-0 text-slate-500" />
          </button>

          {projectMenuOpen && (
            <ProjectMenu
              projects={projects}
              activeId={project.id}
              activeProject={project}
              guest={scope === 'guest'}
              user={user}
              saveState={saveState}
              localCount={localPending}
              projectLimit={projectLimit}
              usedBytes={cloudUsedBytes}
              quotaBytes={cloudQuotaBytes}
              onClose={() => setProjectMenuOpen(false)}
              onOpen={openProject}
              onCreate={() => setNewProjectOpen(true)}
              onImport={() => setImportOpen(true)}
              onRename={() => setRenameProjectOpen(true)}
              onDuplicate={duplicateActiveProject}
              onDelete={() => setConfirm({ kind: 'project' })}
              onExportJson={exportJson}
              onExportZip={exportZip}
              onSignIn={() =>
                navigate('/login', { state: { from: location.pathname || '/ide' } })
              }
              onImportLocal={importLocalProjects}
              onRetrySync={saveNow}
            />
          )}
        </div>

        <span className="hidden min-w-0 truncate text-[11px] text-slate-400 xl:inline">
          {heading}
        </span>

        <div className="ml-auto flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={() => saveNow()}
            title={scope === 'cloud' ? saveLabel : 'Saved automatically in this browser'}
            aria-keyshortcuts="Control+S"
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2 py-1.5 text-[11px] font-semibold ${
              saveState === 'error'
                ? 'border-amber-700 bg-amber-950/30 text-amber-300'
                : 'border-slate-800 text-slate-400 hover:border-slate-600 hover:text-slate-200'
            }`}
          >
            {saveState === 'saving' ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : saveState === 'error' ? (
              <CloudOff className="h-3.5 w-3.5" />
            ) : scope === 'cloud' ? (
              <Cloud className="h-3.5 w-3.5" />
            ) : (
              <HardDrive className="h-3.5 w-3.5" />
            )}
            <span className="hidden max-w-[9rem] truncate sm:inline">{saveLabel}</span>
          </button>

          <button
            type="button"
            onClick={() => setGuideOpenState(!guideOpen)}
            title="IDE guide"
            aria-label="IDE guide"
            aria-expanded={guideOpen}
            aria-controls="ide-guide-panel"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 px-2 py-1.5 text-slate-400 hover:border-slate-600 hover:text-white"
          >
            <HelpCircle className="h-3.5 w-3.5" />
            <span className="hidden max-w-[7rem] truncate sm:inline">Guide</span>
          </button>

          <button
            type="button"
            onClick={() => setQuickOpen(true)}
            title="Quick open (Ctrl/Cmd+P)"
            aria-label="Quick open a file"
            aria-keyshortcuts="Control+P"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 px-2 py-1.5 text-slate-400 hover:border-slate-600 hover:text-white"
          >
            <Search className="h-3.5 w-3.5" />
            <kbd className="hidden rounded border border-slate-700 px-1 text-[10px] text-slate-400 lg:block">
              Ctrl/Cmd P
            </kbd>
          </button>

          {fullscreenSupported && (
            <button
              type="button"
              onClick={toggleFullscreen}
              aria-pressed={fullscreen}
              aria-label={fullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
              title={fullscreen ? 'Exit fullscreen (Esc)' : 'Fullscreen'}
              className="rounded-lg border border-slate-800 p-1.5 text-slate-400 hover:border-slate-600 hover:text-white"
            >
              {fullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
            </button>
          )}

          <button
            type="button"
            onClick={toggleExplorer}
            className="rounded-lg border border-slate-800 p-1.5 text-slate-400 hover:border-slate-600 hover:text-white"
            aria-label="Toggle explorer"
            aria-expanded={isMobileViewport ? sidebarOpen : explorerOpen}
            aria-controls="ide-explorer"
            aria-keyshortcuts="Control+B"
            title="Toggle explorer (Ctrl/Cmd+B)"
          >
            <PanelLeft className="h-4 w-4" />
          </button>
        </div>
      </header>

      {syncError && saveState === 'error' && (
        <div className="flex flex-none items-center gap-2 border-b border-amber-900/50 bg-amber-950/30 px-3 py-1.5 text-[11px] text-amber-200">
          <CloudOff className="h-3.5 w-3.5 shrink-0" />
          <span className="min-w-0 flex-1 truncate">{syncError}</span>
          <button
            type="button"
            onClick={() => saveNow()}
            className="shrink-0 rounded border border-amber-700 px-2 py-0.5 font-semibold hover:bg-amber-900/40"
          >
            Retry
          </button>
        </div>
      )}

      <div className="flex min-h-0 flex-1">
        <aside
          id="ide-explorer"
          className={`${
            explorerOpen ? 'hidden sm:flex' : 'hidden'
          } w-56 shrink-0 flex-col border-r border-slate-800 bg-slate-900/60 lg:w-64`}
        >
          {explorer}
        </aside>

        {sidebarOpen && (
          <div
            className="fixed inset-0 z-[110] flex bg-slate-950/80 sm:hidden"
            onClick={() => setSidebarOpen(false)}
            role="dialog"
            aria-modal="true"
            aria-label="Project files"
          >
            <aside
              onClick={(event) => event.stopPropagation()}
              className="flex h-full w-[min(18rem,86vw)] flex-col border-r border-slate-700 bg-slate-900 shadow-2xl"
            >
              {explorer}
            </aside>
          </div>
        )}

        <div className="flex min-w-0 flex-1 flex-col">
          <div className="flex flex-none items-center gap-1 overflow-x-auto border-b border-slate-800 bg-slate-900/40 px-2 py-1.5 no-scrollbar">
            {openTabs.map((file) => (
              <div
                key={file.id}
                className={`group flex shrink-0 items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] sm:text-xs ${
                  file.id === project.activeId
                    ? 'border-red-500/60 bg-red-600/15 font-semibold text-white'
                    : 'border-slate-800 text-slate-400 hover:border-slate-700'
                }`}
              >
                <button
                  type="button"
                  onClick={() => openFile(file.id)}
                  aria-current={file.id === project.activeId ? 'true' : undefined}
                  className="flex max-w-[10rem] items-center gap-1.5"
                  title={nodePath(project.nodes, file.id)}
                >
                  <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-red-400/80" />
                  <span className="truncate">{file.name}</span>
                </button>
                <button
                  type="button"
                  onClick={() => closeTab(file.id)}
                  className="shrink-0 text-slate-500 hover:text-red-400"
                  aria-label={`Close ${file.name}`}
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            ))}
            <button
              type="button"
              onClick={() => openNewFileDialog()}
              className="shrink-0 rounded-lg border border-dashed border-slate-700 px-2 py-1 text-slate-400 hover:border-slate-500 hover:text-white"
              title="New file"
              aria-label="New file"
            >
              <FilePlus2 className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="flex flex-none flex-wrap items-center gap-2 border-b border-slate-800 bg-slate-900/30 px-3 py-2">
            <button
              type="button"
              onClick={run}
              disabled={running || !active}
              aria-keyshortcuts="Control+Enter"
              className="inline-flex items-center gap-2 rounded-lg bg-red-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-red-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400 disabled:cursor-not-allowed disabled:bg-red-950 disabled:text-red-200"
            >
              {running ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
              {running ? 'Running…' : 'Run'}
              <span className="ml-1 hidden text-[11px] font-medium sm:inline">
                Ctrl/Cmd+Enter
              </span>
            </button>
            <button
              type="button"
              onClick={() => {
                setOutput([]);
                setDiagnostics([]);
                setPreview(null);
                setStatus('Cleared');
              }}
              className="rounded-lg border border-slate-700 px-2.5 py-1.5 text-xs text-slate-300 hover:bg-slate-800"
            >
              Clear
            </button>
            <button
              type="button"
              onClick={() => setFullProjectOpen(true)}
              title="Running Laravel, Next.js or Express needs a full workspace"
              aria-label="Run a full project"
              aria-haspopup="dialog"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 px-2.5 py-1.5 text-xs text-slate-300 hover:bg-slate-800"
            >
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Full project</span>
            </button>
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 px-2.5 py-1.5 text-xs text-slate-300 hover:bg-slate-800 sm:hidden"
            >
              <PanelLeft className="h-3.5 w-3.5" /> Files
            </button>
            {loadingProject && (
              <span className="inline-flex items-center gap-1.5 text-[11px] text-slate-400">
                <Loader2 className="h-3 w-3 animate-spin" /> Opening…
              </span>
            )}
            <label className="ml-auto flex items-center gap-2 text-[11px] text-slate-400">
              Language
              <select
                value={active?.language || 'javascript'}
                onChange={(event) => changeActiveLanguage(event.target.value)}
                className="max-w-[9rem] rounded-lg border border-slate-700 bg-slate-900 px-2 py-1 text-xs text-slate-200 outline-none"
                aria-label="File language"
              >
                {LANGUAGES.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="relative flex min-h-[140px] flex-1 overflow-auto bg-[#0b1020] font-mono text-[13px] leading-6">
            <div className="sticky left-0 z-10 shrink-0 select-none border-r border-slate-800 bg-[#0b1020] px-3 py-3 text-right text-slate-400 sm:px-3">
              {lineNumbers.map((number) => (
                <div
                  key={number}
                  style={{ height: LINE_HEIGHT }}
                  className={
                    errorLines.has(number)
                      ? 'bg-red-950/70 text-red-400'
                      : number === cursor.line
                      ? 'bg-slate-800/60 text-slate-300'
                      : ''
                  }
                >
                  {number}
                </div>
              ))}
            </div>
            <div className="relative min-w-0 flex-1">
              <pre
                aria-hidden="true"
                ref={highlightedPreRef}
                className="pointer-events-none absolute top-0 left-0 right-0 m-0 overflow-hidden whitespace-pre bg-transparent px-3 py-3 font-mono text-[13px] leading-6 text-slate-100"
              >
                {highlightedLines.map((tokens, index) => (
                  <div key={index} style={{ height: LINE_HEIGHT, lineHeight: `${LINE_HEIGHT}px` }}>
                    {tokens.map((token, tokenIndex) => (
                      <span
                        key={`${tokenIndex}-${token.start}-${token.end}`}
                        style={{ color: tokenColor(token.type) }}
                      >
                        {token.text}
                      </span>
                    ))}
                  </div>
                ))}
              </pre>
              <textarea
                ref={editorRef}
                value={active?.code || ''}
                onChange={(event) => {
                  updateActive({ code: event.target.value });
                  updateCursor(event);
                }}
                onScroll={(event) => {
                  const editor = event.currentTarget;
                  const highlighted = highlightedPreRef.current;
                  if (highlighted) {
                    highlighted.scrollTop = editor.scrollTop;
                    highlighted.scrollLeft = editor.scrollLeft;
                  }
                }}
                onKeyDown={onEditorKeyDown}
                onClick={updateCursor}
                onKeyUp={updateCursor}
                spellCheck={false}
                wrap="off"
                aria-label="Code editor"
                aria-keyshortcuts="Control+Enter"
                className="absolute inset-0 resize-none overflow-auto bg-transparent px-3 py-3 font-mono text-[13px] leading-6 text-transparent caret-slate-100 outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-red-500"
              />
            </div>
          </div>

          {!resultsOpen ? (
            <button
              type="button"
              onClick={() => setResultsOpen(true)}
              aria-expanded={false}
              aria-controls="ide-output-region"
              className="flex-none border-t border-slate-800 bg-slate-950 px-3 py-2 text-left text-xs font-semibold text-slate-400"
            >
              Show output &amp; problems
              {diagnostics.length ? ` (${diagnostics.length})` : ''} ▴
            </button>
          ) : (
            <div
              id="ide-output-region"
              aria-label="Run output"
              className="flex h-[clamp(150px,30vh,36%)] min-h-[150px] flex-none flex-col overflow-y-auto border-t border-slate-800 bg-slate-950 sm:min-h-[180px] sm:flex-row sm:overflow-hidden"
            >
              <div className="flex min-w-0 flex-1 flex-col">
                <div
                  role="tablist"
                  aria-label="Run output"
                  className="flex flex-none items-center gap-2 overflow-x-auto border-b border-slate-800 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400 no-scrollbar sm:gap-3"
                >
                  <button
                    type="button"
                    role="tab"
                    id="ide-console-tab"
                    aria-selected={tab === 'console'}
                    aria-controls="ide-console-panel"
                    onClick={() => setTab('console')}
                    className={tab === 'console' ? 'text-red-400' : 'hover:text-slate-300'}
                  >
                    Console {output.length ? `(${output.length})` : ''}
                  </button>
                  <button
                    type="button"
                    role="tab"
                    id="ide-problems-tab"
                    aria-selected={tab === 'problems'}
                    aria-controls="ide-problems-panel"
                    onClick={() => setTab('problems')}
                    className={tab === 'problems' ? 'text-red-400' : 'hover:text-slate-300'}
                  >
                    Problems {diagnostics.length ? `(${diagnostics.length})` : ''}
                  </button>
                  <button
                    type="button"
                    onClick={() => setResultsOpen(false)}
                    aria-controls="ide-output-region"
                    aria-expanded
                    className="ml-auto shrink-0 text-[11px] normal-case tracking-normal text-slate-400 hover:text-white"
                    aria-label="Collapse output"
                  >
                    Hide ▾
                  </button>
                </div>
                <div
                  ref={outputRef}
                  id="ide-console-panel"
                  role="tabpanel"
                  aria-labelledby="ide-console-tab"
                  className="min-h-0 flex-1 overflow-auto p-3 font-mono text-xs leading-6"
                >
                  {tab === 'console' ? (
                    output.length ? (
                      output.map((line, index) => (
                        <pre
                          key={index}
                          className={`mb-1 whitespace-pre-wrap break-words ${
                            line.kind === 'err'
                              ? 'text-red-400'
                              : line.kind === 'system'
                              ? 'text-slate-500'
                              : 'text-emerald-300'
                          }`}
                        >
                          {line.text}
                        </pre>
                      ))
                    ) : (
                      <p className="text-slate-400">
                        Press Run (Ctrl/Cmd+Enter) to execute {active?.name}.
                      </p>
                    )
                  ) : diagnostics.length ? (
                    <div
                      id="ide-problems-panel"
                      role="tabpanel"
                      aria-labelledby="ide-problems-tab"
                      className="space-y-1.5"
                    >
                      {diagnostics.map((item, index) => (
                        <button
                          key={`${item.line}-${index}`}
                          type="button"
                          onClick={() => jumpTo(item)}
                          className="flex w-full items-start gap-2 rounded-lg border border-red-900/50 bg-red-950/20 px-2.5 py-2 text-left hover:border-red-500/60"
                        >
                          <CircleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-red-400" />
                          <span className="min-w-0">
                            <span className="block text-[11px] font-bold text-red-300">
                              {item.file || active?.name}:{item.line}:{item.column}
                            </span>
                            <span className="block whitespace-pre-wrap break-words text-slate-300">
                              {item.message}
                            </span>
                          </span>
                        </button>
                      ))}
                    </div>
                  ) : (
                    <p className="flex items-center gap-2 text-emerald-400/80">
                      <CheckCircle2 className="h-4 w-4" /> No problems reported.
                    </p>
                  )}
                </div>
              </div>

              {preview && (
                <div className="flex w-full min-w-0 shrink-0 flex-col border-t border-slate-800 sm:w-1/2 sm:border-l sm:border-t-0">
                  <div className="flex-none border-b border-slate-800 px-3 py-1.5 text-[10px] font-bold uppercase tracking-widest text-slate-500">
                    Preview
                  </div>
                  {language.id === 'html' ? (
                    <div className="min-h-0 flex-1 overflow-auto">
                      <iframe
                        key={previewToken.current}
                        title="HTML preview"
                        srcDoc={preview}
                        sandbox="allow-scripts allow-modals"
                        className="h-full min-h-[220px] w-full bg-white"
                      />
                    </div>
                  ) : (
                    <div
                      className="prose prose-slate prose-invert min-h-0 flex-1 overflow-auto text-xs"
                      dangerouslySetInnerHTML={{ __html: preview }}
                    />
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="flex flex-none items-center gap-3 border-t border-slate-800 bg-slate-950 px-3 py-1 text-[11px] text-slate-400">
        <span
          className={`min-w-0 truncate ${
            running ? 'text-amber-400' : diagnostics.length ? 'text-red-400' : 'text-emerald-400'
          }`}
        >
          ● {status}
        </span>
        <span className="hidden sm:inline">{language.label}</span>
        <span className="hidden max-w-[22rem] truncate sm:inline">
          {active ? nodePath(project.nodes, active.id) : ''} · Ln {cursor.line}, Col{' '}
          {cursor.column}
        </span>
        <span className="hidden lg:inline">
          {language.mode === 'remote' ? 'Free remote runner' : 'Runs in your browser'}
        </span>
        <span className="ml-auto hidden shrink-0 items-center gap-1.5 sm:flex">
          {scope === 'cloud' ? 'Cloud autosave' : 'Browser autosave'} · Reload blocked
        </span>
        <span className="shrink-0 text-slate-400 sm:hidden">Exit IDE to reload</span>
      </div>

      <div aria-live="polite" role="status" className="sr-only">
        {liveText}
      </div>

      <NodeMenu
        menu={contextMenu}
        onClose={() => setContextMenu(null)}
        onNewFile={(node) =>
          openNewFileDialog(node.kind === 'folder' ? node.id : node.parentId)
        }
        onNewFolder={(node) =>
          openNewFolderDialog(node.kind === 'folder' ? node.id : node.parentId)
        }
        onRename={(node) => {
          setRenamingId(node.id);
          setContextMenu(null);
          if (node.parentId) setExpanded((prev) => new Set(prev).add(node.parentId));
        }}
        onDuplicate={duplicateFileNode}
        onDownload={downloadFileNode}
        onDelete={requestDeleteNode}
      />

      <QuickOpen
        open={quickOpen}
        nodes={project.nodes}
        onSelect={openFile}
        onClose={() => setQuickOpen(false)}
      />

      {fullProjectOpen && (
        <FullProjectDialog
          onClose={() => setFullProjectOpen(false)}
          onDownloadZip={exportZip}
          projectName={project.name}
        />
      )}

      <NewProjectDialog
        key={newProjectOpen ? 'new-project-open' : 'new-project-closed'}
        open={newProjectOpen}
        onClose={() => setNewProjectOpen(false)}
        onCreate={createNewProject}
        initialLanguage={initialLanguageRef.current || 'javascript'}
        projectCount={projects.length}
        limit={projectLimit}
      />

      <RenameProjectDialog
        open={renameProjectOpen}
        currentName={project.name}
        onClose={() => setRenameProjectOpen(false)}
        onRename={renameActiveProject}
      />

      <ImportDialog
        open={importOpen}
        onClose={() => setImportOpen(false)}
        onImport={importProject}
        api={api}
        canClone={Boolean(user) && scope === 'cloud'}
      />

      <NewFileDialog
        open={newFileOpen}
        onClose={() => setNewFileOpen(false)}
        onCreate={createFileFromDialog}
        language={newFileLanguage}
        onLanguage={setNewFileLanguage}
        name={newFileName}
        onName={setNewFileName}
        folders={folders}
        parentId={newFileParent}
        onParent={setNewFileParent}
        defaultName={defaultNewFile}
      />

      <NewFolderDialog
        open={newFolderOpen}
        location={folderPath}
        onClose={() => setNewFolderOpen(false)}
        onCreate={createFolder}
      />

      <ConfirmDialog
        open={Boolean(confirm)}
        title={
          confirm?.kind === 'project'
            ? 'Delete this project?'
            : `Delete ${confirm?.node?.name || 'this item'}?`
        }
        description={
          confirm?.kind === 'project'
            ? 'This deletes the project and every file in it. Export a copy first if you might need it.'
            : 'The item and anything inside it will be removed from this project.'
        }
        confirmLabel="Delete"
        onClose={() => setConfirm(null)}
        onConfirm={confirmDelete}
      />

      {notice && (
        <div className="pointer-events-none fixed inset-x-0 bottom-9 z-[140] flex justify-center px-3">
          <div
            role={notice.tone === 'error' ? 'alert' : 'status'}
            className={`pointer-events-auto flex w-full max-w-md items-start gap-2 rounded-xl border px-3 py-2 text-[11px] shadow-2xl ${
              notice.tone === 'error'
                ? 'border-red-800 bg-red-950/95 text-red-200'
                : notice.tone === 'success'
                ? 'border-emerald-800 bg-emerald-950/95 text-emerald-200'
                : 'border-slate-700 bg-slate-900/95 text-slate-200'
            }`}
          >
            <span className="min-w-0 flex-1 leading-5">{notice.text}</span>
            <button
              type="button"
              onClick={() => setNotice(null)}
              className="shrink-0 rounded p-0.5 opacity-70 hover:opacity-100"
              aria-label="Dismiss message"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default IdeWorkspace;
