/**
 * Project model for the browser IDE.
 *
 * A project is a flat list of folders and text files. Keeping it flat makes
 * moves, imports and server round-trips cheap; the tree is rebuilt in the UI.
 * Guests keep projects in localStorage, signed-in learners sync them through
 * /api/ide/projects.
 */
import {
  LANGUAGE_BY_EXT,
  LANGUAGES,
  getLanguage,
  languageFromName,
  newFile,
  nextFileName,
} from './ideLanguages';

export const PROJECT_STORAGE_KEY = 'tweack-ide-projects-v1';
export const ACTIVE_PROJECT_KEY = 'tweack-ide-active-project-v1';
export const LEGACY_WORKSPACE_KEY = 'tweack-ide-workspace-v1';
export const PROJECT_FORMAT = 'tweack-ide-project';
export const PROJECT_VERSION = 1;

export const IDE_LIMITS = {
  projects: 5,
  localProjects: 12,
  nodes: 400,
  files: 300,
  depth: 10,
  fileBytes: 1_000_000,
  projectBytes: 20_000_000,
  importBytes: 20_000_000,
  importFiles: 400,
  nameLength: 80,
};

const IGNORED_SEGMENTS = new Set([
  'node_modules',
  '.git',
  '.svn',
  '.hg',
  'dist',
  'build',
  '.next',
  '.nuxt',
  '.cache',
  'vendor',
  '__pycache__',
  '.venv',
  'venv',
  'coverage',
]);

const BINARY_EXTENSIONS = new Set([
  'png',
  'jpg',
  'jpeg',
  'gif',
  'webp',
  'avif',
  'ico',
  'bmp',
  'pdf',
  'zip',
  'gz',
  'tar',
  '7z',
  'rar',
  'woff',
  'woff2',
  'ttf',
  'otf',
  'eot',
  'mp3',
  'wav',
  'ogg',
  'mp4',
  'mov',
  'webm',
  'exe',
  'dll',
  'so',
  'dylib',
  'wasm',
  'class',
  'jar',
  'pyc',
  'db',
  'sqlite',
]);

const EXTRA_TEXT_EXTENSIONS = new Set([
  'env',
  'gitignore',
  'npmrc',
  'nvmrc',
  'editorconfig',
  'toml',
  'ini',
  'cfg',
  'conf',
  'csv',
  'tsv',
  'xml',
  'svg',
  'graphql',
  'gql',
  'prisma',
  'vue',
  'svelte',
  'astro',
  'jsx',
  'tsx',
  'lock',
  'log',
  'properties',
  'gradle',
  'dockerfile',
  'makefile',
]);

const textExtensions = new Set([
  ...LANGUAGES.map((language) => language.ext.toLowerCase()),
  ...EXTRA_TEXT_EXTENSIONS,
]);

const makeId = (prefix = 'id') =>
  `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

const timestamp = () => new Date().toISOString();

const safeName = (value, fallback) => {
  let name = String(value ?? '')
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u001f\u007f]/g, '')
    .replace(/[\\/]/g, '-')
    .trim()
    .slice(0, IDE_LIMITS.nameLength);
  if (!name || name === '.' || name === '..') name = fallback;
  if (name.endsWith('.')) name = name.slice(0, -1);
  return name || fallback;
};

const uniqueSiblingName = (name, parentId, nodes, ignoreId = null) => {
  const used = new Set(
    nodes
      .filter((node) => node.id !== ignoreId && (node.parentId || null) === (parentId || null))
      .map((node) => node.name.toLowerCase()),
  );
  if (!used.has(name.toLowerCase())) return name;
  const dot = name.lastIndexOf('.');
  const base = dot > 0 ? name.slice(0, dot) : name;
  const ext = dot > 0 ? name.slice(dot) : '';
  let index = 2;
  while (used.has(`${base} (${index})${ext}`.toLowerCase())) index += 1;
  return `${base} (${index})${ext}`;
};

export const countFiles = (nodes) =>
  (Array.isArray(nodes) ? nodes : []).filter((node) => node.kind === 'file').length;

export const projectByteSize = (nodes) => {
  const json = JSON.stringify(Array.isArray(nodes) ? nodes : []);
  if (typeof TextEncoder !== 'undefined') return new TextEncoder().encode(json).length;
  return json.length;
};

export const formatBytes = (bytes) => {
  const value = Number(bytes) || 0;
  if (value < 1024) return `${value} B`;
  if (value < 1024 * 1024) return `${(value / 1024).toFixed(value < 10240 ? 1 : 0)} KB`;
  if (value < 1024 * 1024 * 1024) {
    return `${(value / 1024 / 1024).toFixed(1)} MB`;
  }
  return `${(value / 1024 / 1024 / 1024).toFixed(1)} GB`;
};

/* -------------------------------------------------------------------------- */
/* Templates                                                                  */
/* -------------------------------------------------------------------------- */

const starterPath = (language) => {
  const lang = getLanguage(language);
  if (lang.id === 'html') return 'index.html';
  if (lang.id === 'css') return 'styles.css';
  if (lang.id === 'markdown') return 'README.md';
  if (lang.id === 'sql') return 'queries.sql';
  if (['javascript', 'typescript'].includes(lang.id)) return `index.${lang.ext}`;
  if (lang.id === 'text') return 'notes.txt';
  return `main.${lang.ext}`;
};

const starterEntries = (language) => {
  const lang = getLanguage(language);
  return [{ path: starterPath(lang.id), language: lang.id, code: lang.starter }];
};

const websiteEntries = [
  {
    path: 'index.html',
    language: 'html',
    code: `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>My first website</title>
    <link rel="stylesheet" href="css/styles.css" />
  </head>
  <body>
    <header class="site-header">
      <a class="brand" href="#top">Studio<span>.</span></a>
      <button class="menu" type="button" aria-label="Toggle navigation">Menu</button>
      <nav class="nav" id="nav">
        <a href="#work">Work</a>
        <a href="#about">About</a>
        <a href="#contact">Contact</a>
      </nav>
    </header>

    <main id="top">
      <section class="hero">
        <p class="eyebrow">Independent design and code</p>
        <h1>Small sites, carefully made.</h1>
        <p class="lead">
          This three-file project is a complete starting point. Edit the HTML,
          the CSS and the JavaScript, then press Run to see it together.
        </p>
        <a class="button" href="#work">See the work</a>
      </section>

      <section class="grid" id="work">
        <article>
          <h2>Structure</h2>
          <p>Semantic HTML lives in <code>index.html</code>.</p>
        </article>
        <article>
          <h2>Style</h2>
          <p>Layout and colour live in <code>css/styles.css</code>.</p>
        </article>
        <article>
          <h2>Behaviour</h2>
          <p>Interactions live in <code>js/app.js</code>.</p>
        </article>
      </section>

      <section class="about" id="about">
        <h2>About this starter</h2>
        <p>
          The preview in this IDE resolves linked local files, so the page you
          see is built from the whole project — not just the open tab.
        </p>
      </section>
    </main>

    <footer id="contact">
      <p>Built in the TweackTech browser IDE.</p>
      <p class="year"></p>
    </footer>

    <script src="js/app.js"></script>
  </body>
