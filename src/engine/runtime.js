/* PixelMaker Mobile Canvas 2D runtime. Shared by Play Mode and HTML5 export. */

export function createGameRuntime(project, canvas, options = {}) {
  const opts = {
    onHud: options.onHud || (() => {}),
    onMessage: options.onMessage || (() => {}),
    onWin: options.onWin || (() => {}),
    headless: !!options.headless,
    playSound: options.playSound || defaultPlaySound,
  };

  const input = {
    left: false,
    right: false,
    up: false,
    down: false,
    a: false,
    b: false,
    aPressed: false,
    bPressed: false,
    tap: null,
  };

  const state = {
    roomId: project.startRoomId || project.rooms[0]?.id,
    instances: [],
    vars: { score: 0, hp: 3, gold: 0, ...(project.variables || {}) },
    cameraX: 0,
    cameraY: 0,
    message: "",
    messageTimer: 0,
    won: false,
    time: 0,
    selectedId: null,
    tapWorld: null,
    keys: {},
  };

  let raf = 0;
  let last = 0;
  let running = false;
  const spriteCache = new Map();

  function roomById(id) {
    return project.rooms.find((r) => r.id === id) || project.rooms[0];
  }

  function objectById(id) {
    return project.objects.find((o) => o.id === id);
  }

  function spriteById(id) {
    return project.sprites.find((s) => s.id === id);
  }

  function soundById(id) {
    return (project.sounds || []).find((s) => s.id === id);
  }

  function currentRoom() {
    return roomById(state.roomId);
  }

  function spriteSize(obj) {
    const spr = obj?.spriteId ? spriteById(obj.spriteId) : null;
    return spr ? spr.width : currentRoom()?.gridSize || 16;
  }

  function makeInstance(objectId, gx, gy, room) {
    const obj = objectById(objectId);
    const size = spriteSize(obj);
    return {
      id: `live_${Math.random().toString(36).slice(2, 9)}`,
      objectId,
      x: gx * room.gridSize,
      y: gy * room.gridSize,
      vx: 0,
      vy: 0,
      hp: obj?.hp ?? 1,
      grounded: false,
      facing: 1,
      patrolDir: 1,
      selected: false,
      targetX: null,
      targetY: null,
      alive: true,
      created: false,
      timers: {},
      varArmed: {},
      anim: 0,
      w: size,
      h: size,
      hurtTimer: 0,
    };
  }

  function loadRoom(id) {
    const room = roomById(id);
    if (!room) return;
    state.roomId = room.id;
    state.instances = room.instances.map((inst) => makeInstance(inst.objectId, inst.x, inst.y, room));
    state.cameraX = 0;
    state.cameraY = 0;
    state.selectedId = null;
    for (const inst of state.instances) fireEvent(inst, "On Create");
  }

  function aabb(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }

  function solids() {
    return state.instances.filter((inst) => inst.alive && objectById(inst.objectId)?.solid);
  }

  function fireEvent(inst, event, extra = {}) {
    if (!inst.alive) return;
    const obj = objectById(inst.objectId);
    if (!obj) return;
    for (const rule of obj.rules || []) {
      if (rule.event !== event) continue;
      if (event === "On Collide With" && rule.targetObjectId && rule.targetObjectId !== extra.otherObjectId) continue;
      if (event === "Every N Seconds") {
        const n = Math.max(0.2, rule.seconds || 1);
        const key = rule.id;
        inst.timers[key] = (inst.timers[key] || 0) + (extra.dt || 0);
        if (inst.timers[key] < n) continue;
        inst.timers[key] = 0;
      }
      if (event === "When Variable >= Value") {
        const name = rule.variable || "score";
        const need = rule.value ?? 1;
        const ok = (state.vars[name] || 0) >= need;
        if (!ok) {
          inst.varArmed[rule.id] = true;
          continue;
        }
        if (inst.varArmed[rule.id] === false) continue;
        inst.varArmed[rule.id] = false;
      }
      for (const action of rule.actions || []) runAction(inst, action, extra);
    }
  }

  function runAction(inst, action, extra) {
    const obj = objectById(inst.objectId);
    switch (action.type) {
      case "Move / Set Velocity": {
        const speed = obj?.speed || 80;
        let dx = 0;
        let dy = 0;
        if (input.left) dx -= 1;
        if (input.right) dx += 1;
        if (input.up) dy -= 1;
        if (input.down) dy += 1;
        if (dx || dy) {
          const len = Math.hypot(dx, dy) || 1;
          inst.vx = (dx / len) * (action.vx ?? speed);
          if (obj?.behavior === "Platformer Hero") inst.vy = inst.vy;
          else inst.vy = (dy / len) * (action.vy ?? speed);
          if (dx) inst.facing = dx > 0 ? 1 : -1;
        } else if (action.vx != null || action.vy != null) {
          if (action.vx != null) inst.vx = action.vx;
          if (action.vy != null) inst.vy = action.vy;
        } else if (obj?.behavior !== "Platformer Hero") {
          inst.vx = 0;
          inst.vy = 0;
        } else {
          inst.vx = 0;
        }
        break;
      }
      case "Jump": {
        if (obj?.behavior === "Platformer Hero" && !inst.grounded) break;
        inst.vy = -(obj?.jumpForce || 220);
        inst.grounded = false;
        break;
      }
      case "Move Toward Tap": {
        if (state.tapWorld) {
          inst.targetX = state.tapWorld.x;
          inst.targetY = state.tapWorld.y;
        }
        break;
      }
      case "Spawn": {
        const room = currentRoom();
        if (!action.objectId || !room) break;
        const gx = Math.round(inst.x / room.gridSize);
        const gy = Math.round(inst.y / room.gridSize);
        const spawned = makeInstance(action.objectId, gx, gy, room);
        spawned.x = inst.x;
        spawned.y = inst.y;
        state.instances.push(spawned);
        fireEvent(spawned, "On Create");
        break;
      }
      case "Destroy Self":
        inst.alive = false;
        break;
      case "Destroy Other":
        if (extra.other) extra.other.alive = false;
        break;
      case "Change/Set Variable": {
        const name = action.variable || "score";
        const value = action.value ?? 1;
        if (action.mode === "set") state.vars[name] = value;
        else state.vars[name] = (state.vars[name] || 0) + value;
        if (name === "hp") state.vars.hp = state.vars[name];
        break;
      }
      case "Play SFX": {
        const snd = action.soundId ? soundById(action.soundId) : null;
        if (snd) opts.playSound(snd);
        break;
      }
      case "Show Message":
        state.message = action.message || "";
        state.messageTimer = 2.4;
        opts.onMessage(state.message);
        break;
      case "Patrol Reverse":
        inst.patrolDir *= -1;
        inst.facing = inst.patrolDir;
        break;
      case "Next Room": {
        const idx = project.rooms.findIndex((r) => r.id === state.roomId);
        const next = project.rooms[idx + 1];
        if (next) loadRoom(next.id);
        else win();
        break;
      }
      case "Restart Room":
        loadRoom(state.roomId);
        break;
      case "Win Game":
        win();
        break;
      default:
        break;
    }
  }

  function win() {
    state.won = true;
    state.message = "You win!";
    state.messageTimer = 99;
    opts.onWin();
  }

  function applyPreset(inst, dt) {
    const obj = objectById(inst.objectId);
    if (!obj || !inst.alive) return;
    if (obj.behavior === "Platformer Hero") {
      inst.vy += (obj.gravity || 700) * dt;
      if (!input.left && !input.right) inst.vx *= 0.7;
    }
    if (obj.behavior === "Top-Down Hero") {
      if (!input.left && !input.right && !input.up && !input.down) {
        inst.vx = 0;
        inst.vy = 0;
      }
    }
    if (obj.behavior === "Patrol Enemy") {
      inst.vx = (obj.speed || 40) * inst.patrolDir;
      inst.facing = inst.patrolDir;
      if (obj.gravity) inst.vy += obj.gravity * dt;
    }
    if (obj.behavior === "RTS Unit") {
      if (inst.targetX != null && inst.targetY != null) {
        const cx = inst.x + inst.w / 2;
        const cy = inst.y + inst.h / 2;
        const dx = inst.targetX - cx;
        const dy = inst.targetY - cy;
        const dist = Math.hypot(dx, dy);
        if (dist < 4) {
          inst.vx = 0;
          inst.vy = 0;
          inst.targetX = null;
          inst.targetY = null;
        } else {
          const spd = obj.speed || 70;
          inst.vx = (dx / dist) * spd;
          inst.vy = (dy / dist) * spd;
        }
      }
    }
    if (obj.behavior === "Collectible" || obj.behavior === "Goal/Portal" || obj.behavior === "Solid Wall") {
      inst.vx = 0;
      inst.vy = 0;
    }
  }

  function moveAndCollide(inst, dt) {
    const obj = objectById(inst.objectId);
    if (!obj || obj.solid) return;
    const room = currentRoom();
    const maxX = room.cols * room.gridSize - inst.w;
    const maxY = room.rows * room.gridSize - inst.h;

    inst.x += inst.vx * dt;
    for (const other of solids()) {
      if (other.id === inst.id) continue;
      if (!aabb(inst, other)) continue;
      if (inst.vx > 0) inst.x = other.x - inst.w;
      else if (inst.vx < 0) inst.x = other.x + other.w;
      inst.vx = 0;
      if (obj.behavior === "Patrol Enemy") {
        inst.patrolDir *= -1;
        inst.facing = inst.patrolDir;
      }
    }
    inst.x = Math.max(0, Math.min(maxX, inst.x));
    if ((inst.x <= 0 || inst.x >= maxX) && obj.behavior === "Patrol Enemy") {
      inst.patrolDir *= -1;
      inst.facing = inst.patrolDir;
    }

    inst.y += inst.vy * dt;
    inst.grounded = false;
    for (const other of solids()) {
      if (other.id === inst.id) continue;
      if (!aabb(inst, other)) continue;
      if (inst.vy > 0) {
        inst.y = other.y - inst.h;
        inst.grounded = true;
      } else if (inst.vy < 0) {
        inst.y = other.y + other.h;
      }
      inst.vy = 0;
    }
    if (inst.y >= maxY) {
      inst.y = maxY;
      inst.vy = 0;
      inst.grounded = true;
    }
    inst.y = Math.max(0, inst.y);
  }

  function handleCollisions() {
    const live = state.instances.filter((i) => i.alive);
    for (let i = 0; i < live.length; i++) {
      for (let j = i + 1; j < live.length; j++) {
        const a = live[i];
        const b = live[j];
        if (!a.alive || !b.alive) continue;
        if (!aabb(a, b)) continue;
        fireEvent(a, "On Collide With", { other: b, otherObjectId: b.objectId });
        fireEvent(b, "On Collide With", { other: a, otherObjectId: a.objectId });
      }
    }
  }

  function followCamera() {
    const room = currentRoom();
    if (!canvas || !room?.cameraFollow) {
      state.cameraX = 0;
      state.cameraY = 0;
      return;
    }
    const hero =
      state.instances.find((i) => i.alive && objectById(i.objectId)?.behavior === "Platformer Hero") ||
      state.instances.find((i) => i.alive && objectById(i.objectId)?.behavior === "Top-Down Hero") ||
      state.instances.find((i) => i.alive && i.selected);
    if (!hero) return;
    const viewW = canvas.width;
    const viewH = canvas.height;
    const worldW = room.cols * room.gridSize;
    const worldH = room.rows * room.gridSize;
    state.cameraX = Math.max(0, Math.min(worldW - viewW, hero.x + hero.w / 2 - viewW / 2));
    state.cameraY = Math.max(0, Math.min(worldH - viewH, hero.y + hero.h / 2 - viewH / 2));
    if (worldW <= viewW) state.cameraX = 0;
    if (worldH <= viewH) state.cameraY = 0;
  }

  function drawSprite(ctx, spr, frameIndex, x, y, facing) {
    if (!spr) return;
    const frame = spr.frames[frameIndex % spr.frames.length];
    if (!frame) return;
    ctx.save();
    if (facing < 0) {
      ctx.translate(x + spr.width, y);
      ctx.scale(-1, 1);
      x = 0;
      y = 0;
    }
    for (let py = 0; py < spr.height; py++) {
      for (let px = 0; px < spr.width; px++) {
        const color = frame.pixels[py * spr.width + px];
        if (!color) continue;
        ctx.fillStyle = color;
        ctx.fillRect(x + px, y + py, 1, 1);
      }
    }
    ctx.restore();
  }

  function render() {
    if (!canvas || opts.headless) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;
    const room = currentRoom();
    ctx.fillStyle = room?.bgColor || "#000";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    const worldW = (room?.cols || 1) * (room?.gridSize || 16);
    const worldH = (room?.rows || 1) * (room?.gridSize || 16);
    const fit = Math.min(canvas.width / worldW, canvas.height / worldH);
    const scale = fit >= 1 ? Math.max(1, Math.floor(fit)) : 1;
    const offsetX = Math.floor((canvas.width - worldW * scale) / 2);
    const offsetY = Math.floor((canvas.height - worldH * scale) / 2);
    ctx.save();
    ctx.translate(Math.max(0, offsetX), Math.max(0, offsetY));
    ctx.scale(scale, scale);
    ctx.translate(-Math.round(state.cameraX), -Math.round(state.cameraY));
    for (const inst of state.instances) {
      if (!inst.alive) continue;
      const obj = objectById(inst.objectId);
      const spr = obj?.spriteId ? spriteById(obj.spriteId) : null;
      if (spr) {
        const fps = spr.fps || 6;
        const frame = Math.floor(state.time * fps) % spr.frames.length;
        drawSprite(ctx, spr, frame, Math.round(inst.x), Math.round(inst.y), inst.facing);
      } else {
        ctx.fillStyle = obj?.solid ? "#5f574f" : "#ff77a8";
        ctx.fillRect(inst.x, inst.y, inst.w, inst.h);
      }
      if (inst.selected) {
        ctx.strokeStyle = "#ffec27";
        ctx.strokeRect(inst.x - 1, inst.y - 1, inst.w + 2, inst.h + 2);
      }
    }
    ctx.restore();
    if (state.message && state.messageTimer > 0) {
      ctx.fillStyle = "rgba(0,0,0,0.7)";
      ctx.fillRect(8, canvas.height - 36, canvas.width - 16, 28);
      ctx.fillStyle = "#fff1e8";
      ctx.font = "12px monospace";
      ctx.fillText(state.message.slice(0, 48), 16, canvas.height - 18);
    }
  }

  function emitHud() {
    const room = currentRoom();
    opts.onHud({
      score: state.vars.score || 0,
      hp: state.vars.hp || 0,
      gold: state.vars.gold || 0,
      room: room?.name || "",
      won: state.won,
      message: state.message,
    });
  }

  function handleTap(worldX, worldY) {
    state.tapWorld = { x: worldX, y: worldY };
    const hit = [...state.instances].reverse().find((inst) => {
      if (!inst.alive) return false;
      return worldX >= inst.x && worldX <= inst.x + inst.w && worldY >= inst.y && worldY <= inst.y + inst.h;
    });
    if (hit) {
      const obj = objectById(hit.objectId);
      if (obj?.behavior === "RTS Unit") {
        for (const inst of state.instances) inst.selected = false;
        hit.selected = true;
        state.selectedId = hit.id;
      }
      fireEvent(hit, "On Tap Object", { tap: state.tapWorld });
    }
    const tappedUnit = hit && objectById(hit.objectId)?.behavior === "RTS Unit";
    if (!tappedUnit) {
      const selected = state.instances.filter((i) => i.alive && i.selected);
      if (selected.length) {
        for (const inst of selected) {
          inst.targetX = worldX;
          inst.targetY = worldY;
          fireEvent(inst, "On Tap Canvas", { tap: state.tapWorld });
        }
      }
    }
    for (const inst of state.instances) {
      if (!inst.alive) continue;
      const obj = objectById(inst.objectId);
      if (obj?.behavior !== "RTS Unit") fireEvent(inst, "On Tap Canvas", { tap: state.tapWorld });
    }
  }

  function step(dt) {
    if (state.won) {
      render();
      emitHud();
      return;
    }
    state.time += dt;
    if (state.messageTimer > 0) state.messageTimer -= dt;
    if (state.messageTimer <= 0) state.message = "";

    for (const inst of state.instances) {
      if (!inst.alive) continue;
      fireEvent(inst, "Every N Seconds", { dt });
      fireEvent(inst, "When Variable >= Value");
      fireEvent(inst, "On Step", { dt });
      if (input.left || input.right || input.up || input.down) fireEvent(inst, "On D-Pad / Move");
      applyPreset(inst, dt);
    }
    if (input.aPressed) {
      for (const inst of state.instances) if (inst.alive) fireEvent(inst, "On Action A");
      input.aPressed = false;
    }
    if (input.bPressed) {
      for (const inst of state.instances) if (inst.alive) fireEvent(inst, "On Action B");
      input.bPressed = false;
    }
    if (input.tap) {
      handleTap(input.tap.x, input.tap.y);
      input.tap = null;
    }

    for (const inst of state.instances) {
      if (inst.alive) moveAndCollide(inst, dt);
    }
    handleCollisions();
    state.instances = state.instances.filter((i) => i.alive);
    followCamera();
    render();
    emitHud();
  }

  function loop(ts) {
    if (!running) return;
    if (!last) last = ts;
    const dt = Math.min(0.05, (ts - last) / 1000);
    last = ts;
    step(dt);
    raf = requestAnimationFrame(loop);
  }

  function resize() {
    if (!canvas) return;
    const parent = canvas.parentElement;
    const w = Math.max(160, parent?.clientWidth || 320);
    const h = Math.max(120, parent?.clientHeight || 240);
    canvas.width = w;
    canvas.height = h;
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
  }

  function canvasToWorld(clientX, clientY) {
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const sx = canvas.width / rect.width;
    const sy = canvas.height / rect.height;
    const room = currentRoom();
    const worldW = (room?.cols || 1) * (room?.gridSize || 16);
    const worldH = (room?.rows || 1) * (room?.gridSize || 16);
    const fit = Math.min(canvas.width / worldW, canvas.height / worldH);
    const scale = fit >= 1 ? Math.max(1, Math.floor(fit)) : 1;
    const offsetX = Math.max(0, Math.floor((canvas.width - worldW * scale) / 2));
    const offsetY = Math.max(0, Math.floor((canvas.height - worldH * scale) / 2));
    return {
      x: ((clientX - rect.left) * sx - offsetX) / scale + state.cameraX,
      y: ((clientY - rect.top) * sy - offsetY) / scale + state.cameraY,
    };
  }

  function onPointer(ev) {
    ev.preventDefault();
    const p = canvasToWorld(ev.clientX, ev.clientY);
    input.tap = p;
  }

  function bind() {
    if (!canvas) return;
    canvas.style.touchAction = "none";
    canvas.addEventListener("pointerdown", onPointer);
  }

  function unbind() {
    if (!canvas) return;
    canvas.removeEventListener("pointerdown", onPointer);
  }

  const api = {
    start() {
      resize();
      loadRoom(state.roomId);
      bind();
      running = true;
      last = 0;
      if (!opts.headless) raf = requestAnimationFrame(loop);
    },
    stop() {
      running = false;
      if (raf) cancelAnimationFrame(raf);
      unbind();
    },
    restart() {
      state.won = false;
      state.vars = { score: 0, hp: 3, gold: 0, ...(project.variables || {}) };
      loadRoom(project.startRoomId || project.rooms[0]?.id);
    },
    step,
    resize,
    setInput(partial) {
      if (partial.a && !input.a) input.aPressed = true;
      if (partial.b && !input.b) input.bPressed = true;
      Object.assign(input, partial);
    },
    tapCanvas(x, y) {
      input.tap = { x, y };
    },
    getState() {
      return {
        ...state,
        instances: state.instances.map((i) => ({ ...i })),
        vars: { ...state.vars },
      };
    },
    loadRoom,
  };

  return api;
}

function defaultPlaySound(sound) {
  if (typeof window === "undefined") return;
  const Ctor = window.AudioContext || window.webkitAudioContext;
  if (!Ctor) return;
  if (!defaultPlaySound.ctx) defaultPlaySound.ctx = new Ctor();
  const ctx = defaultPlaySound.ctx;
  if (ctx.state === "suspended") ctx.resume();
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = sound.waveform || "square";
  const now = ctx.currentTime;
  const dur = Math.max(0.04, sound.duration || 0.15);
  osc.frequency.setValueAtTime(Math.max(40, sound.frequency || 440), now);
  osc.frequency.linearRampToValueAtTime(Math.max(40, (sound.frequency || 440) + (sound.pitchSlide || 0)), now + dur);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(0.18, now + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + dur + 0.02);
}

export function runtimeSourceForExport() {
  return createGameRuntime.toString() + "\n" + defaultPlaySound.toString();
}
