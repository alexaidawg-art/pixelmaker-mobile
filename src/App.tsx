import { useEffect, useMemo, useState } from "react";
import { ObjectEditor } from "./components/ObjectEditor";
import { PlayMode } from "./components/PlayMode";
import { ProjectModal } from "./components/ProjectModal";
import { RoomEditor } from "./components/RoomEditor";
import { SoundEditor } from "./components/SoundEditor";
import { SpriteEditor } from "./components/SpriteEditor";
import { downloadHtml } from "./engine/exportHtml";
import { deleteProject, loadIndex, saveProject } from "./lib/storage";
import { createSkyHopper } from "./templates";
import type { Project } from "./types";

type Tab = "sprites" | "objects" | "rooms" | "sounds";

export default function App() {
  const [project, setProject] = useState<Project>(() => {
    const index = loadIndex();
    if (index.currentId && index.projects[index.currentId]) return index.projects[index.currentId];
    const starter = createSkyHopper();
    saveProject(starter);
    return starter;
  });
  const [tab, setTab] = useState<Tab>("sprites");
  const [playing, setPlaying] = useState(false);
  const [manager, setManager] = useState(false);
  const [indexTick, setIndexTick] = useState(0);

  useEffect(() => {
    const id = window.setTimeout(() => saveProject(project), 200);
    return () => window.clearTimeout(id);
  }, [project]);

  const projects = useMemo(() => Object.values(loadIndex().projects), [indexTick, project]);

  function load(next: Project) {
    saveProject(next);
    setProject(next);
    setIndexTick((n) => n + 1);
  }

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">PixelMaker</div>
        <div className="project-name">{project.name}</div>
        <div className="actions">
          <button data-testid="open-projects" onClick={() => setManager(true)}>
            Projects
          </button>
          <button data-testid="export-html" onClick={() => downloadHtml(project)}>
            Export
          </button>
          <button data-testid="play-game" onClick={() => setPlaying(true)}>
            Play
          </button>
        </div>
      </header>
      <nav className="nav">
        {(
          [
            ["sprites", "Sprites"],
            ["objects", "Objects"],
            ["rooms", "Rooms"],
            ["sounds", "Sounds"],
          ] as Array<[Tab, string]>
        ).map(([id, label]) => (
          <button key={id} data-testid={`tab-${id}`} className={tab === id ? "active" : ""} onClick={() => setTab(id)}>
            {label}
          </button>
        ))}
      </nav>
      <main className="main">
        {tab === "sprites" && <SpriteEditor project={project} onChange={setProject} />}
        {tab === "objects" && <ObjectEditor project={project} onChange={setProject} />}
        {tab === "rooms" && <RoomEditor project={project} onChange={setProject} />}
        {tab === "sounds" && <SoundEditor project={project} onChange={setProject} />}
      </main>
      {playing && <PlayMode project={project} onExit={() => setPlaying(false)} />}
      {manager && (
        <ProjectModal
          projects={projects}
          current={project}
          onClose={() => setManager(false)}
          onLoad={load}
          onDelete={(id) => {
            deleteProject(id);
            const index = loadIndex();
            const next = (index.currentId && index.projects[index.currentId]) || createSkyHopper();
            setProject(next);
            setIndexTick((n) => n + 1);
          }}
        />
      )}
      <a href="./privacy-policy.html" style={{ display: "none" }}>
        Privacy
      </a>
    </div>
  );
}