</html>`,
  },
  {
    path: 'css/styles.css',
    language: 'css',
    code: `:root {
  color-scheme: light;
  --ink: #0f172a;
  --muted: #475569;
  --paper: #f8fafc;
  --accent: #dc2626;
  --line: #e2e8f0;
}

* { box-sizing: border-box; }

body {
  margin: 0;
  font-family: ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif;
  color: var(--ink);
  background: var(--paper);
  line-height: 1.6;
}

.site-header {
  display: flex;
  align-items: center;
  gap: 24px;
  padding: 20px clamp(20px, 5vw, 72px);
  border-bottom: 1px solid var(--line);
  background: rgba(248, 250, 252, 0.9);
  position: sticky;
  top: 0;
  backdrop-filter: blur(12px);
}

.brand {
  font-weight: 800;
  font-size: 20px;
  letter-spacing: -0.03em;
  color: inherit;
  text-decoration: none;
  margin-right: auto;
}

.brand span { color: var(--accent); }

.nav { display: flex; gap: 22px; }
.nav a { color: var(--muted); text-decoration: none; font-size: 14px; }
.nav a:hover { color: var(--accent); }

.menu { display: none; }

main { padding: 0 clamp(20px, 5vw, 72px) 72px; }

.hero {
  padding: clamp(56px, 10vw, 128px) 0 48px;
  max-width: 820px;
}

.eyebrow {
  text-transform: uppercase;
  letter-spacing: 0.18em;
  font-size: 11px;
  font-weight: 700;
  color: var(--accent);
}

h1 {
  font-size: clamp(42px, 8vw, 84px);
  line-height: 0.98;
  letter-spacing: -0.05em;
  margin: 12px 0 20px;
}

.lead { font-size: 18px; color: var(--muted); max-width: 60ch; }

.button {
  display: inline-block;
  margin-top: 18px;
  padding: 12px 20px;
  border-radius: 10px;
  background: var(--ink);
  color: white;
  text-decoration: none;
  font-weight: 700;
  font-size: 14px;
}

.button:hover { background: var(--accent); }

.grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 16px;
}

.grid article {
  background: white;
  border: 1px solid var(--line);
  border-radius: 16px;
  padding: 22px;
}

.grid h2, .about h2 { font-size: 18px; margin: 0 0 6px; }
.grid p, .about p { margin: 0; color: var(--muted); font-size: 14px; }

code {
  background: #eef2ff;
  color: #3730a3;
  padding: 2px 5px;
  border-radius: 5px;
  font-size: 0.9em;
}

.about { padding: 56px 0; max-width: 640px; }

footer {
  border-top: 1px solid var(--line);
  padding: 28px clamp(20px, 5vw, 72px);
  color: var(--muted);
  font-size: 13px;
}

@media (max-width: 680px) {
  .menu { display: block; border: 1px solid var(--line); background: white; border-radius: 8px; padding: 6px 10px; }
  .nav { display: none; position: absolute; top: 68px; right: 20px; background: white; padding: 12px 16px; border-radius: 12px; border: 1px solid var(--line); flex-direction: column; gap: 10px; }
  .nav.open { display: flex; }
}`,
  },
  {
    path: 'js/app.js',
    language: 'javascript',
    code: `const nav = document.getElementById('nav');
const menu = document.querySelector('.menu');

menu.addEventListener('click', () => {
  nav.classList.toggle('open');
});

document.querySelectorAll('.nav a').forEach((link) => {
  link.addEventListener('click', () => nav.classList.remove('open'));
});

document.querySelector('.year').textContent =
  '© ' + new Date().getFullYear() + ' — built from linked project files.';

console.log('Website starter loaded from index.html, css/styles.css and js/app.js.');
`,
  },
  {
    path: 'README.md',
    language: 'markdown',
    code: `# Website starter

A three-layer project that proves linked files work in the preview.

- \`index.html\` — structure
- \`css/styles.css\` — design
- \`js/app.js\` — interaction

Press **Run** while \`index.html\` is open. The IDE inlines the local stylesheet
and script before rendering, so the preview is the real project.

Try adding a fourth file, linking it from the HTML, and running again.
`,
  },
];

const pythonEntries = [
  {
    path: 'main.py',
    language: 'python',
    code: `from helpers import format_price, summarise


COURSES = [
    {"title": "Python for Data Science", "price": 49.99, "minutes": 420},
    {"title": "React Fundamentals", "price": 39.99, "minutes": 360},
    {"title": "Go Backend Engineering", "price": 59.99, "minutes": 480},
]


def main():
    total = summarise(COURSES)
    print("Course catalogue")
    print("----------------")
    for course in COURSES:
        print(f"{course['title']}: {format_price(course['price'])}")
    print()
    print(f"{total['courses']} courses, {total['hours']:.1f} hours,", end=" ")
    print(f"average {format_price(total['average_price'])}")


if __name__ == "__main__":
    main()
`,
  },
  {
    path: 'helpers.py',
    language: 'python',
    code: `def format_price(value):
    """Return a price with two decimals and a dollar sign."""
    return f"\${value:,.2f}"


def summarise(courses):
    """Aggregate a list of course dictionaries."""
    prices = [course["price"] for course in courses]
    minutes = sum(course["minutes"] for course in courses)
    return {
        "courses": len(courses),
        "hours": minutes / 60,
        "average_price": sum(prices) / len(prices) if prices else 0,
    }
`,
  },
  {
    path: 'README.md',
    language: 'markdown',
    code: `# Python project

\`main.py\` imports \`helpers.py\` from the same project. Press **Run** and the
IDE writes sibling modules into the Python runtime before executing.

Change the course list, add a helper, or split the code into a package with an
\`__init__.py\`. Keep the file you want to run open in the editor.
`,
  },
];

