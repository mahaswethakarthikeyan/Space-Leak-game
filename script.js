(() => {
  const canvas = document.getElementById("game-canvas");
  const ctx = canvas.getContext("2d");

  const hudLevel = document.getElementById("hud-level");
  const hudTime = document.getElementById("hud-time");
  const hudOxygenBar = document.getElementById("oxygen-bar");
  const hudOxygenText = document.getElementById("hud-oxygen-text");
  const hudBreaches = document.getElementById("hud-breaches");
  const hudScore = document.getElementById("hud-score");
  const hudBest = document.getElementById("hud-best");

  const overlay = document.getElementById("overlay");
  const overlayTitle = document.getElementById("overlay-title");
  const overlayDesc = document.getElementById("overlay-desc");
  const finalScoreEl = document.getElementById("final-score");
  const continueBtn = document.getElementById("continue-btn");
  const startBtn = document.getElementById("start-btn");
  const restartBtn = document.getElementById("restart-btn");
  const levelSelectBtn = document.getElementById("level-select-btn");
  const howToPlayBtn = document.getElementById("how-to-play-btn");
  const mainMenuBtn = document.getElementById("main-menu-btn");
  const levelSelectModal = document.getElementById("level-select-modal");
  const levelGrid = document.getElementById("level-grid");
  const closeLevelsBtn = document.getElementById("close-levels-btn");
  const howToPlayModal = document.getElementById("how-to-play-modal");
  const closeGuideBtn = document.getElementById("close-guide-btn");
  const muteBtn = document.getElementById("mute-btn");
  const pauseBtn = document.getElementById("pause-btn");
  const pauseModal = document.getElementById("pause-modal");
  const resumeBtn = document.getElementById("resume-btn");
  const pauseRestartBtn = document.getElementById("pause-restart-btn");
  const pauseMenuBtn = document.getElementById("pause-menu-btn");

  let audioCtx = null;
  let muted = false;
  let moveSoundTimer = 0;
  let oxyWarnTimer = 0;

  function playSound(type) {
    if (muted) return;
    if (!audioCtx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      audioCtx = new AudioCtx();
    }
    if (audioCtx.state === "suspended") audioCtx.resume();

    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.connect(gain);
    gain.connect(audioCtx.destination);

    if (type === "move") {
      osc.type = "triangle";
      osc.frequency.setValueAtTime(110, now);
      gain.gain.setValueAtTime(0.03, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
      osc.start(now);
      osc.stop(now + 0.06);
    } else if (type === "leak") {
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.exponentialRampToValueAtTime(220, now + 0.08);
      gain.gain.setValueAtTime(0.025, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
      osc.start(now);
      osc.stop(now + 0.08);
    } else if (type === "repair") {
      osc.type = "sine";
      osc.frequency.setValueAtTime(420, now);
      osc.frequency.linearRampToValueAtTime(540, now + 0.07);
      gain.gain.setValueAtTime(0.04, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
      osc.start(now);
      osc.stop(now + 0.07);
    } else if (type === "repaired") {
      osc.type = "sine";
      osc.frequency.setValueAtTime(523, now);
      osc.frequency.setValueAtTime(659, now + 0.07);
      osc.frequency.setValueAtTime(784, now + 0.14);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
      osc.start(now);
      osc.stop(now + 0.28);
    } else if (type === "oxygenLow") {
      osc.type = "square";
      osc.frequency.setValueAtTime(880, now);
      gain.gain.setValueAtTime(0.04, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
      osc.start(now);
      osc.stop(now + 0.12);
    } else if (type === "win") {
      osc.type = "triangle";
      osc.frequency.setValueAtTime(440, now);
      osc.frequency.setValueAtTime(554, now + 0.1);
      osc.frequency.setValueAtTime(659, now + 0.2);
      osc.frequency.setValueAtTime(880, now + 0.3);
      gain.gain.setValueAtTime(0.09, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
      osc.start(now);
      osc.stop(now + 0.5);
    } else if (type === "lose") {
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(260, now);
      osc.frequency.exponentialRampToValueAtTime(80, now + 0.4);
      gain.gain.setValueAtTime(0.07, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
      osc.start(now);
      osc.stop(now + 0.4);
    }
  }

  const W = canvas.width;
  const H = canvas.height;
  const STORAGE_KEY = "space_leak_g0161_best";
  const UNLOCK_KEY = "space_leak_g0161_unlocked";

  const levelNames = [
    "Level 1: Training Zone",
    "Level 2: Obstacle Zone",
    "Level 3: Emergency Zone",
    "Level 4: Power Failure Zone",
    "Level 5: Critical Mission",
  ];

  const keys = new Set();
  let pointerDown = false;
  let pointerPos = { x: W / 2, y: H / 2 };

  let bestScore = Number(localStorage.getItem(STORAGE_KEY) || 0);
  let unlockedLevel = Math.max(1, Math.min(5, Number(localStorage.getItem(UNLOCK_KEY) || 1)));
  hudBest.textContent = bestScore;

  const stars = Array.from({ length: 85 }, () => ({
    x: Math.random() * W,
    y: Math.random() * H,
    r: Math.random() * 1.6 + 0.4,
    alpha: Math.random() * 0.7 + 0.25,
    speed: Math.random() * 10 + 4,
  }));

  // Designated hull breach locations on the spaceship walls
  const breachLocations = [
    { x: 130, y: 58, label: "PORT-A1", nx: 0, ny: 1 },
    { x: 320, y: 58, label: "BOW-01", nx: 0, ny: 1 },
    { x: 580, y: 58, label: "BOW-02", nx: 0, ny: 1 },
    { x: 770, y: 58, label: "STBD-A1", nx: 0, ny: 1 },
    { x: 58, y: 190, label: "PORT-M1", nx: 1, ny: 0 },
    { x: 58, y: 370, label: "PORT-M2", nx: 1, ny: 0 },
    { x: 842, y: 190, label: "STBD-M1", nx: -1, ny: 0 },
    { x: 842, y: 370, label: "STBD-M2", nx: -1, ny: 0 },
    { x: 130, y: 502, label: "PORT-B2", nx: 0, ny: -1 },
    { x: 450, y: 502, label: "AFT-01", nx: 0, ny: -1 },
    { x: 770, y: 502, label: "STBD-B2", nx: 0, ny: -1 },
  ];

  let state = null;
  let lastTime = 0;
  let animId = null;

  function createInitialState() {
    return {
      running: true,
      paused: false,
      oxygen: 100,
      score: 0,
      level: 1,
      timeLeft: null,
      spawnTimer: 0.6,
      canisterTimer: 7,
      debrisTimer: 2.5,
      player: {
        x: W / 2,
        y: H / 2,
        vx: 0,
        vy: 0,
        radius: 15,
        speed: 270,
        facingX: 1,
        facingY: 0,
        walkCycle: 0,
        stunTimer: 0,
        sealing: false,
      },
      leaks: [],
      canisters: [],
      debris: [],
      blockers: [],
      particles: [],
    };
  }

  function spawnLeak() {
    const available = breachLocations.filter(
      (loc) => !state.leaks.some((l) => l.x === loc.x && l.y === loc.y)
    );
    const pool = available.length > 0 ? available : breachLocations;
    const spot = pool[Math.floor(Math.random() * pool.length)];
    state.leaks.push({
      x: spot.x,
      y: spot.y,
      nx: spot.nx,
      ny: spot.ny,
      label: spot.label,
      radius: 18,
      progress: 0,
      maxProgress: Math.max(0.75, 1.35 - state.level * 0.05),
      status: "active", // "active" | "sealing" | "repaired"
      sparkTimer: Math.random() * 0.3,
      pulse: Math.random() * Math.PI * 2,
    });
  }

  function spawnCanister() {
    const margin = 45;
    state.canisters.push({
      x: margin + Math.random() * (W - margin * 2),
      y: margin + Math.random() * (H - margin * 2),
      radius: 12,
      life: 10,
      bob: Math.random() * Math.PI * 2,
    });
  }

  function setupLevelBlockers(level) {
    state.blockers = [];
    if (level < 2) return;

    // Moving blockers that travel along fixed patrol paths
    state.blockers.push(
      { x: 240, y: 200, x1: 240, y1: 200, x2: 660, y2: 200, speed: 130, dir: 1, radius: 18 },
      { x: 660, y: 360, x1: 240, y1: 360, x2: 660, y2: 360, speed: 130, dir: -1, radius: 18 },
      { x: 450, y: 130, x1: 450, y1: 130, x2: 450, y2: 430, speed: 110, dir: 1, radius: 16 }
    );
    if (level >= 3) {
      state.blockers.push({
        x: 450,
        y: 280,
        x1: 180,
        y1: 280,
        x2: 720,
        y2: 280,
        speed: 165,
        dir: 1,
        radius: 17,
      });
    }
  }

  function spawnDebris() {
    state.blockers = [];
    if (level < 2) return;

    // Moving blockers that travel along fixed patrol paths
    state.blockers.push(
      { x: 240, y: 200, x1: 240, y1: 200, x2: 660, y2: 200, speed: 130, dir: 1, radius: 18 },
      { x: 660, y: 360, x1: 240, y1: 360, x2: 660, y2: 360, speed: 130, dir: -1, radius: 18 },
      { x: 450, y: 130, x1: 450, y1: 130, x2: 450, y2: 430, speed: 110, dir: 1, radius: 16 }
    );
    if (level >= 3) {
      state.blockers.push({
        x: 450,
        y: 280,
        x1: 180,
        y1: 280,
        x2: 720,
        y2: 280,
        speed: 165,
        dir: 1,
        radius: 17,
      });
    }
  }
    const fromLeft = Math.random() < 0.5;
    const speed = 90 + Math.random() * 70 + state.level * 12;
    state.debris.push({
      x: fromLeft ? -20 : W + 20,
      y: 40 + Math.random() * (H - 80),
      vx: fromLeft ? speed : -speed,
      vy: (Math.random() - 0.5) * 60,
      radius: 12 + Math.random() * 6,
      angle: 0,
      spin: (Math.random() - 0.5) * 4,
    });
  }

  function emitParticles(x, y, color, count = 10) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 40 + Math.random() * 120;
      state.particles.push({
        x,
        y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        life: 0.4 + Math.random() * 0.35,
        maxLife: 0.75,
        color,
        size: 2 + Math.random() * 2.5,
      });
    }
  }

  function startLevel(levelNum, carriedScore = 0) {
    state = createInitialState();
    state.level = levelNum;
    state.score = carriedScore;
    state.oxygen = 100;
    state.timeLeft = levelNum >= 2 ? Math.max(25, 50 - (levelNum - 2) * 5) : null;

    const breachCount = Math.min(6, 2 + levelNum - 1);
    for (let i = 0; i < breachCount; i++) {
      spawnLeak();
    }
    if (levelNum >= 5 && state.leaks.length > 0) {
      const crit = state.leaks[0];
      crit.critical = true;
      crit.radius = 24;
      crit.maxProgress = 2.6;
    }
    setupLevelBlockers(levelNum);

    overlay.classList.remove("visible");
    levelSelectModal.classList.remove("visible");
    finalScoreEl.classList.add("hidden");
    continueBtn.classList.add("hidden");
    restartBtn.classList.add("hidden");
    mainMenuBtn.classList.add("hidden");
    lastTime = performance.now();
    if (animId) cancelAnimationFrame(animId);
    animId = requestAnimationFrame(loop);
  }

  function startGame() {
    startLevel(1, 0);
  }

  function continueNextSector() {
    startLevel(state.level + 1, state.score);
  }

  function togglePause() {
    if (!state || !state.running || state.paused) return;
    state.paused = !state.paused;
    pauseModal.classList.toggle("visible", state.paused);
    if (!state.paused) {
      lastTime = performance.now();
    }
  }

  function showMainMenu() {
    pauseModal.classList.remove("visible");
    state = null;
    overlayTitle.textContent = "SPACE LEAK";
    overlayDesc.textContent =
      "Hull breaches are draining station oxygen. Move with WASD / Arrows and press E near a breach to repair it.";
    finalScoreEl.classList.add("hidden");
    continueBtn.classList.add("hidden");
    restartBtn.classList.add("hidden");
    mainMenuBtn.classList.add("hidden");
    startBtn.classList.remove("hidden");
    levelSelectBtn.classList.remove("hidden");
    howToPlayBtn.classList.remove("hidden");
    overlay.classList.add("visible");
    draw();
  }

  function renderLevelSelect() {
    levelGrid.innerHTML = "";
    levelNames.forEach((name, idx) => {
      const lvl = idx + 1;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "level-btn";
      const unlocked = lvl <= unlockedLevel;
      btn.disabled = !unlocked;
      btn.innerHTML = `<span>${name}</span><span>${unlocked ? "UNLOCKED" : "LOCKED"}</span>`;
      if (unlocked) {
        btn.addEventListener("click", () => startLevel(lvl, 0));
      }
      levelGrid.appendChild(btn);
    });
  }

  function winGame() {
    playSound("win");
    state.running = false;
    if (state.score > bestScore) {
      bestScore = state.score;
      localStorage.setItem(STORAGE_KEY, String(bestScore));
      hudBest.textContent = bestScore;
    }
    if (state.level >= unlockedLevel && state.level < 5) {
      unlockedLevel = state.level + 1;
      localStorage.setItem(UNLOCK_KEY, String(unlockedLevel));
    }
    const isFinal = state.level >= 5;
    overlayTitle.textContent = isFinal ? "MISSION COMPLETE" : "LEVEL COMPLETE";
    overlayDesc.textContent = isFinal
      ? "All 5 sectors including the Critical Mission are secured. Station G0161 is saved!"
      : `All hull breaches in Sector G0161-${state.level} repaired!`;
    finalScoreEl.textContent = `Score: ${state.score}  |  Best: ${bestScore}`;
    finalScoreEl.classList.remove("hidden");
    continueBtn.classList.toggle("hidden", isFinal);
    startBtn.classList.add("hidden");
    levelSelectBtn.classList.add("hidden");
    howToPlayBtn.classList.add("hidden");
    restartBtn.classList.remove("hidden");
    mainMenuBtn.classList.remove("hidden");
    overlay.classList.add("visible");
  }

  function endGame(title = "OXYGEN DEPLETED", desc = "Sector G0161 lost pressure. Ready for another repair run?") {
    playSound("lose");
    state.running = false;
    if (state.score > bestScore) {
      bestScore = state.score;
      localStorage.setItem(STORAGE_KEY, String(bestScore));
      hudBest.textContent = bestScore;
    }
    overlayTitle.textContent = title;
    overlayDesc.textContent = desc;
    finalScoreEl.textContent = `Score: ${state.score}  |  Best: ${bestScore}`;
    finalScoreEl.classList.remove("hidden");
    continueBtn.classList.add("hidden");
    startBtn.classList.add("hidden");
    levelSelectBtn.classList.add("hidden");
    howToPlayBtn.classList.add("hidden");
    restartBtn.classList.remove("hidden");
    mainMenuBtn.classList.remove("hidden");
    overlay.classList.add("visible");
  }

  function update(dt) {
    for (const s of stars) {
      s.x -= s.speed * dt;
      if (s.x < 0) s.x = W;
    }

    if (!state || !state.running || state.paused) return;

    const p = state.player;
    if (p.stunTimer > 0) {
      p.stunTimer = Math.max(0, p.stunTimer - dt);
    }

    let dx = 0;
    let dy = 0;
    if (keys.has("KeyW") || keys.has("ArrowUp")) dy -= 1;
    if (keys.has("KeyS") || keys.has("ArrowDown")) dy += 1;
    if (keys.has("KeyA") || keys.has("ArrowLeft")) dx -= 1;
    if (keys.has("KeyD") || keys.has("ArrowRight")) dx += 1;

    if (dx !== 0 || dy !== 0) {
      const len = Math.hypot(dx, dy);
      dx /= len;
      dy /= len;
      p.facingX = dx;
      p.facingY = dy;
      p.walkCycle += dt * 12;
      moveSoundTimer -= dt;
      if (moveSoundTimer <= 0) {
        playSound("move");
        moveSoundTimer = 0.22;
      }
    }

    const moveFactor = p.stunTimer > 0 ? 0.35 : 1;
    p.x += dx * p.speed * moveFactor * dt;
    p.y += dy * p.speed * moveFactor * dt;

    // Keep player inside the spaceship interior floor boundaries
    const wallInset = 48 + p.radius;
    p.x = Math.max(wallInset, Math.min(W - wallInset, p.x));
    p.y = Math.max(wallInset, Math.min(H - wallInset, p.y));

    const isSealingInput = keys.has("KeyE") || keys.has("Space") || pointerDown;
    p.sealing = false;

    for (let i = state.leaks.length - 1; i >= 0; i--) {
      const leak = state.leaks[i];
      if (leak.status === "repaired") continue;

      leak.pulse += dt * 4;

      // Emit periodic sparks & air leakage particles only while unrepaired
      leak.sparkTimer -= dt;
      if (leak.sparkTimer <= 0) {
        leak.sparkTimer = 0.14 + Math.random() * 0.22;
        emitParticles(leak.x, leak.y, Math.random() < 0.5 ? "#fbbf24" : "#fb7185", 1);
      }
      if (Math.random() < 0.35) {
        state.particles.push({
          x: leak.x + (Math.random() - 0.5) * 10,
          y: leak.y + (Math.random() - 0.5) * 10,
          vx: leak.nx * (55 + Math.random() * 55) + (Math.random() - 0.5) * 30,
          vy: leak.ny * (55 + Math.random() * 55) + (Math.random() - 0.5) * 30,
          life: 0.35 + Math.random() * 0.25,
          maxLife: 0.6,
          color: "rgba(186, 230, 253, 0.85)",
          size: 2 + Math.random() * 2,
        });
      }

      // Collision detection between player and breach object
      const dxL = p.x - leak.x;
      const dyL = p.y - leak.y;
      const dist = Math.hypot(dxL, dyL);
      const minDist = p.radius + leak.radius;

      if (dist > 0 && dist < minDist) {
        const overlap = minDist - dist;
        p.x += (dxL / dist) * overlap;
        p.y += (dyL / dist) * overlap;
      }

      // Separate repair status per breach
      const inRange = dist < minDist + 26;
      leak.nearby = inRange;

      if (inRange && p.stunTimer <= 0 && (isSealingInput || leak.status === "sealing")) {
        p.sealing = true;
        leak.status = "sealing";
        leak.progress += dt;
        if (Math.random() < 0.4) {
          emitParticles(leak.x, leak.y, "#38bdf8", 1);
          playSound("repair");
        }
        if (leak.progress >= leak.maxProgress) {
          leak.progress = leak.maxProgress;
          leak.status = "repaired";
          leak.nearby = false;
          playSound("repaired");
          emitParticles(leak.x, leak.y, "#22c55e", 16);
          state.score += 100;
          hudScore.textContent = state.score;
          const nextLevel = 1 + Math.floor(state.score / 500);
          if (nextLevel > state.level) {
            state.level = nextLevel;
            state.timeLeft = Math.max(25, 50 - (state.level - 2) * 5);
          }
          state.oxygen = Math.min(100, state.oxygen + 5);
        }
      } else {
        leak.status = "active";
        leak.progress = Math.max(0, leak.progress - dt * 0.4);
      }
    }

    // Drain oxygen only while active (unrepaired) hull breaches exist
    const activeLeaks = state.leaks.filter((l) => l.status !== "repaired").length;
    const drainRate = activeLeaks > 0 ? activeLeaks * (1.8 + state.level * 0.15) : 0;
    state.oxygen = Math.max(0, state.oxygen - drainRate * dt);

    // Spawners (Level 1-3 have fixed breach counts; Level 4+ spawns extra breaches)
    if (state.level >= 4) {
      state.spawnTimer -= dt;
      if (state.spawnTimer <= 0) {
        if (state.leaks.length < 6 + Math.min(4, state.level)) {
          spawnLeak();
        }
        state.spawnTimer = Math.max(1.2, 3.2 - state.level * 0.18);
      }
    }

    if (state.level >= 2) {
      state.debrisTimer -= dt;
      if (state.debrisTimer <= 0) {
        spawnDebris();
        state.debrisTimer = Math.max(1.1, 3.0 - state.level * 0.15);
      }
    }

    state.canisterTimer -= dt;
    if (state.canisterTimer <= 0) {
      spawnCanister();
      state.canisterTimer = 8 + Math.random() * 4;
    }

    // Canisters
    for (let i = state.canisters.length - 1; i >= 0; i--) {
      const c = state.canisters[i];
      c.life -= dt;
      c.bob += dt * 3;
      if (Math.hypot(p.x - c.x, p.y - c.y) < p.radius + c.radius) {
        state.oxygen = Math.min(100, state.oxygen + 22);
        emitParticles(c.x, c.y, "#60a5fa", 12);
        state.canisters.splice(i, 1);
      } else if (c.life <= 0) {
        state.canisters.splice(i, 1);
      }
    }

    // Moving blockers along fixed paths
    for (const b of state.blockers) {
      const dxB = b.x2 - b.x1;
      const dyB = b.y2 - b.y1;
      const pathLen = Math.hypot(dxB, dyB) || 1;
      b.x += (dxB / pathLen) * b.speed * b.dir * dt;
      b.y += (dyB / pathLen) * b.speed * b.dir * dt;

      if (
        (b.dir === 1 && ((dxB > 0 && b.x >= b.x2) || (dyB > 0 && b.y >= b.y2))) ||
        (b.dir === -1 && ((dxB > 0 && b.x <= b.x1) || (dyB > 0 && b.y <= b.y1)))
      ) {
        b.dir *= -1;
      }

      const pdx = p.x - b.x;
      const pdy = p.y - b.y;
      const pdist = Math.hypot(pdx, pdy);
      const minP = p.radius + b.radius;
      if (pdist > 0 && pdist < minP) {
        const overlap = minP - pdist;
        p.x += (pdx / pdist) * overlap;
        p.y += (pdy / pdist) * overlap;
        if (p.stunTimer <= 0) {
          p.stunTimer = 0.6;
          state.oxygen = Math.max(0, state.oxygen - 5);
          emitParticles(p.x, p.y, "#f43f5e", 10);
        }
      }
    }

    // Moving blockers
    for (const b of state.blockers) {
      ctx.strokeStyle = "rgba(244, 63, 94, 0.2)";
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.moveTo(b.x1, b.y1);
      ctx.lineTo(b.x2, b.y2);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = "#1e293b";
      ctx.strokeStyle = "#f43f5e";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#f43f5e";
      ctx.beginPath();
      ctx.arc(b.x, b.y, 5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Debris
    for (let i = state.debris.length - 1; i >= 0; i--) {
      const d = state.debris[i];
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      d.angle += d.spin * dt;

      if (Math.hypot(p.x - d.x, p.y - d.y) < p.radius + d.radius) {
        p.stunTimer = 0.75;
        state.oxygen = Math.max(0, state.oxygen - 6);
        emitParticles(p.x, p.y, "#f43f5e", 14);
        state.debris.splice(i, 1);
        continue;
      }

      if (d.x < -50 || d.x > W + 50 || d.y < -50 || d.y > H + 50) {
        state.debris.splice(i, 1);
      }
    }

    // Particles
    for (let i = state.particles.length - 1; i >= 0; i--) {
      const pt = state.particles[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.life -= dt;
      if (pt.life <= 0) state.particles.splice(i, 1);
    }

    // Update HUD
    hudLevel.textContent =
      state.level === 1
        ? "TRAINING"
        : state.level === 2
        ? "OBSTACLE"
        : state.level === 3
        ? "EMERGENCY"
        : state.level === 4
        ? "POWER FAIL"
        : state.level === 5
        ? "CRITICAL"
        : `G0161-${state.level}`;
    hudBreaches.textContent = activeLeaks;
    hudScore.textContent = state.score;
    const oxyPct = Math.ceil(state.oxygen);
    hudOxygenText.textContent = `${oxyPct}%`;
    hudOxygenBar.style.width = `${state.oxygen}%`;
    hudOxygenBar.classList.toggle("low", state.oxygen < 30);
    hudOxygenText.classList.toggle("low", state.oxygen < 30);
    if (state.oxygen < 30) {
      oxyWarnTimer -= dt;
      if (oxyWarnTimer <= 0) {
        playSound("oxygenLow");
        oxyWarnTimer = 1.2;
      }
    }

    // Independent countdown timer for Level 2+
    if (state.level >= 2 && state.timeLeft !== null) {
      state.timeLeft = Math.max(0, state.timeLeft - dt);
      hudTime.textContent = `${Math.ceil(state.timeLeft)}s`;
      hudTime.classList.toggle("low", state.timeLeft <= 10);
      if (state.timeLeft <= 0) {
        endGame("TIME EXPIRED", "Sector G0161 repair window closed. Ready for another run?");
        return;
      }
    } else {
      hudTime.textContent = "--";
      hudTime.classList.remove("low");
    }

    // Win condition: all hull breaches repaired
    if (activeLeaks === 0 && state.leaks.length > 0) {
      winGame();
      return;
    }

    if (state.oxygen <= 0) {
      endGame();
    }
  }

  function drawSpaceshipInterior() {
    const pad = 34;
    const iw = W - pad * 2;
    const ih = H - pad * 2;

    // Outer hull shadow & metallic frame
    ctx.fillStyle = "#0b1324";
    ctx.strokeStyle = "#1e3252";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(pad, pad, iw, ih, 18);
    ctx.fill();
    ctx.stroke();

    // Floor deck base
    ctx.fillStyle = "#0f192d";
    ctx.beginPath();
    ctx.roundRect(pad + 14, pad + 14, iw - 28, ih - 28, 12);
    ctx.fill();

    // Deck plating grid
    ctx.strokeStyle = "rgba(56, 189, 248, 0.07)";
    ctx.lineWidth = 1;
    const step = 48;
    for (let x = pad + 14 + step; x < W - pad - 14; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, pad + 14);
      ctx.lineTo(x, H - pad - 14);
      ctx.stroke();
    }
    for (let y = pad + 14 + step; y < H - pad - 14; y += step) {
      ctx.beginPath();
      ctx.moveTo(pad + 14, y);
      ctx.lineTo(W - pad - 14, y);
      ctx.stroke();
    }

    // Central walkway & sector emblem
    ctx.strokeStyle = "rgba(56, 189, 248, 0.14)";
    ctx.lineWidth = 2;
    ctx.strokeRect(210, 145, W - 420, H - 290);

    ctx.fillStyle = "rgba(56, 189, 248, 0.06)";
    ctx.font = "bold 26px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("SECTOR G0161", W / 2, H / 2);

    // Control panels along walls
    const panels = [
      { x: 250, y: pad + 4, w: 96, h: 16, horiz: true },
      { x: 554, y: pad + 4, w: 96, h: 16, horiz: true },
      { x: 250, y: H - pad - 20, w: 96, h: 16, horiz: true },
      { x: 554, y: H - pad - 20, w: 96, h: 16, horiz: true },
      { x: pad + 4, y: 150, w: 16, h: 86, horiz: false },
      { x: W - pad - 20, y: 150, w: 16, h: 86, horiz: false },
    ];

    const t = performance.now() * 0.003;
    for (let i = 0; i < panels.length; i++) {
      const pn = panels[i];
      ctx.fillStyle = "#16243e";
      ctx.strokeStyle = "#2b4570";
      ctx.lineWidth = 1.5;
      ctx.fillRect(pn.x, pn.y, pn.w, pn.h);
      ctx.strokeRect(pn.x, pn.y, pn.w, pn.h);

      // Glowing status LEDs
      for (let j = 0; j < 3; j++) {
        const blink = Math.sin(t + i + j * 1.3) > 0;
        ctx.fillStyle = blink ? "#38bdf8" : "#22c55e";
        const lx = pn.horiz ? pn.x + 16 + j * 28 : pn.x + 5;
        const ly = pn.horiz ? pn.y + 5 : pn.y + 16 + j * 24;
        ctx.fillRect(lx, ly, 6, 6);
      }
    }

    // Hull breach port plates
    for (const loc of breachLocations) {
      ctx.strokeStyle = "rgba(148, 163, 184, 0.22)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(loc.x, loc.y, 18, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = "rgba(15, 23, 42, 0.7)";
      ctx.beginPath();
      ctx.arc(loc.x, loc.y, 10, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);

    // Stars
    for (const s of stars) {
      ctx.fillStyle = `rgba(226, 232, 240, ${s.alpha})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }

    drawSpaceshipInterior();

    if (!state) return;

    // Emergency Zone (Level 3+) pulsing red warning lights & alarm vignette
    if (state.level >= 3 && state.running) {
      const alarm = 0.5 + 0.5 * Math.sin(performance.now() * 0.008);
      ctx.strokeStyle = `rgba(244, 63, 94, ${0.15 + alarm * 0.35})`;
      ctx.lineWidth = 10;
      ctx.strokeRect(5, 5, W - 10, H - 10);

      const corners = [
        [56, 56],
        [W - 56, 56],
        [56, H - 56],
        [W - 56, H - 56],
      ];
      for (const [cx, cy] of corners) {
        ctx.fillStyle = `rgba(244, 63, 94, ${0.25 + alarm * 0.65})`;
        ctx.beginPath();
        ctx.arc(cx, cy, 7 + alarm * 4, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    if (state.level === 1 && state.running) {
      ctx.fillStyle = "rgba(13, 21, 38, 0.8)";
      ctx.strokeStyle = "rgba(56, 189, 248, 0.35)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(W / 2 - 260, 48, 520, 28, 8);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#bae6fd";
      ctx.font = "600 12px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("TRAINING ZONE: Move with WASD / Arrows • Press E near both breaches to repair", W / 2, 62);
    }

    // Leaks (cracks, sparks, and air leakage)
    for (const leak of state.leaks) {
      if (leak.status === "repaired") {
        // Sealed hull patch (leakage animation stopped)
        ctx.fillStyle = "rgba(34, 197, 94, 0.22)";
        ctx.strokeStyle = "#22c55e";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(leak.x, leak.y, leak.radius * 0.75, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        continue;
      }

      const pulseR = leak.radius + Math.sin(leak.pulse) * 3;

      // Air leakage stream
      ctx.strokeStyle = "rgba(186, 230, 253, 0.35)";
      ctx.lineWidth = 2;
      for (let k = -1; k <= 1; k++) {
        ctx.beginPath();
        ctx.moveTo(leak.x, leak.y);
        ctx.lineTo(
          leak.x + leak.nx * (26 + Math.sin(leak.pulse + k) * 6) + k * 7,
          leak.y + leak.ny * (26 + Math.sin(leak.pulse + k) * 6) + k * 7
        );
        ctx.stroke();
      }

      // Hull breach glow
      ctx.strokeStyle =
        leak.status === "sealing"
          ? "#38bdf8"
          : leak.critical
          ? "#fbbf24"
          : "rgba(244, 63, 94, 0.85)";
      ctx.lineWidth = leak.critical ? 3.5 : 2.5;
      ctx.beginPath();
      ctx.arc(leak.x, leak.y, pulseR, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = "rgba(244, 63, 94, 0.25)";
      ctx.beginPath();
      ctx.arc(leak.x, leak.y, leak.radius * 0.65, 0, Math.PI * 2);
      ctx.fill();

      // Jagged cracks
      ctx.strokeStyle = "#fca5a5";
      ctx.lineWidth = 1.5;
      for (let c = 0; c < 4; c++) {
        const ca = (Math.PI / 2) * c + 0.4;
        ctx.beginPath();
        ctx.moveTo(leak.x, leak.y);
        ctx.lineTo(leak.x + Math.cos(ca) * 9, leak.y + Math.sin(ca) * 9);
        ctx.lineTo(leak.x + Math.cos(ca + 0.25) * 16, leak.y + Math.sin(ca + 0.25) * 16);
        ctx.stroke();
      }

      if (leak.critical) {
        ctx.fillStyle = "#fbbf24";
        ctx.font = "bold 10px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("CRITICAL", leak.x, leak.y + leak.radius + 14);
      }

      if (leak.progress > 0) {
        const ratio = Math.min(1, leak.progress / leak.maxProgress);
        const barY = leak.y < 100 ? leak.y + 34 : leak.y - 34;
        const barW = 84;
        const barH = 10;

        ctx.fillStyle = "rgba(13, 21, 38, 0.92)";
        ctx.strokeStyle = "#22c55e";
        ctx.lineWidth = 1;
        ctx.fillRect(leak.x - barW / 2, barY - barH / 2, barW, barH);
        ctx.strokeRect(leak.x - barW / 2, barY - barH / 2, barW, barH);

        ctx.fillStyle = "#22c55e";
        ctx.fillRect(leak.x - barW / 2 + 1, barY - barH / 2 + 1, (barW - 2) * ratio, barH - 2);

        ctx.fillStyle = "#e2e8f0";
        ctx.font = "bold 9px sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(`${Math.round(ratio * 100)}%`, leak.x, barY);
      }

      if (leak.nearby && leak.status !== "sealing") {
        const promptY = leak.y < 100 ? leak.y + 36 : leak.y - 32;
        ctx.fillStyle = "rgba(13, 21, 38, 0.9)";
        ctx.strokeStyle = "#38bdf8";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(leak.x - 62, promptY - 12, 124, 22, 6);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = "#e2e8f0";
        ctx.font = "bold 11px sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("Press E to Repair", leak.x, promptY - 1);
      }
    }

    // Canisters
    for (const c of state.canisters) {
      const cy = c.y + Math.sin(c.bob) * 3;
      ctx.fillStyle = "#38bdf8";
      ctx.beginPath();
      ctx.arc(c.x, cy, c.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#04101f";
      ctx.font = "bold 10px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("O2", c.x, cy + 0.5);
    }

    // Moving blockers along fixed paths
    for (const b of state.blockers) {
      const dxB = b.x2 - b.x1;
      const dyB = b.y2 - b.y1;
      const pathLen = Math.hypot(dxB, dyB) || 1;
      b.x += (dxB / pathLen) * b.speed * b.dir * dt;
      b.y += (dyB / pathLen) * b.speed * b.dir * dt;

      if (
        (b.dir === 1 && ((dxB > 0 && b.x >= b.x2) || (dyB > 0 && b.y >= b.y2))) ||
        (b.dir === -1 && ((dxB > 0 && b.x <= b.x1) || (dyB > 0 && b.y <= b.y1)))
      ) {
        b.dir *= -1;
      }

      const pdx = p.x - b.x;
      const pdy = p.y - b.y;
      const pdist = Math.hypot(pdx, pdy);
      const minP = p.radius + b.radius;
      if (pdist > 0 && pdist < minP) {
        const overlap = minP - pdist;
        p.x += (pdx / pdist) * overlap;
        p.y += (pdy / pdist) * overlap;
        if (p.stunTimer <= 0) {
          p.stunTimer = 0.6;
          state.oxygen = Math.max(0, state.oxygen - 5);
          emitParticles(p.x, p.y, "#f43f5e", 10);
        }
      }
    }

    // Moving blockers
    for (const b of state.blockers) {
      ctx.strokeStyle = "rgba(244, 63, 94, 0.2)";
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.moveTo(b.x1, b.y1);
      ctx.lineTo(b.x2, b.y2);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = "#1e293b";
      ctx.strokeStyle = "#f43f5e";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#f43f5e";
      ctx.beginPath();
      ctx.arc(b.x, b.y, 5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Debris
    for (const d of state.debris) {
      ctx.save();
      ctx.translate(d.x, d.y);
      ctx.rotate(d.angle);
      ctx.fillStyle = "#64748b";
      ctx.strokeStyle = "#94a3b8";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.rect(-d.radius * 0.8, -d.radius * 0.6, d.radius * 1.6, d.radius * 1.2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Player (2D Astronaut Sprite)
    const p = state.player;
    const angle = Math.atan2(p.facingY, p.facingX);
    const bob = Math.sin(p.walkCycle) * 1.5;

    ctx.save();
    ctx.translate(p.x, p.y);

    if (p.sealing) {
      ctx.strokeStyle = "rgba(56, 189, 248, 0.55)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, p.radius + 10, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.rotate(angle);

    // Oxygen backpack
    ctx.fillStyle = "#64748b";
    ctx.fillRect(-16, -8, 7, 16);

    // Boots / feet
    ctx.fillStyle = "#94a3b8";
    ctx.fillRect(-6 + bob, -12, 7, 4);
    ctx.fillRect(-6 - bob, 8, 7, 4);

    // Spacesuit torso / helmet
    ctx.fillStyle = p.stunTimer > 0 ? "#fb7185" : "#e2e8f0";
    ctx.beginPath();
    ctx.arc(0, 0, p.radius - 1, 0, Math.PI * 2);
    ctx.fill();

    // Helmet visor
    ctx.fillStyle = "#38bdf8";
    ctx.beginPath();
    ctx.arc(5, 0, p.radius * 0.48, -Math.PI * 0.45, Math.PI * 0.45);
    ctx.fill();

    ctx.restore();

    // Particles
    for (const pt of state.particles) {
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Power Failure Zone (Level 4+): dark surroundings, circular astronaut light, flickering lights
    if (state.level >= 4 && state.running) {
      const flicker = Math.random() < 0.15 ? 0.82 : 0.94;
      const grad = ctx.createRadialGradient(p.x, p.y, 35, p.x, p.y, 165);
      grad.addColorStop(0, "rgba(2, 4, 10, 0)");
      grad.addColorStop(0.65, "rgba(2, 4, 10, 0.55)");
      grad.addColorStop(1, `rgba(2, 4, 10, ${flicker})`);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);
    }
  }

  function loop(now) {
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;
    update(dt);
    draw();
    if (state && state.running) {
      animId = requestAnimationFrame(loop);
    }
  }

  window.addEventListener("keydown", (e) => {
    if (e.code === "Escape") {
      togglePause();
      return;
    }
    if (["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.code)) {
      e.preventDefault();
    }
    keys.add(e.code);
  });

  window.addEventListener("keyup", (e) => {
    keys.delete(e.code);
  });

  canvas.addEventListener("pointerdown", (e) => {
    pointerDown = true;
    const rect = canvas.getBoundingClientRect();
    pointerPos.x = ((e.clientX - rect.left) / rect.width) * W;
    pointerPos.y = ((e.clientY - rect.top) / rect.height) * H;
  });

  window.addEventListener("pointerup", () => {
    pointerDown = false;
  });

  continueBtn.addEventListener("click", continueNextSector);
  startBtn.addEventListener("click", startGame);
  restartBtn.addEventListener("click", () => startLevel(state ? state.level : 1, 0));
  mainMenuBtn.addEventListener("click", showMainMenu);
  levelSelectBtn.addEventListener("click", () => {
    renderLevelSelect();
    levelSelectModal.classList.add("visible");
  });
  closeLevelsBtn.addEventListener("click", () => {
    levelSelectModal.classList.remove("visible");
  });
  howToPlayBtn.addEventListener("click", () => {
    howToPlayModal.classList.add("visible");
  });
  closeGuideBtn.addEventListener("click", () => {
    howToPlayModal.classList.remove("visible");
  });
  muteBtn.addEventListener("click", () => {
    muted = !muted;
    muteBtn.textContent = muted ? "🔇" : "🔊";
  });
  pauseBtn.addEventListener("click", togglePause);
  resumeBtn.addEventListener("click", togglePause);
  pauseRestartBtn.addEventListener("click", () => {
    pauseModal.classList.remove("visible");
    startLevel(state ? state.level : 1, 0);
  });
  pauseMenuBtn.addEventListener("click", showMainMenu);

  // Initial background render
  draw();
})();
