import React, { useMemo, useRef } from 'react';
import {
  ChevronDown,
  ChevronRight,
  FileCode2,
  FileText,
  Folder,
  FolderOpen,
  MoreHorizontal,
} from 'lucide-react';
import { childrenOf } from '../../lib/ideProjects';

const codeLanguages = new Set([
  'javascript',
  'typescript',
  'python',
  'php',
  'go',
  'bash',
  'c',
  'cpp',
  'java',
  'csharp',
  'ruby',
  'rust',
  'html',
  'css',
  'sql',
  'json',
  'yaml',
]);

const FileIcon = ({ node, open }) =>
  node.kind === 'folder' ? (
    open ? (
      <FolderOpen className="h-3.5 w-3.5 shrink-0 text-amber-400" />
    ) : (
      <Folder className="h-3.5 w-3.5 shrink-0 text-amber-400" />
    )
  ) : codeLanguages.has(node.language) ? (
    <FileCode2 className="h-3.5 w-3.5 shrink-0 text-sky-400" />
  ) : (
    <FileText className="h-3.5 w-3.5 shrink-0 text-slate-400" />
  );

const FileTree = ({
  nodes,
  activeId,
  expanded,
  onToggle,
  onOpen,
  onContextMenu,
  onDropNode,
  renamingId,
  onRename,
  onRenameRequest,
  onCancelRename,
  onRootDrop,
}) => {
  const rowRefs = useRef({});

  // Depth-first order of the rows that are actually rendered, used for
  // Home/End/Arrow navigation when a row has focus.
  const orderedIds = useMemo(() => {
    const ids = [];
    const walk = (parentId) => {
      childrenOf(nodes, parentId).forEach((node) => {
        ids.push(node.id);
        if (node.kind === 'folder' && expanded.has(node.id)) walk(node.id);
      });
    };
    walk(null);
    return ids;
  }, [nodes, expanded]);

  const focusRow = (id) => {
    const element = rowRefs.current[id];
    if (element && typeof element.focus === 'function') element.focus();
  };

  const onTreeKeyDown = (event) => {
    if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return;
    if (!orderedIds.length) return;
    const currentIndex = orderedIds.findIndex(
      (id) => rowRefs.current[id] === document.activeElement,
    );
    if (currentIndex === -1) return;
    event.preventDefault();
    if (event.key === 'Home') {
      focusRow(orderedIds[0]);
    } else if (event.key === 'End') {
      focusRow(orderedIds[orderedIds.length - 1]);
    } else if (event.key === 'ArrowDown') {
      focusRow(orderedIds[Math.min(orderedIds.length - 1, currentIndex + 1)]);
    } else {
      focusRow(orderedIds[Math.max(0, currentIndex - 1)]);
    }
  };

  const dropZoneProps = (targetId) => ({
    onDragOver: (event) => {
      event.preventDefault();
      event.dataTransfer.dropEffect = 'move';
    },
    onDrop: (event) => {
      event.preventDefault();
      event.stopPropagation();
      const dragged = event.dataTransfer.getData('text/tweack-node');
      if (!dragged) return;
      if (targetId === null) {
        onRootDrop(dragged);
      } else if (dragged !== targetId) {
        onDropNode(dragged, targetId);
      }
    },
  });

  const renderRows = (parentId = null, depth = 0) =>
    childrenOf(nodes, parentId).map((node) => {
      const isFolder = node.kind === 'folder';
      const open = isFolder && expanded.has(node.id);
      const active = node.id === activeId;
      const listId = `ide-tree-list-${node.id}`;
      const renaming = renamingId === node.id;

      return (
        <li key={node.id}>
          <div
            draggable={!renamingId}
            onDragStart={(event) => {
              event.dataTransfer.setData('text/tweack-node', node.id);
              event.dataTransfer.effectAllowed = 'move';
            }}
            onDragOver={(event) => {
              if (!isFolder) return;
              event.preventDefault();
              event.dataTransfer.dropEffect = 'move';
            }}
            onDrop={(event) => {
              if (!isFolder) return;
              event.preventDefault();
              event.stopPropagation();
              const dragged = event.dataTransfer.getData('text/tweack-node');
              if (dragged && dragged !== node.id) onDropNode(dragged, node.id);
            }}
            onContextMenu={(event) => {
              event.preventDefault();
              onContextMenu(event, node);
            }}
            className={`group flex items-center gap-1 rounded-md pr-1 text-xs ${
              active
                ? 'bg-slate-800 text-white'
                : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-100'
            }`}
            style={{ paddingLeft: 6 + depth * 12 }}
          >
            {renaming ? (
              <div className="flex min-w-0 flex-1 items-center gap-1.5 py-1.5">
                <span className="w-3 shrink-0" aria-hidden="true" />
                <input
                  autoFocus
                  defaultValue={node.name}
                  onFocus={(event) => event.target.select()}
                  onClick={(event) => event.stopPropagation()}
                  onBlur={(event) => {
                    const name = event.target.value.trim();
                    if (name) onRename(node.id, name);
                    else onCancelRename();
                  }}
                  onKeyDown={(event) => {
                    event.stopPropagation();
                    if (event.key === 'Enter') event.target.blur();
                    if (event.key === 'Escape') onCancelRename();
                  }}
                  className="min-w-0 flex-1 rounded border border-slate-600 bg-slate-950 px-1 text-xs text-white outline-none focus-visible:border-red-500"
                  aria-label={isFolder ? 'Folder name' : 'File name'}
                />
              </div>
            ) : (
              <button
                type="button"
                ref={(element) => {
                  if (element) rowRefs.current[node.id] = element;
                  else delete rowRefs.current[node.id];
                }}
                onClick={() => (isFolder ? onToggle(node.id) : onOpen(node.id))}
                onDoubleClick={() => onRenameRequest(node)}
                onKeyDown={(event) => {
                  if (!isFolder) return;
                  if (event.key === 'ArrowRight' && !open) {
                    event.preventDefault();
                    onToggle(node.id);
                  } else if (event.key === 'ArrowLeft' && open) {
                    event.preventDefault();
                    onToggle(node.id);
                  }
                }}
                className={`flex min-w-0 flex-1 items-center gap-1.5 py-1.5 text-left outline-none focus-visible:ring-1 focus-visible:ring-red-500 ${
                  active ? 'font-semibold' : ''
                }`}
                title={isFolder ? (open ? 'Collapse folder' : 'Expand folder') : node.name}
                aria-expanded={isFolder ? open : undefined}
                aria-controls={isFolder && open ? listId : undefined}
                aria-current={!isFolder && active ? 'true' : undefined}
              >
                {isFolder ? (
                  open ? (
                    <ChevronDown className="h-3 w-3 shrink-0 text-slate-400" />
                  ) : (
                    <ChevronRight className="h-3 w-3 shrink-0 text-slate-400" />
                  )
                ) : (
                  <span className="w-3 shrink-0" aria-hidden="true" />
                )}
                <FileIcon node={node} open={open} />
                <span className={`truncate ${isFolder ? 'font-medium' : ''}`}>
                  {node.name}
                </span>
              </button>
            )}
            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                const rect = event.currentTarget.getBoundingClientRect();
                onContextMenu(
                  { clientX: rect.right, clientY: rect.bottom, preventDefault() {} },
                  node,
                  true,
                );
              }}
              className="shrink-0 rounded p-0.5 text-slate-400 transition hover:bg-slate-700 hover:text-white focus-visible:ring-1 focus-visible:ring-red-500"
              aria-label={`Actions for ${node.name}`}
              aria-haspopup="menu"
            >
              <MoreHorizontal className="h-3.5 w-3.5" />
            </button>
          </div>
          {isFolder && open && (
            <ul id={listId} className="min-w-0" {...dropZoneProps(node.id)}>
              {childrenOf(nodes, node.id).length ? (
                renderRows(node.id, depth + 1)
              ) : (
                <li>
                  <p
                    className="py-1 pr-2 text-[11px] italic text-slate-400"
                    style={{ paddingLeft: 24 + depth * 12 }}
                  >
                    Empty folder
                  </p>
                </li>
              )}
            </ul>
          )}
        </li>
      );
    });

  return (
    <div
      role="group"
      aria-label="Project files"
      className="min-h-full"
      onKeyDown={onTreeKeyDown}
      onDragOver={(event) => event.preventDefault()}
    >
      <ul className="min-w-0" {...dropZoneProps(null)}>
        {renderRows()}
      </ul>
      {!nodes.length && (
        <p className="px-3 py-4 text-xs text-slate-400">
          No files yet. Create a file to get started.
        </p>
      )}
    </div>
  );
};

export default FileTree;