const javascriptEntries = [
  {
    path: 'index.js',
    language: 'javascript',
    code: `const { formatCourse, averageMinutes } = require('./lib/utils');

const courses = [
  { title: 'JavaScript Essentials', lessons: 18, minutes: 300 },
  { title: 'React Fundamentals', lessons: 16, minutes: 260 },
  { title: 'Node APIs', lessons: 20, minutes: 360 },
];

courses.forEach((course, index) => {
  console.log(index + 1 + '. ' + formatCourse(course));
});

console.log('Average length: ' + averageMinutes(courses) + ' minutes');
`,
  },
  {
    path: 'lib/utils.js',
    language: 'javascript',
    code: `const formatCourse = (course) =>
  course.title + ' — ' + course.lessons + ' lessons (' + course.minutes + ' min)';

const averageMinutes = (courses) =>
  Math.round(
    courses.reduce((total, course) => total + course.minutes, 0) / courses.length,
  );

module.exports = { formatCourse, averageMinutes };
`,
  },
  {
    path: 'README.md',
    language: 'markdown',
    code: `# JavaScript project

This project uses two linked files with a small CommonJS loader built into the
runner. Open \`index.js\` and press **Run**; \`require('./lib/utils')\` resolves
against the project tree.

Use this as a scratchpad for algorithms, interview practice or a Node-style
module before moving it to a real repository.
`,
  },
];

const typescriptEntries = [
  {
    path: 'index.ts',
    language: 'typescript',
    code: `type Course = {
  title: string;
  level: 'Beginner' | 'Intermediate' | 'Advanced';
  lessons: number;
};

const courses: Course[] = [
  { title: 'TypeScript Foundations', level: 'Beginner', lessons: 14 },
  { title: 'Advanced Types', level: 'Advanced', lessons: 11 },
  { title: 'React with TypeScript', level: 'Intermediate', lessons: 18 },
];

const byLevel = courses.reduce<Record<string, number>>((totals, course) => {
  totals[course.level] = (totals[course.level] || 0) + course.lessons;
  return totals;
}, {});

console.log('Lessons by level:', byLevel);
console.log(courses.map((course) => course.title).join(' · '));
`,
  },
  {
    path: 'README.md',
    language: 'markdown',
    code: `# TypeScript starter

The IDE compiles the open file with the TypeScript compiler and runs the
JavaScript output in a sandbox. Types are checked before anything executes.

Add interfaces, generics and utility types, then press **Run** to see the
compiled result. Keep this file open for project notes.
`,
  },
];

const sqlEntries = [
  {
    path: 'queries.sql',
    language: 'sql',
    code: `-- The practice database is recreated on every run.
SELECT first_name, score
FROM students
WHERE score >= 80
ORDER BY score DESC;
`,
  },
  {
    path: 'joins.sql',
    language: 'sql',
    code: `-- Join learners to the courses they are enrolled in.
SELECT s.first_name, c.title, e.status
FROM enrollments AS e
JOIN students AS s ON s.id = e.student_id
JOIN courses AS c ON c.id = e.course_id
ORDER BY s.first_name, c.title;
`,
  },
  {
    path: 'README.md',
    language: 'markdown',
    code: `# SQL practice

Every run starts from a fresh sample database with \`students\`, \`courses\` and
\`enrollments\` tables. Open a query file and press **Run**.

Write more joins, aggregate with \`GROUP BY\`, or practise subqueries. Nothing
is persisted, so experiment freely.
`,
  },
];

export const PROJECT_TEMPLATES = [
  {
    id: 'starter',
    name: 'Starter',
    tag: 'Quick start',
    icon: 'Sparkles',
    description: 'One runnable file in the language you choose, with a working example.',
    build: starterEntries,
    defaultName: 'Starter project',
  },
  {
    id: 'website',
    name: 'Website',
    tag: 'HTML · CSS · JS',
    icon: 'Globe2',
    description: 'A responsive landing page split across linked HTML, CSS and JavaScript files.',
    build: () => websiteEntries,
    defaultName: 'My website',
  },
  {
    id: 'python',
    name: 'Python project',
    tag: 'Modules',
    icon: 'Braces',
    description: 'A main script that imports a helper module, ready for real programs.',
    build: () => pythonEntries,
    defaultName: 'Python project',
  },
  {
    id: 'javascript',
    name: 'JavaScript app',
    tag: 'CommonJS',
    icon: 'FileCode2',
    description: 'A two-module JavaScript project with a small require loader in the runner.',
    build: () => javascriptEntries,
    defaultName: 'JavaScript project',
  },
  {
    id: 'typescript',
    name: 'TypeScript',
    tag: 'Typed',
    icon: 'ShieldCheck',
    description: 'Typed data modelling with interfaces, unions and generics.',
    build: () => typescriptEntries,
    defaultName: 'TypeScript project',
  },
  {
    id: 'sql',
    name: 'SQL practice',
    tag: 'Queries',
    icon: 'Database',
    description: 'Two query files against the built-in students, courses and enrolments database.',
    build: () => sqlEntries,
    defaultName: 'SQL practice',
  },
];

export const getTemplate = (id) =>
  PROJECT_TEMPLATES.find((template) => template.id === id) || PROJECT_TEMPLATES[0];

/* -------------------------------------------------------------------------- */
/* Tree building                                                              */
/* -------------------------------------------------------------------------- */

const buildNodesFromEntries = (entries) => {
  const nodes = [];
  const folderIds = new Map();

  const ensureFolder = (path) => {
    if (!path) return null;
    if (folderIds.has(path)) return folderIds.get(path);
    const parts = path.split('/');
    const name = parts.pop();
    const parentId = ensureFolder(parts.join('/'));
    const folder = {
      id: makeId('folder'),
      kind: 'folder',
      name: safeName(name, 'folder'),
      parentId,
    };
    nodes.push(folder);
    folderIds.set(path, folder.id);
    return folder.id;
  };

  entries.forEach((entry) => {
    const path = String(entry.path || '').replace(/\\/g, '/').replace(/^\/+/, '');
    if (!path) return;
    const parts = path.split('/').filter(Boolean);
    const name = safeName(parts.pop(), 'file.txt');
    const parentId = ensureFolder(parts.join('/'));
    nodes.push({
      id: makeId('file'),
      kind: 'file',
      name,
      parentId,
      language: getLanguage(entry.language || languageFromName(name)).id,
      code: String(entry.code ?? ''),
    });
  });

  return nodes;
};

/* -------------------------------------------------------------------------- */
/* Normalisation                                                              */
/* -------------------------------------------------------------------------- */

