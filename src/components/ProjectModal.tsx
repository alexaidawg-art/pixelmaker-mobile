import { useRef } from "react";
import { exportProjectJson, importProjectJson } from "../lib/storage";
import { TEMPLATES, createBlankProject } from "../templates";
import type { Project } from "../types";

export function ProjectModal({
  projects,
  current,
  onClose,
  onLoad,
  onDelete,
}: {
  projects: Project[];
  current: Project;
  onClose: () => void;
  onLoad: (project: Project) => void;
  onDelete: (id: string) => void;
}) {
  const fileRef = useRef<HTMLInputElement>(null);

  function downloadJson() {
    const blob = new Blob([exportProjectJson(current)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${current.name.replace(/\s+/g, "-").toLowerCase()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="modal-backdrop" data-testid="project-modal">
      <div className="modal">
        <div className="row">
          <strong>Projects</strong>
          <button className="grow" onClick={onClose}>
            Close
          </button>
        </div>
        <div className="row">
          <button
            data-testid="new-blank"
            onClick={() => {
              onLoad(createBlankProject());
              onClose();
            }}
          >
            New Blank
          </button>
          <button
            data-testid="duplicate-project"
            onClick={() => {
              const copy = structuredClone(current);
              copy.id = `proj_${Math.random().toString(36).slice(2, 8)}`;
              copy.name = `${current.name} Copy`;
              onLoad(copy);
              onClose();
            }}
          >
            Duplicate
          </button>
          <button data-testid="export-json" onClick={downloadJson}>
            Export JSON
          </button>
          <button onClick={() => fileRef.current?.click()}>Import JSON</button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json"
            hidden
            onChange={async (e) => {
              const file = e.target.files?.[0];
              if (!file) return;
              const text = await file.text();
              onLoad(importProjectJson(text));
              onClose();
            }}
          />
        </div>
        <div className="list">
          {TEMPLATES.map((tpl) => (
            <button
              key={tpl.id}
              data-testid={`template-${tpl.id}`}
              onClick={() => {
                onLoad(tpl.create());
                onClose();
              }}
            >
              Load {tpl.name}
              <div className="muted">{tpl.blurb}</div>
            </button>
          ))}
        </div>
        <div className="list">
          {projects.map((p) => (
            <div className="row" key={p.id}>
              <button className="grow" onClick={() => { onLoad(p); onClose(); }}>
                {p.name}
              </button>
              <button data-testid={`delete-${p.id}`} onClick={() => onDelete(p.id)}>
                Delete
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
