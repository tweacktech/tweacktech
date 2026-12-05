import { BadRequestException } from '@nestjs/common';

export const IDE_LIMITS = {
  projects: 5,
  projectsWhenLarge: 3,
  projectsWhenHuge: 2,
  quotaBytes: 1_000_000_000,
  nodes: 400,
  files: 300,
  depth: 10,
  fileBytes: 1_000_000,
  projectBytes: 20_000_000,
  nameLength: 80,
  templateLength: 32,
};

/**
 * Registered learners keep up to five projects (1 GB in total). Large
 * accounts are capped lower so one huge project cannot crowd out several
 * small ones and so the database JSON column stays workable.
 */
export const projectLimitFor = (totalBytes: number) => {
  if (totalBytes >= IDE_LIMITS.quotaBytes * 0.75) return IDE_LIMITS.projectsWhenHuge;
  if (totalBytes >= IDE_LIMITS.quotaBytes * 0.5) return IDE_LIMITS.projectsWhenLarge;
  return IDE_LIMITS.projects;
};

export type IdeNodeKind = 'file' | 'folder';

export interface IdeNode {
  id: string;
  kind: IdeNodeKind;
  name: string;
  parentId: string | null;
  language?: string;
  code?: string;
}

export interface ValidatedProject {
  name: string;
  template: string;
  nodes: IdeNode[];
  fileCount: number;
  byteSize: number;
}

const ID_PATTERN = /^[A-Za-z0-9_-]{1,64}$/;
const LANGUAGE_PATTERN = /^[a-z0-9-]{1,24}$/;
const TEMPLATE_PATTERN = /^[a-z0-9-]{1,32}$/;

const cleanName = (value: unknown, label: string) => {
  if (typeof value !== 'string') {
    throw new BadRequestException(`${label} must be text.`);
  }
  const name = value.trim();
  if (!name) throw new BadRequestException(`${label} cannot be empty.`);
  if (name.length > IDE_LIMITS.nameLength) {
    throw new BadRequestException(
      `${label} cannot be longer than ${IDE_LIMITS.nameLength} characters.`,
    );
  }
  if (/[\u0000-\u001f\u007f]/.test(name)) {
    throw new BadRequestException(`${label} contains unsupported characters.`);
  }
  if (/[\\/]/.test(name)) {
    throw new BadRequestException(`${label} cannot contain slashes.`);
  }
  if (name === '.' || name === '..') {
    throw new BadRequestException(`${label} is not a valid name.`);
  }
  if (name.endsWith('.')) {
    throw new BadRequestException(`${label} cannot end with a full stop.`);
  }
  return name;
};

/**
 * Validate and normalise the flat folder/file tree stored for a project.
 * Every rule here is also enforced in the browser, but the server is the
 * authority: a malformed payload must never reach the JSON column.
 */
export const validateNodes = (input: unknown): Omit<ValidatedProject, 'name' | 'template'> => {
  if (!Array.isArray(input) || !input.length) {
    throw new BadRequestException('A project needs at least one file.');
  }
  if (input.length > IDE_LIMITS.nodes) {
    throw new BadRequestException(
      `A project can contain at most ${IDE_LIMITS.nodes} files and folders.`,
    );
  }

  const nodes: IdeNode[] = [];
  const byId = new Map<string, IdeNode>();
  const seenSiblings = new Set<string>();
  let files = 0;

  input.forEach((raw, index) => {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
      throw new BadRequestException(`Item ${index + 1} is not a file or folder.`);
    }
    const item = raw as Record<string, unknown>;
    const id = typeof item.id === 'string' ? item.id.trim() : '';
    if (!ID_PATTERN.test(id)) {
      throw new BadRequestException(`Item ${index + 1} has an invalid id.`);
    }
    if (byId.has(id)) {
      throw new BadRequestException('Two items share the same id.');
    }
    const kind = item.kind === 'folder' ? 'folder' : 'file';
    const name = cleanName(item.name, kind === 'folder' ? 'Folder name' : 'File name');
    const parentId =
      item.parentId === null || item.parentId === undefined
        ? null
        : String(item.parentId).trim() || null;

    const siblingKey = `${parentId || 'root'}/${name.toLowerCase()}`;
    if (seenSiblings.has(siblingKey)) {
      throw new BadRequestException(`"${name}" already exists in that folder.`);
    }
    seenSiblings.add(siblingKey);

    if (kind === 'folder') {
      const node: IdeNode = { id, kind, name, parentId };
      nodes.push(node);
      byId.set(id, node);
      return;
    }

    const language =
      typeof item.language === 'string' ? item.language.trim().toLowerCase() : '';
    if (!LANGUAGE_PATTERN.test(language)) {
      throw new BadRequestException(`"${name}" has an invalid language.`);
    }
    const code = typeof item.code === 'string' ? item.code : '';
    const bytes = Buffer.byteLength(code, 'utf8');
    if (bytes > IDE_LIMITS.fileBytes) {
      throw new BadRequestException(
        `"${name}" is larger than ${Math.round(IDE_LIMITS.fileBytes / 1000)} KB.`,
      );
    }
    files += 1;
    if (files > IDE_LIMITS.files) {
      throw new BadRequestException(
        `A project can contain at most ${IDE_LIMITS.files} files.`,
      );
    }
    const node: IdeNode = { id, kind, name, parentId, language, code };
    nodes.push(node);
    byId.set(id, node);
  });

  if (!files) throw new BadRequestException('A project needs at least one file.');

  // Parents must exist, be folders, and form a short acyclic chain. Checking
  // the chain for every node catches both missing links and cycles.
  nodes.forEach((node) => {
    let current = node;
    const visited = new Set<string>([node.id]);
    let depth = 0;
    while (current.parentId) {
      const parent = byId.get(current.parentId);
      if (!parent) {
        throw new BadRequestException(`"${node.name}" is inside a missing folder.`);
      }
      if (parent.kind !== 'folder') {
        throw new BadRequestException(`"${node.name}" is inside a file.`);
      }
      if (visited.has(parent.id)) {
        throw new BadRequestException('Folders cannot contain themselves.');
      }
      visited.add(parent.id);
      depth += 1;
      if (depth > IDE_LIMITS.depth) {
        throw new BadRequestException(
          `Folders can be nested at most ${IDE_LIMITS.depth} levels deep.`,
        );
      }
      current = parent;
    }
  });

  const byteSize = Buffer.byteLength(JSON.stringify(nodes), 'utf8');
  if (byteSize > IDE_LIMITS.projectBytes) {
    throw new BadRequestException(
      `This project is larger than ${Math.round(IDE_LIMITS.projectBytes / 1000 / 1000 * 10) / 10} MB. Split it into two projects or remove large files.`,
    );
  }

  return { nodes, fileCount: files, byteSize };
};

export const validateProjectName = (value: unknown) => cleanName(value, 'Project name');

export const validateTemplate = (value: unknown) => {
  const template = typeof value === 'string' ? value.trim().toLowerCase() : '';
  if (!template) return 'starter';
  if (!TEMPLATE_PATTERN.test(template)) {
    throw new BadRequestException('That project template is not supported.');
  }
  return template;
};