const legacyFilesToNodes = (files) =>
  (Array.isArray(files) ? files : [])
    .filter(
      (file) =>
        file &&
        typeof file.name === 'string' &&
        typeof file.code === 'string' &&
        typeof file.language === 'string',
    )
    .map((file) => ({
      id: typeof file.id === 'string' && file.id ? file.id : makeId('file'),
      kind: 'file',
      name: safeName(file.name, 'file.txt'),
      parentId: null,
      language: getLanguage(file.language).id,
      code: file.code,
    }));

const addStarter = (nodes, language = 'javascript') => {
  const file = typeof newFile === 'function' ? newFile(language, nodes) : null;
  if (!file) return nodes;
  return [
    ...nodes,
    {
      id: file.id,
      kind: 'file',
      name: file.name,
      parentId: null,
      language: file.language,
      code: file.code,
    },
  ];
};

/**
 * Repair anything that could make the tree inconsistent: duplicate ids,
 * orphaned parents, cycles, unsafe names, unknown languages and duplicate
 * sibling names. Server data is already validated; this protects local data,
 * imports and older cached projects.
 */
export const normalizeProject = (raw, options = {}) => {
  const source = raw && typeof raw === 'object' ? raw : {};
  let sourceNodes = Array.isArray(source.nodes)
    ? source.nodes
    : Array.isArray(source.files)
    ? legacyFilesToNodes(source.files)
    : [];

  sourceNodes = sourceNodes
    .filter((node) => node && typeof node === 'object')
    .map((node) => ({
      id:
        typeof node.id === 'string' && /^[A-Za-z0-9_-]{1,64}$/.test(node.id)
          ? node.id
          : makeId(node.kind === 'folder' ? 'folder' : 'file'),
      kind: node.kind === 'folder' ? 'folder' : 'file',
      name: safeName(node.name, node.kind === 'folder' ? 'Folder' : 'file.txt'),
      parentId: node.parentId ? String(node.parentId) : null,
      language:
        node.kind === 'folder'
          ? undefined
          : getLanguage(node.language || languageFromName(node.name)).id,
      code: node.kind === 'folder' ? undefined : String(node.code ?? ''),
    }));

  if (!sourceNodes.length) {
    sourceNodes = addStarter([], options.language || 'javascript');
  }

  // Duplicate ids would make selection and moves ambiguous.
  const byId = new Map();
  sourceNodes = sourceNodes.filter((node) => {
    if (byId.has(node.id)) return false;
    byId.set(node.id, node);
    return true;
  });

  const folderIds = new Set(
    sourceNodes.filter((node) => node.kind === 'folder').map((node) => node.id),
  );

  // Orphaned or file parents become roots.
  sourceNodes.forEach((node) => {
    if (node.parentId && (!byId.has(node.parentId) || !folderIds.has(node.parentId))) {
      node.parentId = null;
    }
    if (node.parentId === node.id) node.parentId = null;
  });

  // Break parent cycles.
  sourceNodes.forEach((node) => {
    const seen = new Set([node.id]);
    let current = node;
    while (current.parentId) {
      if (seen.has(current.parentId)) {
        node.parentId = null;
        break;
      }
      seen.add(current.parentId);
      current = byId.get(current.parentId);
      if (!current) {
        node.parentId = null;
        break;
      }
    }
  });

  // One name per folder, case-insensitive.
  const usedByParent = new Map();
  sourceNodes.forEach((node) => {
    const key = node.parentId || 'root';
    if (!usedByParent.has(key)) usedByParent.set(key, new Set());
    const used = usedByParent.get(key);
    let name = safeName(node.name, node.kind === 'folder' ? 'Folder' : 'file.txt');
    if (used.has(name.toLowerCase())) {
      const dot = name.lastIndexOf('.');
      const base = dot > 0 ? name.slice(0, dot) : name;
      const ext = dot > 0 ? name.slice(dot) : '';
      let index = 2;
      while (used.has(`${base} (${index})${ext}`.toLowerCase())) index += 1;
      name = `${base} (${index})${ext}`;
    }
    used.add(name.toLowerCase());
    node.name = name;
  });

  const files = sourceNodes.filter((node) => node.kind === 'file');
  if (!files.length) {
    sourceNodes = addStarter(sourceNodes, options.language || 'javascript');
  }

  const fileIds = new Set(
    sourceNodes.filter((node) => node.kind === 'file').map((node) => node.id),
  );
  const firstFile = sourceNodes.find((node) => node.kind === 'file');
  const activeId =
    typeof source.activeId === 'string' && fileIds.has(source.activeId)
      ? source.activeId
      : firstFile?.id;
  const openIds = Array.from(
    new Set(
      (Array.isArray(source.openIds) ? source.openIds : []).filter((id) =>
        fileIds.has(id),
      ),
    ),
  ).slice(0, 8);
  if (!openIds.length && activeId) openIds.push(activeId);

  return {
    id: typeof source.id === 'string' && source.id ? source.id : makeId('project'),
    name: safeName(source.name, options.name || 'Untitled project'),
    template:
      typeof source.template === 'string' && source.template
        ? source.template
        : options.template || 'starter',
    createdAt:
      typeof source.createdAt === 'string' && source.createdAt
        ? source.createdAt
        : timestamp(),
    updatedAt:
      typeof source.updatedAt === 'string' && source.updatedAt
        ? source.updatedAt
        : timestamp(),
    nodes: sourceNodes,
    activeId,
    openIds,
  };
};

export const createProject = ({
  name,
  template = 'starter',
  language = 'javascript',
} = {}) => {
  const definition = getTemplate(template);
  const entries = definition.build(language);
  const nodes = buildNodesFromEntries(entries);
  const files = nodes.filter((node) => node.kind === 'file');
  const active =
    files.find((file) => file.name === starterPath(language)) || files[0];
  return normalizeProject(
    {
      id: makeId('project'),
      name: safeName(name, definition.defaultName),
      template: definition.id,
      nodes,
      activeId: active?.id,
      openIds: files.slice(0, 2).map((file) => file.id),
    },
    { name: definition.defaultName, language, template: definition.id },
  );
};

/* -------------------------------------------------------------------------- */
/* Tree queries and edits                                                     */
/* -------------------------------------------------------------------------- */

export const childrenOf = (nodes, parentId = null) =>
  (Array.isArray(nodes) ? nodes : [])
    .filter((node) => (node.parentId || null) === (parentId || null))
    .sort((a, b) => {
      if (a.kind !== b.kind) return a.kind === 'folder' ? -1 : 1;
      return a.name.localeCompare(b.name, undefined, {
        numeric: true,
        sensitivity: 'base',
      });
    });

