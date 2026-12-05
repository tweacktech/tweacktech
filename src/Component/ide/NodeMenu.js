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
  const restoreRef = useRef(null);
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
    restoreRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const close = () => onClose();
    const onKey = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
        return;
      }
      if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return;
      const panel = ref.current;
      if (!panel) return;
      const items = Array.from(panel.querySelectorAll('[role="menuitem"]'));
      if (!items.length) return;
      event.preventDefault();
      const index = items.indexOf(document.activeElement);
      let next = 0;
      if (event.key === 'End') next = items.length - 1;
      else if (event.key === 'ArrowDown') next = index === -1 ? 0 : (index + 1) % items.length;
      else if (event.key === 'ArrowUp') {
        next = index === -1 ? items.length - 1 : (index - 1 + items.length) % items.length;
      }
      items[next].focus();
    };
    const panel = ref.current;
    if (panel) panel.focus();
    window.addEventListener('pointerdown', close);
    window.addEventListener('keydown', onKey);
    window.addEventListener('resize', close);
    window.addEventListener('scroll', close, true);
    return () => {
      window.removeEventListener('pointerdown', close);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', close);
      window.removeEventListener('scroll', close, true);
      const element = restoreRef.current;
      if (element && document.contains(element) && typeof element.focus === 'function') {
        element.focus();
      }
    };
  }, [menu, onClose]);

  if (!menu) return null;
  const node = menu.node;
  const folder = node.kind === 'folder';

  const item = (label, Icon, action, options = {}) => (
    <button
      type="button"
      role="menuitem"
      onClick={(event) => {
        event.stopPropagation();
        onClose();
        action(node);
      }}
      className={`flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs font-medium outline-none transition focus-visible:bg-slate-800 focus-visible:text-white ${
        options.danger
          ? 'text-red-300 hover:bg-red-950/50 focus-visible:bg-red-950/60'
          : 'text-slate-200 hover:bg-slate-800 hover:text-white'
      }`}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" />
      {label}
      {options.hint && (
        <span className="ml-auto font-mono text-[10px] text-slate-400">{options.hint}</span>
      )}
    </button>
  );

  return (
    <div
      ref={ref}
      role="menu"
      aria-label={`Actions for ${node.name}`}
      tabIndex={-1}
      onPointerDown={(event) => event.stopPropagation()}
      onContextMenu={(event) => event.preventDefault()}
      style={{ left: position.left, top: position.top, width: MENU_WIDTH }}
      className="fixed z-[125] rounded-xl border border-slate-700 bg-slate-900 p-1 shadow-2xl outline-none"
    >
      <p className="truncate px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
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
