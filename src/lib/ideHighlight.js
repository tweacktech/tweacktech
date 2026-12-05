/**
 * Lightweight, dependency-free syntax highlighting for the in-browser IDE.
 *
 * The editor renders a transparent <textarea> on top of a <pre> that contains
 * token spans, so the highlighted layer and the editable layer share one set of
 * font metrics and never fight over the caret. Tokenizing is line based and
 * regex driven, which keeps the IDE smooth even for large files.
 */

const KEYWORDS = {
  javascript: new Set([
    'const', 'let', 'var', 'function', 'return', 'if', 'else', 'for', 'while', 'do', 'new',
    'class', 'extends', 'super', 'import', 'from', 'export', 'default', 'async', 'await',
    'try', 'catch', 'finally', 'switch', 'case', 'break', 'continue', 'typeof', 'instanceof',
    'in', 'of', 'this', 'null', 'true', 'false', 'interface', 'type', 'enum', 'implements',
    'public', 'private', 'protected', 'readonly', 'abstract', 'namespace', 'satisfies', 'keyof',
    'declare', 'static', 'get', 'set',
  ]),
  typescript: new Set([
    'const', 'let', 'var', 'function', 'return', 'if', 'else', 'for', 'while', 'do', 'new',
    'class', 'extends', 'super', 'import', 'from', 'export', 'default', 'async', 'await',
    'try', 'catch', 'finally', 'switch', 'case', 'break', 'continue', 'typeof', 'instanceof',
    'in', 'of', 'this', 'null', 'true', 'false', 'interface', 'type', 'enum', 'implements',
    'public', 'private', 'protected', 'readonly', 'abstract', 'namespace', 'satisfies', 'keyof',
    'declare', 'static', 'get', 'set', 'string', 'number', 'boolean',
  ]),
  python: new Set([
    'def', 'return', 'if', 'elif', 'else', 'for', 'while', 'break', 'continue', 'pass', 'import',
    'from', 'as', 'class', 'try', 'except', 'finally', 'with', 'lambda', 'global', 'nonlocal',
    'raise', 'assert', 'del', 'in', 'is', 'and', 'or', 'not', 'None', 'True', 'False', 'async',
    'await', 'yield',
  ]),
  sql: new Set([
    'select', 'from', 'where', 'order', 'by', 'group', 'having', 'limit', 'offset', 'insert',
    'into', 'values', 'update', 'set', 'delete', 'create', 'table', 'join', 'left', 'right',
    'inner', 'outer', 'on', 'as', 'and', 'or', 'not', 'null', 'like', 'between', 'in', 'distinct',
    'union', 'all', 'exists', 'case', 'when', 'then', 'else', 'end', 'primary', 'key', 'foreign',
    'references', 'default', 'check', 'unique', 'index', 'view', 'drop', 'alter', 'add', 'column',
    'database', 'schema', 'begin', 'commit', 'rollback', 'if', 'while', 'return',
  ]),
  php: new Set([
    'function', 'public', 'private', 'protected', 'static', 'class', 'extends', 'implements',
    'interface', 'new', 'return', 'if', 'else', 'elseif', 'for', 'foreach', 'while', 'do', 'switch',
    'case', 'break', 'continue', 'try', 'catch', 'finally', 'namespace', 'use', 'from', 'echo', 'fn',
    'match', 'readonly', 'abstract', 'final', 'true', 'false', 'null',
  ]),
  go: new Set([
    'package', 'import', 'func', 'return', 'if', 'else', 'for', 'range', 'type', 'struct', 'interface',
    'map', 'chan', 'select', 'go', 'defer', 'var', 'const', 'string', 'int', 'bool', 'error',
  ]),
  bash: new Set([
    'if', 'then', 'else', 'elif', 'fi', 'for', 'while', 'until', 'do', 'done', 'case', 'esac', 'in',
    'function', 'select', 'time', 'echo', 'exit', 'return', 'local', 'export', 'readonly', 'declare',
    'shift', 'source', 'alias', 'true', 'false', 'break', 'continue', 'set', 'unset', 'shopt', 'builtin',
  ]),
  c: new Set([
    'include', 'int', 'char', 'void', 'long', 'short', 'float', 'double', 'signed', 'unsigned',
    'struct', 'union', 'enum', 'typedef', 'const', 'static', 'extern', 'register', 'volatile',
    'restrict', 'bool', '_Bool', 'size_t', 'sizeof',
  ]),
  cpp: new Set([
    'include', 'int', 'char', 'void', 'long', 'short', 'float', 'double', 'signed', 'unsigned',
    'struct', 'union', 'enum', 'typedef', 'const', 'static', 'extern', 'register', 'volatile',
    'restrict', 'bool', 'size_t', 'sizeof', 'template', 'typename', 'using', 'namespace', 'new', 'delete',
  ]),
  java: new Set([
    'public', 'private', 'protected', 'class', 'interface', 'enum', 'extends', 'implements', 'static',
    'final', 'void', 'int', 'long', 'double', 'float', 'boolean', 'char', 'byte', 'short', 'new',
    'return', 'if', 'else', 'for', 'while', 'do', 'switch', 'case', 'break', 'continue', 'try', 'catch',
    'finally', 'throw', 'throws', 'import', 'package', 'this', 'super', 'instanceof', 'abstract',
    'synchronized', 'volatile', 'transient', 'native', 'strictfp',
  ]),
  csharp: new Set([
    'using', 'namespace', 'class', 'struct', 'interface', 'enum', 'public', 'private', 'protected', 'internal',
    'static', 'readonly', 'const', 'virtual', 'override', 'new', 'sealed', 'abstract', 'base', 'event',
    'delegate', 'operator', 'unsafe', 'extern', 'async', 'await', 'partial', 'ref', 'in', 'out', 'where',
    'get', 'set', 'record', 'init',
  ]),
  ruby: new Set([
    'def', 'end', 'if', 'else', 'elsif', 'unless', 'while', 'until', 'for', 'in', 'do', 'then', 'and', 'or',
    'not', 'nil', 'true', 'false', 'self', 'class', 'module', 'require', 'return', 'break', 'next', 'begin',
    'rescue', 'ensure', 'raise', 'yield', 'async', 'await', 'case', 'when', 'lambda', 'attr_accessor',
  ]),
  rust: new Set([
    'fn', 'let', 'mut', 'pub', 'struct', 'enum', 'trait', 'impl', 'use', 'mod', 'crate', 'super', 'self', 'move',
    'ref', 'where', 'loop', 'match', 'if', 'else', 'for', 'in', 'return', 'async', 'await', 'unsafe', 'type',
    'dyn', 'const', 'static', 'extern', 'true', 'false', 'Some', 'None', 'Ok', 'Err', 'Self',
  ]),
};

