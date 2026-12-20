import { useEffect, useRef, useState } from "react";
import { uid } from "../lib/ids";
import { clearRoom, createRoom, eraseAt, placeInstance } from "../lib/roomOps";
import type { Project, Room } from "../types";

export function RoomEditor({ project, onChange }: { project: Project; onChange: (p: Project) => void }) {
  const [roomId, setRoomId] = useState(project.startRoomId || project.rooms[0]?.id);
  const room = project.rooms.find((r) => r.id === roomId) ?? project.rooms[0];
  const [objectId, setObjectId] = useState(project.objects[0]?.id ?? "");
  const [erase, setErase] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const painting = useRef(false);

  useEffect(() => {
    if (!project.rooms.some((r) => r.id === roomId) && project.rooms[0]) setRoomId(project.rooms[0].id);
  }, [project.rooms, roomId]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !room) return;
    const parent = canvas.parentElement;
    const cssW = parent?.clientWidth || 320;
    const cssH = parent?.clientHeight || 240;
    canvas.width = cssW;
    canvas.height = cssH;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = room.bgColor;
    ctx.fillRect(0, 0, cssW, cssH);
    const scale = Math.min(cssW / (room.cols * room.gridSize), cssH / (room.rows * room.gridSize));
    ctx.save();
    ctx.scale(scale, scale);
    if (room.showGrid) {
      ctx.strokeStyle = "rgba(255,255,255,0.12)";
      for (let x = 0; x <= room.cols; x++) {
        ctx.beginPath();
        ctx.moveTo(x * room.gridSize, 0);
        ctx.lineTo(x * room.gridSize, room.rows * room.gridSize);
        ctx.stroke();
      }
      for (let y = 0; y <= room.rows; y++) {
        ctx.beginPath();
        ctx.moveTo(0, y * room.gridSize);
        ctx.lineTo(room.cols * room.gridSize, y * room.gridSize);
        ctx.stroke();
      }
    }
    for (const inst of room.instances) {
      const obj = project.objects.find((o) => o.id === inst.objectId);
      const spr = project.sprites.find((s) => s.id === obj?.spriteId);
      const px = inst.x * room.gridSize;
      const py = inst.y * room.gridSize;
      if (spr) {
        const frame = spr.frames[0];
        for (let y = 0; y < spr.height; y++) {
          for (let x = 0; x < spr.width; x++) {
            const color = frame.pixels[y * spr.width + x];
            if (!color) continue;
            ctx.fillStyle = color;
            ctx.fillRect(px + x, py + y, 1, 1);
          }
        }
      } else {
        ctx.fillStyle = "#ff77a8";
        ctx.fillRect(px, py, room.gridSize, room.gridSize);
      }
    }
    ctx.restore();
  }, [project, room]);

  if (!room) return <div className="panel">No rooms yet.</div>;

  function updateRoom(next: Room) {
    onChange({ ...project, rooms: project.rooms.map((r) => (r.id === next.id ? next : r)) });
  }

  function paint(clientX: number, clientY: number) {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const scale = Math.min(rect.width / (room.cols * room.gridSize), rect.height / (room.rows * room.gridSize));
    const x = Math.floor((clientX - rect.left) / scale / room.gridSize);
    const y = Math.floor((clientY - rect.top) / scale / room.gridSize);
    updateRoom(erase ? eraseAt(room, x, y) : placeInstance(room, objectId, x, y));
  }

  return (
    <div className="panel" data-testid="room-editor">
      <div className="row">
        <select data-testid="room-select" value={room.id} onChange={(e) => setRoomId(e.target.value)}>
          {project.rooms.map((r) => (
            <option key={r.id} value={r.id}>
              {r.name}
              {project.startRoomId === r.id ? " ★" : ""}
            </option>
          ))}
        </select>
        <button
          data-testid="add-room"
          onClick={() => {
            const next = createRoom(`Room ${project.rooms.length + 1}`, room.cols, room.rows, room.gridSize);
            onChange({ ...project, rooms: [...project.rooms, next] });
            setRoomId(next.id);
          }}
        >
          Add Room
        </button>
        <button
          data-testid="rename-room"
          onClick={() => {
            const name = prompt("Room name", room.name);
            if (name) updateRoom({ ...room, name });
          }}
        >
          Rename
        </button>
        <button data-testid="set-start-room" onClick={() => onChange({ ...project, startRoomId: room.id })}>
          Set Start
        </button>
      </div>
      <div className="row">
        {project.objects.map((o) => (
          <button
            key={o.id}
            data-testid={`brush-${o.name}`}
            className={!erase && objectId === o.id ? "active" : ""}
            onClick={() => {
              setErase(false);
              setObjectId(o.id);
            }}
          >
            {o.name}
          </button>
        ))}
        <button data-testid="room-erase" className={erase ? "active" : ""} onClick={() => setErase(true)}>
          Erase
        </button>
        <button data-testid="room-clear" onClick={() => updateRoom(clearRoom(room))}>
          Clear Room
        </button>
      </div>
      <div className="canvas-wrap room-canvas">
        <canvas
          ref={canvasRef}
          data-testid="room-canvas"
          onPointerDown={(e) => {
            painting.current = true;
            e.currentTarget.setPointerCapture(e.pointerId);
            paint(e.clientX, e.clientY);
          }}
          onPointerMove={(e) => {
            if (painting.current) paint(e.clientX, e.clientY);
          }}
          onPointerUp={() => {
            painting.current = false;
          }}
        />
      </div>
      <div className="grid-2">
        <label className="field">
          Grid size
          <input
            type="number"
            min={8}
            max={32}
            value={room.gridSize}
            onChange={(e) => updateRoom({ ...room, gridSize: Number(e.target.value) || 16 })}
          />
        </label>
        <label className="field">
          Background
          <input type="color" value={room.bgColor} onChange={(e) => updateRoom({ ...room, bgColor: e.target.value })} />
        </label>
        <label className="row">
          <input
            type="checkbox"
            checked={room.cameraFollow}
            onChange={(e) => updateRoom({ ...room, cameraFollow: e.target.checked })}
          />
          Camera follow
        </label>
        <label className="row">
          <input type="checkbox" checked={room.showGrid} onChange={(e) => updateRoom({ ...room, showGrid: e.target.checked })} />
          Grid overlay
        </label>
      </div>
    </div>
  );
}