export const nodePath = (nodes, id) => {
  const byId = new Map((nodes || []).map((node) => [node.id, node]));
  const parts = [];
  const seen = new Set();
  let current = byId.get(id);
  while (current && !seen.has(current.id)) {
    seen.add(current.id);
    parts.unshift(current.name);
    current = current.parentId ? byId.get(current.parentId) : null;
  }
  return parts.join('/');
};

export const findNodeByPath = (nodes, path) => {
  const target = String(path || '').replace(/^\/+/, '').replace(/\\/g, '/');
  if (!target) return null;
  return (
    (nodes || []).find((node) => nodePath(nodes, node.id) === target) ||
    (nodes || []).find(
      (node) => nodePath(nodes, node.id).toLowerCase() === target.toLowerCase(),
    ) ||
    null
  );
};

export const resolveRelativePath = (fromPath, target) => {
  let clean = String(target || '').trim();
  if (!clean || /^(?:[a-z]+:)?\/\//i.test(clean) || /^(?:data|mailto|tel|javascript):/i.test(clean)) {
    return null;
  }
  clean = clean.split('#')[0].split('?')[0];
  if (!clean) return null;
  try {
    clean = decodeURIComponent(clean);
  } catch {
    /* malformed escape: resolve the raw string */
  }
  const base = String(fromPath || '').includes('/')
    ? String(fromPath).slice(0, String(fromPath).lastIndexOf('/'))
    : '';
  const combined = clean.startsWith('/') ? clean.slice(1) : `${base}/${clean}`;
  const parts = [];
  combined.split('/').forEach((part) => {
    if (!part || part === '.') return;
    if (part === '..') parts.pop();
    else parts.push(part);
  });
  return parts.join('/');
};

export const siblingFiles = (nodes, parentId) =>
  childrenOf(nodes, parentId).filter((node) => node.kind === 'file');

export const nextFileInFolder = (nodes, parentId, language) =>
  nextFileName(siblingFiles(nodes, parentId), language);

export const addFile = (nodes, { parentId = null, language = 'javascript', name = '' } = {}) => {
  const base = name.trim()
    ? safeName(name, nextFileInFolder(nodes, parentId, language))
    : nextFileInFolder(nodes, parentId, language);
  const desired = base.includes('.') ? base : `${base}.${getLanguage(language).ext}`;
  const finalName = uniqueSiblingName(desired, parentId, nodes);
  const file = {
    id: makeId('file'),
    kind: 'file',
    name: finalName,
    parentId,
    language: getLanguage(language).id,
    code: getLanguage(language).starter,
  };
  return { nodes: [...nodes, file], file };
};

export const addFolder = (nodes, { parentId = null, name = 'folder' } = {}) => {
  const folder = {
    id: makeId('folder'),
    kind: 'folder',
    name: uniqueSiblingName(safeName(name, 'folder'), parentId, nodes),
    parentId,
  };
  return { nodes: [...nodes, folder], folder };
};

export const renameNode = (nodes, id, name) => {
  const current = nodes.find((node) => node.id === id);
  if (!current) return nodes;
  let nextName = safeName(name, current.name);
  if (current.kind === 'file') {
    const inferred = languageFromName(nextName, current.language);
    if (!nextName.includes('.')) nextName = `${nextName}.${getLanguage(current.language).ext}`;
    const duplicate = childrenOf(nodes, current.parentId).some(
      (node) => node.id !== id && node.name.toLowerCase() === nextName.toLowerCase(),
    );
    if (duplicate) nextName = uniqueSiblingName(nextName, current.parentId, nodes, id);
    return nodes.map((node) =>
      node.id === id
        ? {
            ...node,
            name: nextName,
            language: LANGUAGE_BY_EXT[nextName.split('.').pop()?.toLowerCase()] || inferred,
          }
        : node,
    );
  }
  const duplicate = childrenOf(nodes, current.parentId).some(
    (node) => node.id !== id && node.name.toLowerCase() === nextName.toLowerCase(),
  );
  if (duplicate) nextName = uniqueSiblingName(nextName, current.parentId, nodes, id);
  return nodes.map((node) => (node.id === id ? { ...node, name: nextName } : node));
};

export const descendantsOf = (nodes, id) => {
  const children = nodes.filter((node) => node.parentId === id);
  return children.reduce(
    (all, child) => [...all, child, ...descendantsOf(nodes, child.id)],
    [],
  );
};

export const removeNode = (nodes, id) => {
  const doomed = new Set([id, ...descendantsOf(nodes, id).map((node) => node.id)]);
  return nodes.filter((node) => !doomed.has(node.id));
};

export const moveNode = (nodes, id, parentId) => {
  const node = nodes.find((item) => item.id === id);
  if (!node || id === parentId) return nodes;
  if (parentId) {
    const target = nodes.find((item) => item.id === parentId);
    if (!target || target.kind !== 'folder') return nodes;
    if (node.kind === 'folder' && (parentId === id || descendantsOf(nodes, id).some((child) => child.id === parentId))) {
      return nodes;
    }
  }
  if ((node.parentId || null) === (parentId || null)) return nodes;
  const name = uniqueSiblingName(node.name, parentId, nodes, id);
  return nodes.map((item) => (item.id === id ? { ...item, parentId, name } : item));
};

const cloneSubtree = (nodes, id, parentId, renameRoot) => {
  const source = nodes.find((node) => node.id === id);
  if (!source) return { nodes, newId: null };
  const newId = makeId(source.kind);
  const name = renameRoot
    ? uniqueSiblingName(`${source.name} copy`, parentId, nodes)
    : source.name;
  const additions = [{ ...source, id: newId, parentId, name }];
  childrenOf(nodes, id).forEach((child) => {
    const clone = cloneSubtree(nodes, child.id, newId, false);
    additions.push(...clone.additions);
  });
  return { nodes: [...nodes, ...additions], newId, additions };
};

export const duplicateNode = (nodes, id) => {
  const source = nodes.find((node) => node.id === id);
  if (!source) return { nodes, newId: null };
  if (source.kind === 'file') {
    const copy = {
      ...source,
      id: makeId('file'),
      name: uniqueSiblingName(source.name, source.parentId, nodes),
    };
    return { nodes: [...nodes, copy], newId: copy.id };
  }
  return cloneSubtree(nodes, id, source.parentId, true);
};

export const setFileCode = (nodes, id, code) =>
  nodes.map((node) => (node.id === id && node.kind === 'file' ? { ...node, code } : node));

/* -------------------------------------------------------------------------- */
/* Preview assembly                                                           */
/* -------------------------------------------------------------------------- */

