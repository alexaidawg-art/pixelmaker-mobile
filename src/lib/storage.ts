import type { Project, ProjectIndex } from "../types";

const KEY = "pixelmaker.mobile.v1";

export function loadIndex(): ProjectIndex {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return { currentId: null, projects: {} };
    const parsed = JSON.parse(raw) as ProjectIndex;
    if (!parsed || typeof parsed !== "object") return { currentId: null, projects: {} };
    return {
      currentId: parsed.currentId ?? null,
      projects: parsed.projects ?? {},
    };
  } catch {
    return { currentId: null, projects: {} };
  }
}

export function saveIndex(index: ProjectIndex): void {
  localStorage.setItem(KEY, JSON.stringify(index));
}

export function saveProject(project: Project, current = true): ProjectIndex {
  const index = loadIndex();
  index.projects[project.id] = project;
  if (current) index.currentId = project.id;
  saveIndex(index);
  return index;
}

export function deleteProject(id: string): ProjectIndex {
  const index = loadIndex();
  delete index.projects[id];
  if (index.currentId === id) {
    index.currentId = Object.keys(index.projects)[0] ?? null;
  }
  saveIndex(index);
  return index;
}

export function exportProjectJson(project: Project): string {
  return JSON.stringify(project, null, 2);
}

export function importProjectJson(raw: string): Project {
  const parsed = JSON.parse(raw) as Project;
  if (!parsed || !parsed.sprites || !parsed.objects || !parsed.rooms) {
    throw new Error("Invalid PixelMaker project JSON");
  }
  return parsed;
}
