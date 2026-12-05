import { BadRequestException } from '@nestjs/common';
import {
  IDE_LIMITS,
  projectLimitFor,
  validateNodes,
  validateProjectName,
} from './ide.validation';

const file = (overrides: Record<string, unknown> = {}) => ({
  id: 'file-1',
  kind: 'file',
  name: 'index.js',
  parentId: null,
  language: 'javascript',
  code: 'console.log("hello");',
  ...overrides,
});

const folder = (overrides: Record<string, unknown> = {}) => ({
  id: 'folder-1',
  kind: 'folder',
  name: 'src',
  parentId: null,
  ...overrides,
});

describe('IDE project validation', () => {
  it('normalises a nested project and counts files', () => {
    const result = validateNodes([
      folder(),
      file({ id: 'file-2', parentId: 'folder-1', name: 'app.js' }),
      file({ id: 'file-3', name: 'README.md', language: 'markdown', code: '# Hi' }),
    ]);
    expect(result.fileCount).toBe(2);
    expect(result.nodes).toHaveLength(3);
    expect(result.nodes.find((node) => node.id === 'file-2')?.parentId).toBe('folder-1');
    expect(result.byteSize).toBeGreaterThan(0);
  });

  it('rejects duplicate names in the same folder but allows them elsewhere', () => {
    expect(() =>
      validateNodes([file(), file({ id: 'file-2', name: 'Index.js' })]),
    ).toThrow(BadRequestException);
    expect(() =>
      validateNodes([
        folder(),
        folder({ id: 'folder-2', name: 'lib' }),
        file(),
        file({ id: 'file-2', parentId: 'folder-2' }),
      ]),
    ).not.toThrow();
  });

  it('rejects missing parents, folder cycles and file parents', () => {
    expect(() => validateNodes([file({ parentId: 'missing' })])).toThrow(
      /missing folder/,
    );
    expect(() =>
      validateNodes([
        folder({ parentId: 'folder-2' }),
        folder({ id: 'folder-2', parentId: 'folder-1' }),
        file({ parentId: 'folder-1' }),
      ]),
    ).toThrow(/contain themselves/);
    expect(() =>
      validateNodes([
        file(),
        file({ id: 'file-2', parentId: 'file-1' }),
      ]),
    ).toThrow(/inside a file/);
  });

  it('enforces per-file and project size limits', () => {
    expect(() =>
      validateNodes([
        file({ code: 'x'.repeat(IDE_LIMITS.fileBytes + 1) }),
      ]),
    ).toThrow(/larger than/);
  });

  it('rejects unsafe names and non-file payloads', () => {
    expect(() => validateNodes([file({ name: '../secret' })])).toThrow(/slashes/);
    expect(() => validateNodes([file({ name: '   ' })])).toThrow(/empty/);
    expect(() => validateNodes([])).toThrow(/at least one file/);
    expect(() => validateNodes([file({ language: '' })])).toThrow(/language/);
    expect(() => validateProjectName('a'.repeat(IDE_LIMITS.nameLength + 1))).toThrow(
      /longer/,
    );
  });

  it('rejects duplicate ids', () => {
    expect(() => validateNodes([file(), file({ name: 'other.js' })])).toThrow(
      /same id/,
    );
  });

  it('lowers the project count as storage fills up', () => {
    expect(projectLimitFor(0)).toBe(5);
    expect(projectLimitFor(IDE_LIMITS.quotaBytes * 0.5)).toBe(3);
    expect(projectLimitFor(IDE_LIMITS.quotaBytes * 0.75)).toBe(2);
  });
});
