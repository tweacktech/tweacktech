/**
 * Cloud project calls for signed-in learners.
 *
 * The backend wraps every response as { success, timestamp, path, data }.
 * These helpers unwrap it and run the payload through the same normalisation
 * used for local projects, so the workspace never has to care where a project
 * came from.
 */
import { normalizeProject } from './ideProjects';

const unwrap = (response) => {
  const body = response?.data;
  return body && typeof body === 'object' && 'data' in body ? body.data : body;
};

export const normalizeCloudProject = (raw, fallback = {}) =>
  normalizeProject(
    {
      ...raw,
      activeId: fallback.activeId || raw?.activeId,
      openIds: fallback.openIds || raw?.openIds,
    },
    { name: fallback.name || raw?.name },
  );

export const listCloudProjects = async (api) => {
  const payload = unwrap(await api.get('/ide/projects')) || {};
  return {
    projects: Array.isArray(payload.projects)
      ? payload.projects
          .filter((project) => project && typeof project.id === 'string')
          .map((project) => ({
            id: project.id,
            name: String(project.name || 'Untitled project'),
            template: String(project.template || 'starter'),
            fileCount: Number(project.fileCount) || 0,
            byteSize: Number(project.byteSize) || 0,
            createdAt: project.createdAt,
            updatedAt: project.updatedAt,
          }))
      : [],
    limits: payload.limits && typeof payload.limits === 'object' ? payload.limits : {},
  };
};

export const getCloudProject = async (api, id) => {
  const payload = unwrap(await api.get(`/ide/projects/${encodeURIComponent(id)}`));
  if (!payload) throw new Error('That project could not be loaded.');
  return normalizeCloudProject(payload);
};

export const createCloudProject = async (api, project) => {
  const payload = unwrap(
    await api.post('/ide/projects', {
      name: project.name,
      template: project.template,
      nodes: project.nodes,
    }),
  );
  if (!payload?.id) throw new Error('The project was not created.');
  return normalizeCloudProject(payload, {
    name: project.name,
    activeId: project.activeId,
    openIds: project.openIds,
  });
};

export const updateCloudProject = async (api, id, project) => {
  const payload = unwrap(
    await api.patch(`/ide/projects/${encodeURIComponent(id)}`, {
      name: project.name,
      template: project.template,
      nodes: project.nodes,
    }),
  );
  return normalizeCloudProject(payload || project, {
    name: project.name,
    activeId: project.activeId,
    openIds: project.openIds,
  });
};

export const deleteCloudProject = async (api, id) => {
  unwrap(await api.delete(`/ide/projects/${encodeURIComponent(id)}`));
};

export const projectErrorMessage = (error, fallback = 'Cloud storage is unavailable.') => {
  const body = error?.response?.data;
  const message = body?.message ?? body?.error ?? error?.message;
  if (Array.isArray(message)) return message.join(' ');
  if (typeof message === 'string' && message.trim()) return message;
  if (!error?.response) return 'No connection to cloud storage. Check your network and retry.';
  return fallback;
};
