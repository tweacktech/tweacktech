import React from 'react';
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

const FileIcon = ({ node }) =>
  node.kind === 'folder' ? (
    <Folder className="h-3.5 w-3.5 shrink-0 text-amber-400" />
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
  const renderRows = (parentId = null, depth = 0) =>
    childrenOf(nodes, parentId).map((node) => {
      const isFolder = node.kind === 'folder';
      const open = isFolder && expanded.has(node.id);
      const active = node.id === activeId;
      return (
        <div key={node.id}>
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
            {isFolder ? (
              <div
                role="button"
                tabIndex={0}
                onClick={() => onToggle(node.id)}
                onDoubleClick={() => onRenameRequest(node)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault();
                    onToggle(node.id);
                  }
                }}
                className="flex min-w-0 flex-1 cursor-pointer items-center gap-1.5 py-1.5 text-left outline-none focus-visible:ring-1 focus-visible:ring-red-500"
                aria-expanded={open}
                title={open ? 'Collapse folder' : 'Expand folder'}
              >
                {open ? (
                  <ChevronDown className="h-3 w-3 shrink-0 text-slate-500" />
                ) : (
                  <ChevronRight className="h-3 w-3 shrink-0 text-slate-500" />
                )}
                {open ? (
                  <FolderOpen className="h-3.5 w-3.5 shrink-0 text-amber-400" />
                ) : (
                  <Folder className="h-3.5 w-3.5 shrink-0 text-amber-400" />
                )}
                {renamingId === node.id ? (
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
                    className="min-w-0 flex-1 rounded border border-slate-600 bg-slate-950 px-1 text-xs text-white outline-none"
                    aria-label="Folder name"
                  />
                ) : (
                  <span className="truncate font-medium">{node.name}</span>
                )}
              </div>
            ) : (
              <button
                type="button"
                onClick={() => onOpen(node.id)}
                onDoubleClick={() => onRenameRequest(node)}
                className="flex min-w-0 flex-1 items-center gap-1.5 py-1.5 text-left"
                title={node.name}
              >
                <span className="w-3 shrink-0" />
                <FileIcon node={node} />
                {renamingId === node.id ? (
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
                    className="min-w-0 flex-1 rounded border border-slate-600 bg-slate-950 px-1 text-xs text-white outline-none"
                    aria-label="File name"
                  />
                ) : (
                  <span className="truncate">{node.name}</span>
                )}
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
              className="shrink-0 rounded p-0.5 text-slate-500 opacity-0 transition hover:bg-slate-700 hover:text-white group-hover:opacity-100 focus:opacity-100"
              aria-label={`Actions for ${node.name}`}
            >
              <MoreHorizontal className="h-3.5 w-3.5" />
            </button>
          </div>
          {isFolder && open && (
            <div>
              {childrenOf(nodes, node.id).length ? (
                renderRows(node.id, depth + 1)
              ) : (
                <p
                  className="py-1 pr-2 text-[11px] italic text-slate-600"
                  style={{ paddingLeft: 24 + depth * 12 }}
                >
                  Empty folder
                </p>
              )}
            </div>
          )}
        </div>
      );
    });

  return (
    <div
      role="tree"
      aria-label="Project files"
      className="min-h-full"
      onDragOver={(event) => event.preventDefault()}
      onDrop={(event) => {
        if (event.target !== event.currentTarget) return;
        const dragged = event.dataTransfer.getData('text/tweack-node');
        if (dragged) onRootDrop(dragged);
      }}
    >
      {renderRows()}
      {!nodes.length && (
        <p className="px-3 py-4 text-xs text-slate-500">
          No files yet. Create a file to get started.
        </p>
      )}
    </div>
  );
};

export default FileTree;