const attrValue = (tag, name) => {
  const match = new RegExp(
    `\\b${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`,
    'i',
  ).exec(tag);
  return match ? match[1] ?? match[2] ?? match[3] ?? '' : null;
};

const escapeStyle = (css) => String(css).replace(/<\/style/gi, '<\\/style');

const escapeScript = (js) => String(js).replace(/<\/script/gi, '<\\/script');

const localAsset = (nodes, fromPath, target) => {
  const path = resolveRelativePath(fromPath, target);
  if (!path) return null;
  return findNodeByPath(nodes, path);
};

const inlineCssImports = (nodes, css, cssPath, linked, seen) => {
  if (seen.has(cssPath)) return css;
  seen.add(cssPath);
  return String(css).replace(
    /@import\s+(?:url\(\s*)?["']?([^"')\s;]+)["']?\s*\)?[^;]*;/gi,
    (match, href) => {
      const file = localAsset(nodes, cssPath, href);
      if (!file || file.language !== 'css') return match;
      const path = nodePath(nodes, file.id);
      linked.add(path);
      return inlineCssImports(nodes, file.code, path, linked, seen);
    },
  );
};

/**
 * Render an HTML file as a self-contained document by inlining linked local
 * stylesheets and scripts. External URLs are left untouched.
 */
