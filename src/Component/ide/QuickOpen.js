import React, { useEffect, useMemo, useRef, useState } from 'react';
import { CornerDownLeft, FileCode2, Search } from 'lucide-react';
import { nodePath } from '../../lib/ideProjects';

const score = (path, query) => {
  const target = path.toLowerCase();
  const needle = query.toLowerCase();
  if (!needle) return 1;
  const direct = target.indexOf(needle);
  if (direct >= 0) return 1000 - direct;
  let index = 0;
  let points = 0;
  for (const char of target) {
    if (char === needle[index]) {
      index += 1;
      points += 1;
      if (index === needle.length) return points;
    }
  }
  return -1;
};

const QuickOpen = ({ open, nodes, onSelect, onClose }) => {
  const [query, setQuery] = useState('');
  const [cursor, setCursor] = useState(0);
  const inputRef = useRef(null);

  const files = useMemo(
    () =>
      (nodes || [])
        .filter((node) => node.kind === 'file')
        .map((node) => ({ ...node, path: nodePath(nodes, node.id) }))
        .sort((a, b) => a.path.localeCompare(b.path)),
    [nodes],
  );

  const results = useMemo(() => {
    return files
      .map((file) => ({ file, points: score(file.path, query.trim()) }))
      .filter((item) => item.points >= 0)
      .sort((a, b) => b.points - a.points || a.file.path.localeCompare(b.file.path))
      .slice(0, 12)
      .map((item) => item.file);
  }, [files, query]);

  useEffect(() => {
    if (!open) return;
    setQuery('');
    setCursor(0);
    const timer = setTimeout(() => inputRef.current?.focus(), 30);
    return () => clearTimeout(timer);
  }, [open]);

  useEffect(() => {
    if (cursor >= results.length) setCursor(0);
  }, [results.length, cursor]);

  if (!open) return null;

  const choose = (file) => {
    if (!file) return;
    onSelect(file.id);
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Quick open a file"
      onClick={onClose}
      className="fixed inset-0 z-[130] flex items-start justify-center bg-slate-950/70 p-3 pt-[12vh] backdrop-blur-sm"
    >
      <div
        onClick={(event) => event.stopPropagation()}
        className="w-full max-w-xl overflow-hidden rounded-2xl border border-slate-700 bg-slate-900 shadow-2xl"
      >
        <div className="flex items-center gap-2 border-b border-slate-800 px-3 py-2.5">
          <Search className="h-4 w-4 shrink-0 text-slate-500" />
          <input
            ref={inputRef}
            id="ide-quickopen-input"
            role="combobox"
            aria-expanded
            aria-autocomplete="list"
            aria-controls="ide-quickopen-list"
            aria-activedescendant={
              results[cursor] ? `ide-quickopen-option-${results[cursor].id}` : undefined
            }
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setCursor(0);
            }}
            onKeyDown={(event) => {
              if (event.key === 'Escape') onClose();
              if (event.key === 'ArrowDown') {
                event.preventDefault();
                setCursor((value) => Math.min(value + 1, results.length - 1));
              }
              if (event.key === 'ArrowUp') {
                event.preventDefault();
                setCursor((value) => Math.max(value - 1, 0));
              }
              if (event.key === 'Enter') {
                event.preventDefault();
                choose(results[cursor]);
              }
            }}
            placeholder="Search files by name or path…"
            className="min-w-0 flex-1 bg-transparent text-sm text-white outline-none placeholder:text-slate-500"
            aria-label="Search files"
          />
          <kbd className="hidden rounded border border-slate-700 px-1.5 py-0.5 text-[11px] text-slate-400 sm:block">
            Esc
          </kbd>
        </div>
        <div
          id="ide-quickopen-list"
          role="listbox"
          aria-label="Matching files"
          className="max-h-[50vh] overflow-auto p-1.5"
        >
          {results.length ? (
            results.map((file, index) => (
              <button
                key={file.id}
                id={`ide-quickopen-option-${file.id}`}
                role="option"
                aria-selected={index === cursor}
                type="button"
                onMouseEnter={() => setCursor(index)}
                onClick={() => choose(file)}
                className={`flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left ${
                  index === cursor ? 'bg-red-600/15 text-white' : 'text-slate-300 hover:bg-slate-800'
                }`}
              >
                <FileCode2 className="h-3.5 w-3.5 shrink-0 text-sky-400" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-xs font-semibold">{file.name}</span>
                  <span className="block truncate text-[11px] text-slate-400">{file.path}</span>
                </span>
                {index === cursor && <CornerDownLeft className="h-3 w-3 shrink-0 text-slate-400" />}
              </button>
            ))
          ) : (
            <p className="px-3 py-6 text-center text-xs text-slate-400">
              No file matches “{query}”.
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

export default QuickOpen;
