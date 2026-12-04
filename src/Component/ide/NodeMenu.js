import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  Copy,
  Download,
  FilePlus2,
  FolderPlus,
  Pencil,
  Trash2,
} from 'lucide-react';

const MENU_WIDTH = 208;

const NodeMenu = ({
  menu,
  onClose,
  onNewFile,
  onNewFolder,
  onRename,
  onDuplicate,
  onDownload,
  onDelete,
}) => {
  const ref = useRef(null);
  const [position, setPosition] = useState({ left: menu?.x || 0, top: menu?.y || 0 });

  useLayoutEffect(() => {
    if (!menu) return;
    const height = ref.current?.offsetHeight || 220;
    const left = Math.min(
      Math.max(8, menu.x),
      Math.max(8, window.innerWidth - MENU_WIDTH - 8),
    );
    const top = Math.min(
      Math.max(8, menu.y),
      Math.max(8, window.innerHeight - height - 8),
    );
    setPosition({ left, top });
  }, [menu]);

  useEffect(() => {
    if (!menu) return undefined;
    const close = () => onClose();
    const onKey = (event) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('pointerdown', close);
    window.addEventListener('keydown', onKey);
    window.addEventListener('resize', close);
    window.addEventListener('scroll', close, true);
    return () => {
      window.removeEventListener('pointerdown', close);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', close);
      window.removeEventListener('scroll', close, true);
    };
  }, [menu, onClose]);

  if (!menu) return null;
  const node = menu.node;
  const folder = node.kind === 'folder';

  const item = (label, Icon, action, options = {}) => (
    <button
      type="button"
      onClick={(event) => {
        event.stopPropagation();
        onClose();
        action(node);
      }}
      className={`flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-[11px] font-medium transition ${
        options.danger
          ? 'text-red-300 hover:bg-red-950/50'
          : 'text-slate-300 hover:bg-slate-800 hover:text-white'
      }`}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" />
      {label}
      {options.hint && (
        <span className="ml-auto font-mono text-[9px] text-slate-600">{options.hint}</span>
      )}
    </button>
  );

  return (
    <div
      ref={ref}
      role="menu"
      aria-label={`Actions for ${node.name}`}
      onPointerDown={(event) => event.stopPropagation()}
      onContextMenu={(event) => event.preventDefault()}
      style={{ left: position.left, top: position.top, width: MENU_WIDTH }}
      className="fixed z-[125] rounded-xl border border-slate-700 bg-slate-900 p-1 shadow-2xl"
    >
      <p className="truncate px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
        {node.name}
      </p>
      {item('New file here', FilePlus2, onNewFile)}
      {item('New folder here', FolderPlus, onNewFolder)}
      <div className="my-1 h-px bg-slate-800" />
      {item('Rename', Pencil, onRename, { hint: 'F2' })}
      {item('Duplicate', Copy, onDuplicate)}
      {!folder && item('Download', Download, onDownload)}
      <div className="my-1 h-px bg-slate-800" />
      {item('Delete', Trash2, onDelete, { danger: true })}
    </div>
  );
};

export default NodeMenu;