export const buildHtmlPreview = (project, htmlNode) => {
  const nodes = Array.isArray(project?.nodes) ? project.nodes : [];
  const htmlPath = htmlNode ? nodePath(nodes, htmlNode.id) : '';
  const linked = new Set();
  const missing = new Set();
  let code = String(htmlNode?.code || '');

  code = code.replace(/<link\b[^>]*>/gi, (tag) => {
    if (!/\brel\s*=\s*(["']?)[^"'>]*\bstylesheet\b/i.test(tag)) return tag;
    const href = attrValue(tag, 'href');
    if (!href) return tag;
    const file = localAsset(nodes, htmlPath, href);
    if (!file) {
      if (!/^(?:[a-z]+:)?\/\//i.test(href) && !href.startsWith('data:')) missing.add(href);
      return tag;
    }
    if (file.language !== 'css') return tag;
    const path = nodePath(nodes, file.id);
    linked.add(path);
    return `<style data-ide-file="${path}">\n${escapeStyle(
      inlineCssImports(nodes, file.code, path, linked, new Set()),
    )}\n</style>`;
  });

  code = code.replace(
    /<script\b([^>]*?)\bsrc\s*=\s*(["'])(.*?)\2([^>]*)>\s*<\/script>/gi,
    (match, before, quote, src, after) => {
      const file = localAsset(nodes, htmlPath, src);
      if (!file) {
        if (!/^(?:[a-z]+:)?\/\//i.test(src) && !src.startsWith('data:')) missing.add(src);
        return match;
      }
      if (file.language !== 'javascript' && file.language !== 'typescript') return match;
      const path = nodePath(nodes, file.id);
      linked.add(path);
      const type = attrValue(`${before} ${after}`, 'type');
      return `<script${type ? ` type="${type}"` : ''} data-ide-file="${path}">\n${escapeScript(
        file.code,
      )}\n</script>`;
    },
  );

  return {
    code,
    linked: [...linked],
    missing: [...missing],
  };
};

/**
 * Wrap JavaScript modules in a tiny CommonJS loader when the open file uses
 * require(). The result is a single script the sandbox can execute.
 */
export const javascriptBundle = (project, active) => {
  if (!active || active.language !== 'javascript') return null;
  if (!/\brequire\s*\(/.test(active.code)) return null;
  const nodes = Array.isArray(project?.nodes) ? project.nodes : [];
  const modules = nodes.filter(
    (node) => node.kind === 'file' && node.language === 'javascript',
  );
  if (modules.length < 2) return null;
  const activePath = nodePath(nodes, active.id);
  const sources = {};
  modules.forEach((node) => {
    sources[nodePath(nodes, node.id)] = node.code;
  });
  if (!sources[activePath]) return null;

  return {
    code: `(function () {
  var __sources = ${JSON.stringify(sources)};
  var __cache = {};
  function __resolve(from, spec) {
    if (!spec || spec.charAt(0) !== '.') return null;
    var parts = from.split('/');
    parts.pop();
    spec.split('/').forEach(function (part) {
      if (!part || part === '.') return;
      if (part === '..') parts.pop();
      else parts.push(part);
    });
    var base = parts.join('/');
    var candidates = [base, base + '.js', base + '/index.js'];
    for (var i = 0; i < candidates.length; i += 1) {
      if (Object.prototype.hasOwnProperty.call(__sources, candidates[i])) {
        return candidates[i];
      }
    }
    return null;
  }
  function __load(id) {
    if (__cache[id]) return __cache[id].exports;
    if (!Object.prototype.hasOwnProperty.call(__sources, id)) {
      throw new Error('Cannot find module "' + id + '"');
    }
    var module = { exports: {} };
    __cache[id] = module;
    var fn = new Function('module', 'exports', 'require', __sources[id] + '\\n//# sourceURL=' + id);
    fn(module, module.exports, function (spec) {
      var target = __resolve(id, spec);
      if (!target) throw new Error('Cannot find module "' + spec + '" from ' + id);
      return __load(target);
    });
    return module.exports;
  }
  __load(${JSON.stringify(activePath)});
})();`,
    modules: Object.keys(sources),
  };
};

export const pythonProjectFiles = (project) => {
  const nodes = Array.isArray(project?.nodes) ? project.nodes : [];
  return nodes
    .filter(
      (node) =>
        node.kind === 'file' &&
        (node.language === 'python' || /\.py$/i.test(node.name)),
    )
    .map((node) => ({ path: nodePath(nodes, node.id), code: node.code }));
};

/* -------------------------------------------------------------------------- */
/* Project summaries and storage                                              */
/* -------------------------------------------------------------------------- */

export const projectSummary = (project) => ({
  id: project.id,
  name: project.name,
  template: project.template,
  fileCount: countFiles(project.nodes),
  byteSize: projectByteSize(project.nodes),
  createdAt: project.createdAt,
  updatedAt: project.updatedAt,
});

/** Copy a project with fresh node ids so it can be saved independently. */
export const cloneProject = (project, name = '') => {
  const source = project?.nodes || [];
  const idMap = new Map(source.map((node) => [node.id, makeId(node.kind)]));
  const nodes = source.map((node) => ({
    ...node,
    id: idMap.get(node.id),
    parentId: node.parentId ? idMap.get(node.parentId) || null : null,
  }));
  return normalizeProject(
    {
      ...project,
      id: makeId('project'),
      name: safeName(name, `${project?.name || 'Project'} copy`),
      nodes,
      activeId: idMap.get(project?.activeId),
      openIds: (project?.openIds || [])
        .map((id) => idMap.get(id))
        .filter(Boolean),
    },
    { name: `${project?.name || 'Project'} copy` },
  );
};

/**
 * Client-side mirror of the server limits. Running this before a cloud save
 * gives an immediate, specific message instead of a rejected request.
 */
export const projectProblems = (project) => {
  const nodes = Array.isArray(project?.nodes) ? project.nodes : [];
  if (!nodes.length) return 'A project needs at least one file.';
  if (nodes.length > IDE_LIMITS.nodes) {
    return `This project has ${nodes.length} items. The limit is ${IDE_LIMITS.nodes}.`;
  }
  const files = nodes.filter((node) => node.kind === 'file');
  if (!files.length) return 'A project needs at least one file.';
  if (files.length > IDE_LIMITS.files) {
    return `This project has ${files.length} files. The limit is ${IDE_LIMITS.files}.`;
  }
  const oversized = files.find(
    (file) =>
      (typeof TextEncoder !== 'undefined'
        ? new TextEncoder().encode(String(file.code || '')).length
        : String(file.code || '').length) > IDE_LIMITS.fileBytes,
  );
  if (oversized) {
    return `"${oversized.name}" is larger than ${formatBytes(IDE_LIMITS.fileBytes)}.`;
  }
  const byId = new Map(nodes.map((node) => [node.id, node]));
  for (const node of nodes) {
    let depth = 0;
    let current = node;
    const seen = new Set([node.id]);
    while (current?.parentId) {
      const parent = byId.get(current.parentId);
      if (!parent || seen.has(parent.id)) return 'The folder tree contains a loop.';
      seen.add(parent.id);
      depth += 1;
      if (depth > IDE_LIMITS.depth) {
        return `Folders can be nested at most ${IDE_LIMITS.depth} levels deep.`;
      }
      current = parent;
    }
  }
  if (projectByteSize(nodes) > IDE_LIMITS.projectBytes) {
    return `This project is larger than ${formatBytes(IDE_LIMITS.projectBytes)}.`;
  }
  return null;
};

const readJson = (key, fallback) => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
};

export const loadLocalProjects = () => {
  const saved = readJson(PROJECT_STORAGE_KEY, null);
  let projects = Array.isArray(saved)
    ? saved.map((project) => normalizeProject(project))
    : [];
  if (!projects.length) {
    const legacy = readJson(LEGACY_WORKSPACE_KEY, null);
    if (Array.isArray(legacy?.files) && legacy.files.length) {
      projects = [
        normalizeProject({
          id: makeId('project'),
          name: 'My workspace',
          template: 'imported',
          nodes: legacyFilesToNodes(legacy.files),
          activeId: legacy.activeId,
        }),
      ];
    }
  }
  const byId = new Map();
  projects.forEach((project) => byId.set(project.id, project));
  return [...byId.values()];
};

export const saveLocalProjects = (projects) => {
  try {
    localStorage.setItem(
      PROJECT_STORAGE_KEY,
      JSON.stringify((projects || []).map((project) => normalizeProject(project))),
    );
    return true;
  } catch {
    return false;
  }
};

export const saveLocalProject = (project, projects = []) => {
  const next = [...projects.filter((item) => item.id !== project.id), project];
  return saveLocalProjects(next);
};

export const removeLocalProject = (id, projects = []) =>
  saveLocalProjects(projects.filter((project) => project.id !== id));

export const readActiveProjectId = () => {
  try {
    return localStorage.getItem(ACTIVE_PROJECT_KEY) || '';
  } catch {
    return '';
  }
};

export const writeActiveProjectId = (id) => {
  try {
    if (id) localStorage.setItem(ACTIVE_PROJECT_KEY, id);
    else localStorage.removeItem(ACTIVE_PROJECT_KEY);
  } catch {
    /* storage unavailable */
  }
};

const PROJECT_UI_KEY = 'tweack-ide-project-ui-v1';

export const readProjectUiState = (projectId) => {
  if (!projectId) return null;
  const saved = readJson(PROJECT_UI_KEY, {});
  const value = saved && typeof saved === 'object' ? saved[projectId] : null;
  return value && typeof value === 'object' ? value : null;
};

export const writeProjectUiState = (projectId, state) => {
  if (!projectId) return;
  try {
    const saved = readJson(PROJECT_UI_KEY, {});
    const next =
      saved && typeof saved === 'object' && !Array.isArray(saved) ? saved : {};
    next[projectId] = {
      activeId: state?.activeId || null,
      openIds: Array.isArray(state?.openIds) ? state.openIds.slice(0, 8) : [],
    };
    const keys = Object.keys(next);
    if (keys.length > 80) delete next[keys[0]];
    localStorage.setItem(PROJECT_UI_KEY, JSON.stringify(next));
  } catch {
    /* storage unavailable */
  }
};

export const importedMarkerKey = (userId) => `tweack-ide-imported-v1:${userId}`;

export const readImportedIds = (userId) => {
  if (!userId) return new Set();
  const value = readJson(importedMarkerKey(userId), []);
  return new Set(Array.isArray(value) ? value : []);
};

export const rememberImportedIds = (userId, ids) => {
  if (!userId) return;
  try {
    const all = readImportedIds(userId);
    ids.forEach((id) => all.add(id));
    localStorage.setItem(importedMarkerKey(userId), JSON.stringify([...all]));
  } catch {
    /* storage unavailable */
  }
};

export const localProjectCount = () => loadLocalProjects().length;

/* -------------------------------------------------------------------------- */
/* JSON and file import/export                                                */
/* -------------------------------------------------------------------------- */

const serializeProject = (project) => ({
  format: PROJECT_FORMAT,
  version: PROJECT_VERSION,
  exportedAt: timestamp(),
  project: {
    name: project.name,
    template: project.template,
    createdAt: project.createdAt,
    updatedAt: project.updatedAt,
    nodes: project.nodes.map((node) => ({
      id: node.id,
      kind: node.kind,
      name: node.name,
      parentId: node.parentId || null,
      ...(node.kind === 'file'
        ? { language: node.language, code: node.code }
        : {}),
    })),
    activeId: project.activeId,
    openIds: project.openIds,
  },
});

export const projectToJson = (project) =>
  JSON.stringify(serializeProject(project), null, 2);

export const projectFromJson = (text, fallbackName = 'Imported project') => {
  let parsed;
  try {
    parsed = JSON.parse(String(text || ''));
  } catch {
    throw new Error('That file is not valid JSON.');
  }
  const source =
    parsed && typeof parsed === 'object' && parsed.project ? parsed.project : parsed;
  if (!source || typeof source !== 'object') {
    throw new Error('That JSON file does not contain a project.');
  }
  if (!Array.isArray(source.nodes) && !Array.isArray(source.files)) {
    throw new Error('That JSON file has no files or folders to import.');
  }
  const project = normalizeProject(
    {
      ...source,
      name: source.name || fallbackName,
      template: source.template || 'imported',
    },
    { name: fallbackName },
  );
  const files = countFiles(project.nodes);
  if (!files) throw new Error('That project contains no files.');
  if (projectByteSize(project.nodes) > IDE_LIMITS.importBytes) {
    throw new Error(
      `That project is larger than ${formatBytes(IDE_LIMITS.importBytes)}. Split it before importing.`,
    );
  }
  return project;
};

const normalizeImportPath = (value) =>
  String(value || '')
    .replace(/\\/g, '/')
    .replace(/^\.?\//, '')
    .replace(/^\/+/, '')
    .split('/')
    .filter((part) => part && part !== '.')
    .join('/');

const isIgnoredImportPath = (path) => {
  const parts = path.split('/');
  if (parts.some((part) => IGNORED_SEGMENTS.has(part.toLowerCase()))) return true;
  const name = parts[parts.length - 1] || '';
  if (name === '.DS_Store' || name === 'Thumbs.db') return true;
  if (/^(package-lock\.json|yarn\.lock|pnpm-lock\.yaml|bun\.lockb)$/i.test(name)) return true;
  return false;
};

const isTextImportPath = (path) => {
  const name = path.split('/').pop() || '';
  if (!name) return false;
  const ext = name.includes('.') ? name.split('.').pop().toLowerCase() : '';
  if (BINARY_EXTENSIONS.has(ext)) return false;
  if (textExtensions.has(ext)) return true;
  if (!ext) {
    return /^(dockerfile|makefile|procfile|gemfile|rakefile|license|readme|changelog)$/i.test(
      name,
    );
  }
  return false;
};

const commonRoot = (paths) => {
  if (!paths.length || !paths.every((path) => path.includes('/'))) return '';
  const roots = new Set(paths.map((path) => path.split('/')[0]));
  return roots.size === 1 ? [...roots][0] : '';
};

const entriesFromFiles = (files, { stripRoot = false } = {}) => {
  const cleaned = (files || [])
    .map((file) => ({
      path: normalizeImportPath(file.path),
      content: typeof file.content === 'string' ? file.content : '',
    }))
    .filter((file) => file.path);

  const root = stripRoot ? commonRoot(cleaned.map((file) => file.path)) : '';
  const entries = [];
  let total = 0;
  let skipped = 0;

  cleaned.forEach((file) => {
    let path = file.path;
    if (root && path.startsWith(`${root}/`)) path = path.slice(root.length + 1);
    if (!path || isIgnoredImportPath(path) || !isTextImportPath(path)) {
      skipped += 1;
      return;
    }
    const bytes =
      typeof TextEncoder !== 'undefined'
        ? new TextEncoder().encode(file.content).length
        : file.content.length;
    if (bytes > IDE_LIMITS.fileBytes) {
      skipped += 1;
      return;
    }
    total += bytes;
    if (total > IDE_LIMITS.importBytes || entries.length >= IDE_LIMITS.importFiles) {
      throw new Error(
        `That import is too large. Keep it under ${formatBytes(
          IDE_LIMITS.importBytes,
        )} and ${IDE_LIMITS.importFiles} files.`,
      );
    }
    entries.push({
      path,
      language: languageFromName(path),
      code: file.content,
    });
  });

  if (!entries.length) {
    throw new Error(
      'No readable text files were found. Binary files, images and dependency folders are skipped.',
    );
  }
  return { entries, skipped };
};

export const projectFromFiles = (
  files,
  { name = 'Imported project', stripRoot = false } = {},
) => {
  const { entries, skipped } = entriesFromFiles(files, { stripRoot });
  const baseName = safeName(name, 'Imported project');
  const project = normalizeProject(
    {
      id: makeId('project'),
      name: baseName,
      template: 'imported',
      nodes: buildNodesFromEntries(entries),
    },
    { name: baseName, language: 'text' },
  );
  return { project, skipped };
};

export const importProjectZip = async (file, name = '') => {
  const { default: JSZip } = await import('jszip');
  const zip = await JSZip.loadAsync(file);
  const entries = Object.values(zip.files).filter((entry) => !entry.dir);
  const files = [];
  for (const entry of entries) {
    if (isIgnoredImportPath(entry.name) || !isTextImportPath(entry.name)) continue;
    const declaredSize = entry?._data?.uncompressedSize;
    if (declaredSize && declaredSize > IDE_LIMITS.fileBytes) continue;
    const content = await entry.async('string');
    files.push({ path: entry.name, content });
  }
  const fallback = String(file.name || 'Imported project')
    .replace(/\.zip$/i, '')
    .replace(/[-_]+/g, ' ')
    .trim();
  return projectFromFiles(files, {
    name: name || fallback || 'Imported project',
    stripRoot: true,
  });
};

export const projectZipBlob = async (project) => {
  const { default: JSZip } = await import('jszip');
  const zip = new JSZip();
  const folders = new Set();
  project.nodes
    .filter((node) => node.kind === 'folder')
    .forEach((node) => {
      const path = nodePath(project.nodes, node.id);
      folders.add(path);
      zip.folder(path);
    });
  project.nodes
    .filter((node) => node.kind === 'file')
    .forEach((node) => {
      zip.file(nodePath(project.nodes, node.id), node.code);
    });
  return zip.generateAsync({ type: 'blob', compression: 'DEFLATE' });
};

export const downloadBlob = (blob, filename) => {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
};

export const safeFileStem = (name) =>
  String(name || 'project')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60) || 'project';

export const downloadProjectJson = (project) => {
  downloadBlob(
    new Blob([projectToJson(project)], { type: 'application/json' }),
    `${safeFileStem(project.name)}.ide.json`,
  );
};

export const downloadProjectZip = async (project) => {
  const blob = await projectZipBlob(project);
  downloadBlob(blob, `${safeFileStem(project.name)}.zip`);
};

export const downloadNode = (project, node) => {
  const path = nodePath(project.nodes, node.id);
  downloadBlob(
    new Blob([node.code], { type: 'text/plain;charset=utf-8' }),
    node.name,
  );
  return path;
};
