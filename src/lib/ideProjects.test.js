import {
  IDE_LIMITS,
  PROJECT_TEMPLATES,
  addFile,
  addFolder,
  buildHtmlPreview,
  childrenOf,
  createProject,
  duplicateNode,
  findNodeByPath,
  javascriptBundle,
  moveNode,
  nodePath,
  normalizeProject,
  projectFromFiles,
  projectFromJson,
  projectToJson,
  pythonProjectFiles,
  removeNode,
  renameNode,
  resolveRelativePath,
} from './ideProjects';

const filesOf = (project) => project.nodes.filter((node) => node.kind === 'file');

describe('IDE projects', () => {
  it('builds every template with valid parents and an open file', () => {
    PROJECT_TEMPLATES.forEach((template) => {
      const project = createProject({ template: template.id, language: 'python' });
      const ids = new Set(project.nodes.map((node) => node.id));
      expect(project.name).toBeTruthy();
      expect(filesOf(project).length).toBeGreaterThan(0);
      expect(project.activeId).toBeTruthy();
      expect(ids.has(project.activeId)).toBe(true);
      project.nodes.forEach((node) => {
        if (node.parentId) expect(ids.has(node.parentId)).toBe(true);
      });
    });
  });

  it('repairs orphaned parents, duplicate ids and folder cycles', () => {
    const project = normalizeProject({
      name: 'Broken',
      nodes: [
        { id: 'a', kind: 'folder', name: 'a', parentId: 'b' },
        { id: 'b', kind: 'folder', name: 'b', parentId: 'a' },
        { id: 'c', kind: 'file', name: 'index.js', parentId: 'missing', language: 'javascript', code: '1' },
        { id: 'c', kind: 'file', name: 'dupe.js', parentId: null, language: 'javascript', code: '2' },
      ],
    });
    const ids = project.nodes.map((node) => node.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(project.nodes.find((node) => node.id === 'a')?.parentId).toBeNull();
    expect(project.nodes.find((node) => node.id === 'b')?.parentId).toBe('a');
    expect(project.nodes.find((node) => node.name === 'index.js')?.parentId).toBeNull();
  });

  it('resolves project paths and relative links', () => {
    expect(resolveRelativePath('index.html', 'css/styles.css')).toBe('css/styles.css');
    expect(resolveRelativePath('pages/about.html', '../css/site.css')).toBe('css/site.css');
    expect(resolveRelativePath('index.html', 'https://example.com/a.css')).toBeNull();

    const project = createProject({ template: 'website' });
    expect(findNodeByPath(project.nodes, 'css/styles.css')?.language).toBe('css');
    expect(nodePath(project.nodes, project.activeId)).toBe('index.html');
  });

  it('inlines linked CSS and JavaScript into the HTML preview', () => {
    const project = createProject({ template: 'website' });
    const html = findNodeByPath(project.nodes, 'index.html');
    const preview = buildHtmlPreview(project, html);
    expect(preview.code).toContain('data-ide-file="css/styles.css"');
    expect(preview.code).toContain('--accent: #dc2626');
    expect(preview.code).toContain('data-ide-file="js/app.js"');
    expect(preview.code).not.toContain('href="css/styles.css"');
    expect(preview.linked).toEqual(
      expect.arrayContaining(['css/styles.css', 'js/app.js']),
    );
    expect(preview.missing).toEqual([]);
  });

  it('bundles CommonJS modules when the open file uses require()', () => {
    const project = createProject({ template: 'javascript' });
    const active = project.nodes.find((node) => node.id === project.activeId);
    const bundle = javascriptBundle(project, active);
    expect(bundle).not.toBeNull();
    expect(bundle.modules).toEqual(
      expect.arrayContaining(['index.js', 'lib/utils.js']),
    );
    expect(bundle.code).toContain('__load("index.js")');
    expect(bundle.code).toContain("Cannot find module");
  });

  it('lists sibling Python modules for the runtime', () => {
    const project = createProject({ template: 'python' });
    const files = pythonProjectFiles(project);
    expect(files.map((file) => file.path)).toEqual(
      expect.arrayContaining(['main.py', 'helpers.py']),
    );
  });

  it('creates, renames, moves, duplicates and removes nodes', () => {
    let nodes = createProject({ template: 'starter' }).nodes;
    const folder = addFolder(nodes, { name: 'lib' });
    nodes = folder.nodes;
    const file = addFile(nodes, { parentId: folder.folder.id, language: 'javascript' });
    nodes = file.nodes;
    expect(nodePath(nodes, file.file.id)).toMatch(/^lib\//);

    nodes = renameNode(nodes, file.file.id, 'helpers');
    const renamed = nodes.find((node) => node.id === file.file.id);
    expect(renamed.name).toBe('helpers.js');

    const copy = duplicateNode(nodes, folder.folder.id);
    expect(copy.nodes.filter((node) => node.name.startsWith('lib copy')).length).toBe(1);
    expect(childrenOf(copy.nodes, copy.newId).length).toBe(1);

    nodes = moveNode(nodes, file.file.id, null);
    expect(nodes.find((node) => node.id === file.file.id).parentId).toBeNull();

    nodes = removeNode(copy.nodes, folder.folder.id);
    expect(nodes.some((node) => node.id === file.file.id)).toBe(false);
  });

  it('round-trips projects through JSON export and import', () => {
    const project = createProject({ name: 'Round trip', template: 'python' });
    const restored = projectFromJson(projectToJson(project));
    expect(restored.name).toBe('Round trip');
    expect(restored.nodes).toHaveLength(project.nodes.length);
    expect(restored.nodes.find((node) => node.name === 'helpers.py')?.code).toContain(
      'format_price',
    );
  });

  it('imports text files, strips a shared root and skips dependencies', () => {
    const { project, skipped } = projectFromFiles(
      [
        { path: 'my-app/index.html', content: '<h1>Hi</h1>' },
        { path: 'my-app/src/app.js', content: 'console.log(1)' },
        { path: 'my-app/node_modules/pkg/index.js', content: 'ignored' },
        { path: 'my-app/logo.png', content: 'binary' },
      ],
      { name: 'Imported', stripRoot: true },
    );
    expect(findNodeByPath(project.nodes, 'index.html')).toBeTruthy();
    expect(findNodeByPath(project.nodes, 'src/app.js')).toBeTruthy();
    expect(findNodeByPath(project.nodes, 'node_modules/pkg/index.js')).toBeNull();
    expect(skipped).toBe(2);
  });

  it('rejects JSON that is not a project and oversized imports', () => {
    expect(() => projectFromJson('not json')).toThrow(/not valid JSON/);
    expect(() => projectFromJson('{"hello":true}')).toThrow(/no files/);
    expect(() =>
      projectFromFiles(
        [{ path: 'huge.txt', content: 'x'.repeat(IDE_LIMITS.fileBytes + 1) }],
        { name: 'Huge' },
      ),
    ).toThrow(/No readable text files/);
  });

  it('round-trips a project through a ZIP archive', async () => {
    const project = createProject({ name: 'Zip round trip', template: 'website' });
    const { importProjectZip, projectZipBlob } = await import('./ideProjects');
    const blob = await projectZipBlob(project);
    const buffer = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(reader.error || new Error('Could not read ZIP blob.'));
      reader.readAsArrayBuffer(blob);
    });
    const JSZip = (await import('jszip')).default;
    const archive = await JSZip.loadAsync(buffer);
    const names = Object.keys(archive.files)
      .filter((name) => !archive.files[name].dir)
      .sort();
    expect(names).toEqual(
      expect.arrayContaining(['index.html', 'css/styles.css', 'js/app.js', 'README.md']),
    );

    const file = new File([buffer], 'site.zip', { type: 'application/zip' });
    const imported = await importProjectZip(file);
    const sourceFiles = project.nodes.filter((node) => node.kind === 'file');
    const importedFiles = imported.project.nodes.filter((node) => node.kind === 'file');
    expect(importedFiles).toHaveLength(sourceFiles.length);
    expect(imported.project.nodes.find((node) => node.name === 'index.html')?.code).toBe(
      project.nodes.find((node) => node.name === 'index.html')?.code,
    );
  });
});
