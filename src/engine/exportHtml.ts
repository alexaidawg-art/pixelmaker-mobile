import { slugify } from "../lib/ids";
import type { Project } from "../types";
import runtimeRaw from "./runtime.js?raw";

export function exportGameHtml(project: Project): string {
  const title = escapeHtml(project.name || "PixelMaker Game");
  const runtime = runtimeRaw.replace(/export function /g, "function ").replace(/export \{[^}]+\};?/g, "");
  const data = JSON.stringify(project);
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8"/>
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover"/>
<title>${title}</title>
<style>
  html,body{margin:0;height:100%;background:#0b0912;color:#fff1e8;font-family:ui-sans-serif,system-ui,sans-serif;overflow:hidden}
  #wrap{height:100dvh;display:flex;flex-direction:column}
  #hud{display:flex;gap:12px;justify-content:space-between;padding:8px 12px;background:#161226;font:12px/1.2 monospace;min-height:36px;align-items:center}
  #stage{flex:1;position:relative;min-height:0}
  canvas{display:block;width:100%;height:100%;image-rendering:pixelated;touch-action:none;background:#000}
  #pad{display:flex;justify-content:space-between;align-items:flex-end;padding:8px 12px calc(10px + env(safe-area-inset-bottom));gap:12px;background:#120e1c}
  .cluster{display:grid;grid-template-columns:repeat(3,48px);grid-template-rows:repeat(3,48px);gap:6px}
  .cluster button,.ab button,#restart{min-width:44px;min-height:44px;border:0;border-radius:10px;background:#2a2340;color:#fff;font-weight:700;touch-action:none}
  .cluster button:active,.ab button:active{background:#ff6b9d}
  .ab{display:flex;gap:10px}
  .ab button{width:56px;height:56px;border-radius:50%;background:#3d2d68}
  #restart{padding:0 12px;background:#1f6f62}
  .spacer{visibility:hidden}
</style>
</head>
<body>
<div id="wrap">
  <div id="hud"><span id="hud-score">Score 0</span><span id="hud-hp">HP 0</span><span id="hud-gold">Gold 0</span><span id="hud-room"></span><button id="restart">Restart</button></div>
  <div id="stage"><canvas id="game"></canvas></div>
  <div id="pad">
    <div class="cluster">
      <span class="spacer"></span><button data-k="up">▲</button><span class="spacer"></span>
      <button data-k="left">◀</button><span class="spacer"></span><button data-k="right">▶</button>
      <span class="spacer"></span><button data-k="down">▼</button><span class="spacer"></span>
    </div>
    <div class="ab"><button data-k="b">B</button><button data-k="a">A</button></div>
  </div>
</div>
<script>
const PROJECT = ${data};
${runtime}
const canvas = document.getElementById("game");
const hud = {
  score: document.getElementById("hud-score"),
  hp: document.getElementById("hud-hp"),
  gold: document.getElementById("hud-gold"),
  room: document.getElementById("hud-room")
};
const game = createGameRuntime(PROJECT, canvas, {
  onHud: function(h){
    hud.score.textContent = "Score " + h.score;
    hud.hp.textContent = "HP " + h.hp;
    hud.gold.textContent = "Gold " + h.gold;
    hud.room.textContent = h.room + (h.won ? " — WIN" : "");
  }
});
function bindHold(btn, key){
  const down = function(e){ e.preventDefault(); const p={}; p[key]=true; game.setInput(p); };
  const up = function(e){ e.preventDefault(); const p={}; p[key]=false; game.setInput(p); };
  btn.addEventListener("pointerdown", down);
  btn.addEventListener("pointerup", up);
  btn.addEventListener("pointerleave", up);
  btn.addEventListener("pointercancel", up);
}
document.querySelectorAll("#pad [data-k]").forEach(function(btn){ bindHold(btn, btn.getAttribute("data-k")); });
document.getElementById("restart").addEventListener("click", function(){ game.restart(); game.start(); });
window.addEventListener("keydown", function(e){
  const map = { ArrowLeft:"left", ArrowRight:"right", ArrowUp:"up", ArrowDown:"down", KeyZ:"a", KeyX:"b", Space:"a" };
  const key = map[e.code];
  if(!key) return;
  e.preventDefault();
  const p={}; p[key]=true; game.setInput(p);
});
window.addEventListener("keyup", function(e){
  const map = { ArrowLeft:"left", ArrowRight:"right", ArrowUp:"up", ArrowDown:"down", KeyZ:"a", KeyX:"b", Space:"a" };
  const key = map[e.code];
  if(!key) return;
  const p={}; p[key]=false; game.setInput(p);
});
window.addEventListener("resize", function(){ game.resize(); });
game.start();
</script>
</body>
</html>`;
}

export function exportFileName(project: Project): string {
  return `${slugify(project.name)}.html`;
}

export function downloadHtml(project: Project): void {
  const html = exportGameHtml(project);
  const blob = new Blob([html], { type: "text/html" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = exportFileName(project);
  a.click();
  URL.revokeObjectURL(url);
}

export function htmlIsSelfContained(html: string): boolean {
  const lowered = html.toLowerCase();
  if (!lowered.includes("<!doctype html>")) return false;
  if (!html.includes("const PROJECT =")) return false;
  if (!html.includes("createGameRuntime")) return false;
  if (/https?:\/\//i.test(html)) return false;
  if (/<script[^>]+src=/i.test(html)) return false;
  if (/<link[^>]+href=/i.test(html)) return false;
  return true;
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]!);
}