const TOKEN_COLORS = {
  plain: '#d4d4d4',
  comment: '#6a9955',
  string: '#ce9178',
  number: '#b5cea8',
  keyword: '#569cd6',
  identifier: '#d4d4d4',
  tag: '#569cd6',
  property: '#9cdcfe',
  heading: '#4ec9b0',
};

// Scan: comment | string | number | identifier (keyword when known).
const SCAN_RE =
  /(\/\/[^\n]*|\/\*[\s\S]*?\*\/|#[^\n]*|--[^\n]*)|(`(?:[^`\\]|\\.)*`|"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*')|(\b0x[0-9a-fA-F_]+\b|\b\d+(?:\.\d+)?\b)|([A-Za-z_$][A-Za-z0-9_$]*)/g;

// A comment marker is only a comment when the language says so. Without this,
// CSS `#fff`, JavaScript `#private` and CSS `--brand` would swallow the rest of
// the line and hide code.
const LINE_COMMENT = {
  javascript: /^(\/\/|#)/,
  typescript: /^(\/\/|#)/,
  java: /^\/\//,
  csharp: /^\/\//,
  c: /^\/\//,
  cpp: /^\/\//,
  go: /^\/\//,
  rust: /^\/\//,
  php: /^(\/\/|#)/,
  python: /^#/,
  ruby: /^#/,
  bash: /^#/,
  yaml: /^#/,
  sql: /^--/,
};

const BLOCK_COMMENT_LANGUAGES = new Set([
  'javascript',
  'typescript',
  'java',
  'csharp',
  'c',
  'cpp',
  'go',
  'rust',
  'php',
  'css',
  'sql',
  'json',
]);

const allowsBlockComment = (language) => BLOCK_COMMENT_LANGUAGES.has(language);

const allowsComment = (language, raw) => {
  if (raw.startsWith('/*')) return allowsBlockComment(language);
  const pattern = LINE_COMMENT[language];
  return pattern ? pattern.test(raw) : false;
};

const TAG_RE = /(<!DOCTYPE[^>]*>|<\/?[A-Za-z][A-Za-z0-9-]*[^>]*>)/g;

const keywordSetFor = (language) => KEYWORDS[language] || KEYWORDS.javascript;

const withOffset = (tokens, offset) =>
  tokens.map((token) => ({
    ...token,
    start: token.start + offset,
    end: token.end + offset,
  }));

const tokenizeWithScan = (text, language, tokens, isJson, isCss, isMarkdown, baseOffset = 0) => {
  SCAN_RE.lastIndex = 0;
  let m;
  while ((m = SCAN_RE.exec(text)) !== null) {
    const start = baseOffset + m.index;
    const end = start + m[0].length;
    if (isMarkdown && /^#{1,6}\s/.test(m[0])) {
      tokens.push({ start, end, type: 'heading', text: m[0] });
      continue;
    }
    if (m[1]) {
      if (!allowsComment(language, m[0])) {
        // Not a comment in this language (for example a CSS hex colour), so
        // colour it as a number when it looks like one and otherwise resume
        // scanning after the marker so later words are still highlighted.
        if (isCss && /^#[0-9a-fA-F]{3,8}\b/.test(m[0])) {
          const hex = m[0].match(/^#[0-9a-fA-F]{3,8}\b/)[0];
          tokens.push({ start, end: start + hex.length, type: 'number', text: hex });
          SCAN_RE.lastIndex = m.index + hex.length;
        } else {
          SCAN_RE.lastIndex = m.index + 1;
        }
        continue;
      }
      tokens.push({ start, end, type: 'comment', text: m[0] });
    } else if (m[2]) {
      const isKey = isJson && /^\s*:/.test(text.slice(m.index + m[0].length));
      tokens.push({ start, end, type: isKey ? 'property' : 'string', text: m[0] });
    } else if (m[3]) {
      tokens.push({ start, end, type: 'number', text: m[0] });
    } else {
      const word = m[4];
      const isKey = isCss && /^\s*:/.test(text.slice(m.index + word.length));
      tokens.push({
        start,
        end: start + word.length,
        type: isKey ? 'property' : keywordSetFor(language).has(word.toLowerCase()) ? 'keyword' : 'identifier',
        text: word,
      });
    }
  }
};

/**
 * Split one source line into ordered tokens.
 * Returns [{ start, end, type, text }] with offsets relative to the line.
 */export const tokenizeLine = (line, language = 'javascript') => {
  const tokens = [];
  const text = String(line || '');
  const isMarkdown = language === 'markdown';
  const isHtml = language === 'html';
  const isCss = language === 'css';
  const isJson = language === 'json';

  if (isHtml) {
    const found = [];
    let m;
    TAG_RE.lastIndex = 0;
    while ((m = TAG_RE.exec(text)) !== null) {
      found.push({ start: m.index, end: m.index + m[0].length, type: 'tag', text: m[0] });
      if (m[0].length === 0) TAG_RE.lastIndex += 1;
    }
    let cursor = 0;
    for (const token of found) {
      if (token.start > cursor) {
        tokenizeWithScan(
          text.slice(cursor, token.start),
          language,
          tokens,
          isJson,
          isCss,
          isMarkdown,
          cursor,
        );
      }
      tokens.push(token);
      cursor = token.end;
    }
    if (cursor < text.length) {
      tokenizeWithScan(text.slice(cursor), language, tokens, isJson, isCss, isMarkdown, cursor);
    }
    return tokens;
  }

  tokenizeWithScan(text, language, tokens, isJson, isCss, isMarkdown);
  return tokens;
};

/**
 * Fill the gaps between tokens with plain segments so the highlighted overlay
 * reproduces the source exactly. Browsers only see what the overlay renders
 * (the textarea text is transparent), so dropping punctuation or whitespace
 * would visually delete code.
 */
export const segmentsFromTokens = (line, tokens) => {
  const text = String(line || '');
  const segments = [];
  let cursor = 0;
  tokens.forEach((token) => {
    if (token.start > cursor) {
      segments.push({
        start: cursor,
        end: token.start,
        type: 'plain',
        text: text.slice(cursor, token.start),
      });
    }
    if (token.end > token.start) {
      segments.push({
        start: Math.max(cursor, token.start),
        end: token.end,
        type: token.type,
        text: text.slice(token.start, token.end) || token.text,
      });
    }
    cursor = Math.max(cursor, token.end);
  });
  if (cursor < text.length) {
    segments.push({
      start: cursor,
      end: text.length,
      type: 'plain',
      text: text.slice(cursor),
    });
  }
  return segments;
};

/** Per-line, gap-free segments ready to render in the overlay. */
export const highlightSegments = (code, language = 'javascript') =>
  String(code || '')
    .split('\n')
    .map((line) => segmentsFromTokens(line, tokenizeLine(line, language)));

/**
 * Tokenize a whole source string into per-line token lists.
 */
export const highlightLines = (code, language = 'javascript') => {
  const source = String(code || '');
  const lines = source.split('\n');
  const result = [];
  let offset = 0;
  for (const line of lines) {
    result.push(withOffset(tokenizeLine(line, language), offset));
    offset += line.length + 1;
  }
  return result;
};

/** Pick the token color for a type. */
export const tokenColor = (type) => TOKEN_COLORS[type] || TOKEN_COLORS.identifier;

export const IDE_HIGHLIGHT = { KEYWORDS, TOKEN_COLORS, tokenColor };
export const highlight = { tokenizeLine, highlightLines, highlightSegments, tokenColor, IDE_HIGHLIGHT };
export default highlight;
