// main.js — Golden Hook Lake state machine and game loop.
// States: title -> idle -> charging -> cast (line flying) -> wait (fish
// approach) -> nibble -> bite -> reel -> caught -> idle ... -> end.
// The shop pauses the day clock. Every state is drawn by render.js.
const Game = (() => {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const params = new URLSearchParams(location.search);
  const DAY = Math.max(10, Number(params.get('time')) || CFG.DAY_LENGTH);

  const g = {
    screen: 'title',        // title | play | shop | end
    phase: 'idle',          // idle | charging | flying | wait | nibble | bite | reel | caught
    timeLeft: DAY,
    elapsed: 0,
    score: 0,
    coins: 0,
    coinsEarned: 0,
    combo: 0,
    catches: [],
    caughtKinds: new Set(),
    gearOwned: new Set(),
    gear: { castRange: 1, snapTime: CFG.REEL_SNAP_T, reelRate: TUNING.reelBaseRate, rareBoost: 1 },
    school: [],
    bobber: null,           // {x, y, depth, dip}
    castPower: 0,
    castFrom: null,
    castT: 0,
    waitT: 0,
    biteT: 0,
    nibbles: 0,
    hookedFish: null,
    distance: 0,
    startDistance: 0,
    tension: 0,
    slackTime: 0,
    overTime: 0,
    pullT: 0,
    pullBurst: 0,
    particles: [],
    floaters: [],
    hint: '按住 空格 / 鼠标 蓄力抛竿',
    phaseName: '清晨',
    rodAngle: -0.5,
    reelFlash: 0,
  };

  Fish.topUp(g.school);

  function phaseIndex() {
    const f = g.elapsed / CFG.DAY_LENGTH;
    return f < 1 / 3 ? 0 : f < 2 / 3 ? 1 : 2;
  }

  function castDepthFrom(power) {
    // Power picks how far the bobber lands; distance picks the depth band.
    const dist = TUNING.castMinDist + (TUNING.castMaxDist - TUNING.castMinDist) * power * g.gear.castRange;
    const depth = Math.min(0.95, 0.08 + (dist / (TUNING.castMaxDist * g.gear.castRange)) * 0.85);
    return { dist, depth };
  }

  function startCast() {
    g.phase = 'charging';
    g.castPower = 0;
    g.hint = '蓄力中……松开抛竿！';
    AudioFX.unlock();
  }

  function releaseCast() {
    if (g.phase !== 'charging') return;
    const { dist, depth } = castDepthFrom(g.castPower);
    const bx = CFG.DOCK_X + 60 + dist;
    const by = Fish.depthY(depth);
    g.castFrom = { x: CFG.DOCK_X + 60, y: CFG.DOCK_Y - 60 };
    g.bobber = { x: bx, y: by, depth, dip: 0, tx: bx, ty: by };
    g.phase = 'flying';
    g.castT = 0;
    AudioFX.cast();
    g.hint = '浮漂落水了，等鱼咬钩……';
  }

  function planBite() {
    // A fish near the bobber gets interested; the bite itself comes after
    // a few nibbles so the player can read it.
    const species = Fish.pickBiteSpecies(g.bobber.depth, phaseIndex(), g.gear);
    g.pendingSpecies = species;
    const near = g.school.filter((f) => Math.abs(f.x - g.bobber.x) < 320);
    const pick = near.length ? near[Math.floor(Math.random() * near.length)] : null;
    if (pick) {
      pick.interested = true;
      pick.arrived = false;
    }
    g.waitT = 0;
    g.bitePlanned = true;
  }

  function startBite() {
    g.phase = 'bite';
    g.biteT = CFG.BITE_WINDOW;
    AudioFX.bite();
    splash(g.bobber.x, g.bobber.y, 14);
    g.hint = '咬钩了！按 空格 / 点击 提竿！';
  }

  function hookFish() {
    const species = g.pendingSpecies || SPECIES[0];
    const f = Fish.makeFish(species, g.bobber.x);
    f.hooked = true;
    g.hookedFish = f;
    g.startDistance = 34 + species.fight * 62;
    g.distance = g.startDistance;
    g.tension = 32;
    g.slackTime = 0;
    g.overTime = 0;
    g.pullT = Fish.rand(...TUNING.pullInterval);
    g.phase = 'reel';
    g.hint = '按住收线！拉力别进红区，也别太松！';
    AudioFX.plip();
  }

  function loseFish(kind) {
    if (kind === 'snap') {
      AudioFX.snap();
      addFloater(g.bobber ? g.bobber.x : 640, 300, '断线了！', '#ff7a5c', 26);
    } else {
      AudioFX.escape();
      addFloater(g.bobber ? g.bobber.x : 640, 300, '鱼逃走了……', '#ffd94d', 26);
    }
    g.combo = 0;
    g.hookedFish = null;
    g.bobber = null;
    g.phase = 'idle';
    g.hint = '按住 空格 / 鼠标 蓄力抛竿';
  }

  function landFish() {
    const s = g.hookedFish.species;
    g.combo += 1;
    const points = Math.round(s.points * (1 + 0.1 * (g.combo - 1)));
    const coins = s.coins;
    g.score += points;
    g.coins += coins;
    g.coinsEarned += coins;
    g.catches.push({ species: s, points, coins, combo: g.combo });
    g.caughtKinds.add(s.id);
    AudioFX.catchFanfare(s.rarity >= 2);
    const cx = g.bobber ? g.bobber.x : 640;
    addFloater(cx, 260, `${s.name} +${points}分`, s.rarity >= 2 ? '#ffd94d' : '#ffffff', 30);
    if (s.rarity >= 2) {
      sparkle(cx, 260, 18);
      addFloater(cx, 300, s.rarity === 3 ? '传说！金龙鱼！' : '稀有鱼！', '#ffd94d', 24);
    }
    // The caught fish leaves the school; a new one swims in later.
    g.school = g.school.filter((f) => !f.hooked);
    Fish.topUp(g.school);
    g.hookedFish = null;
    g.bobber = null;
    g.phase = 'caught';
    g.caughtT = 1.1;
    g.hint = '钓到了！按住 空格 / 鼠标 再抛一竿';
  }

  function splash(x, y, n) {
    for (let i = 0; i < n; i++) {
      g.particles.push({
        kind: 'drop', x: x + Fish.rand(-14, 14), y: y + Fish.rand(-4, 4),
        vx: Fish.rand(-60, 60), vy: Fish.rand(-160, -40),
        size: Fish.rand(2, 4.5), life: 0.6, maxLife: 0.6,
      });
    }
  }

  function sparkle(x, y, n) {
    for (let i = 0; i < n; i++) {
      g.particles.push({
        kind: 'spark', x: x + Fish.rand(-40, 40), y: y + Fish.rand(-30, 30),
        vx: Fish.rand(-20, 20), vy: Fish.rand(-50, -10),
        size: Fish.rand(2, 5), life: 0.9, maxLife: 0.9,
      });
    }
  }

  function addFloater(x, y, text, color, size) {
    g.floaters.push({ kind: 'text', x, y, text, color, size, life: 1.6, maxLife: 1.6, vy: -34 });
  }

  function buyGear(index) {
    const item = GEAR[index];
    if (!item || g.gearOwned.has(item.id)) return;
    if (g.coins < item.cost) return;
    g.coins -= item.cost;
    g.gearOwned.add(item.id);
    item.apply(g.gear);
    AudioFX.buy();
  }

  function endDay() {
    g.screen = 'end';
    g.phase = 'idle';
    if (g.score >= CFG.TARGET_SCORE) AudioFX.win();
    else AudioFX.lose();
  }

  function restart() {
    g.screen = 'play';
    g.phase = 'idle';
    g.timeLeft = DAY;
    g.elapsed = 0;
    g.score = 0;
    g.coins = 0;
    g.coinsEarned = 0;
    g.combo = 0;
    g.catches = [];
    g.caughtKinds = new Set();
    g.gearOwned = new Set();
    g.gear = { castRange: 1, snapTime: CFG.REEL_SNAP_T, reelRate: TUNING.reelBaseRate, rareBoost: 1 };
    g.school = [];
    Fish.topUp(g.school);
    g.bobber = null;
    g.hookedFish = null;
    g.particles = [];
    g.floaters = [];
    g.hint = '按住 空格 / 鼠标 蓄力抛竿';
  }

  function update(dt, t) {
    // Global keys.
    if (Input.pressed('KeyM')) AudioFX.toggleMute();
    if (g.screen === 'title') {
      if (Input.pressed('Enter') || Input.pressed('Space') || Input.mouse.clicked) {
        const m = Input.mouse;
        if (Input.mouse.clicked && !(m.clickedX > 540 && m.clickedX < 740 && m.clickedY > 440 && m.clickedY < 496)) {
          // Clicking outside the button still starts — friendlier on mobile.
        }
        AudioFX.unlock();
        AudioFX.click();
        g.screen = 'play';
      }
      return;
    }
    if (g.screen === 'end') {
      if (Input.pressed('KeyR') || Input.pressed('Enter') || Input.mouse.clicked) restart();
      return;
    }
    if (g.screen === 'shop') {
      if (Input.pressed('KeyB') || Input.pressed('Escape')) { g.screen = 'play'; AudioFX.click(); }
      if (Input.pressed('Digit1')) buyGear(0);
      if (Input.pressed('Digit2')) buyGear(1);
      if (Input.pressed('Digit3')) buyGear(2);
      if (Input.mouse.clicked) {
        const m = Input.mouse;
        for (let i = 0; i < 3; i++) {
          const y = 230 + i * 100;
          if (m.clickedX > 380 && m.clickedX < 900 && m.clickedY > y && m.clickedY < y + 84) buyGear(i);
        }
      }
      return; // shop pauses the day
    }

    // Day clock.
    g.timeLeft -= dt;
    g.elapsed += dt;
    if (g.timeLeft <= 0) {
      g.timeLeft = 0;
      endDay();
      return;
    }
    g.phaseName = CFG.PHASES[phaseIndex()].name;

    // Fish always swim.
    for (const f of g.school) Fish.update(f, dt, t, g.bobber);

    // Particles + floaters.
    for (const p of g.particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 260 * dt; p.life -= dt; }
    g.particles = g.particles.filter((p) => p.life > 0);
    for (const f of g.floaters) { f.y += f.vy * dt; f.life -= dt; }
    g.floaters = g.floaters.filter((f) => f.life > 0);

    const holding = Input.down('Space') || Input.mouse.down;
    const struck = Input.pressed('Space') || Input.mouse.clicked;

    if (Input.pressed('KeyB')) { g.screen = 'shop'; AudioFX.click(); return; }
    if (Input.mouse.clicked) {
      const m = Input.mouse;
      if (m.clickedX > CFG.W - 168 && m.clickedY > CFG.H - 40) { g.screen = 'shop'; AudioFX.click(); return; }
    }

    switch (g.phase) {
      case 'idle':
        if (holding) startCast();
        break;
      case 'charging': {
        g.castPower = Math.min(1, g.castPower + dt * 0.85);
        g.rodAngle = -0.5 - g.castPower * 0.9;
        if (!holding) releaseCast();
        break;
      }
      case 'flying': {
        g.castT += dt * 2.2;
        const p = Math.min(1, g.castT);
        const from = g.castFrom;
        const to = g.bobber;
        g.bobber.x = from.x + (to.tx - from.x) * p;
        g.bobber.y = from.y + (to.ty - from.y) * p - Math.sin(p * Math.PI) * 130;
        g.rodAngle = -0.5 + p * 1.1;
        if (p >= 1) {
          g.bobber.x = to.tx;
          g.bobber.y = to.ty;
          AudioFX.plip();
          splash(to.tx, to.ty, 8);
          g.phase = 'wait';
          g.waitT = 0;
          g.bitePlanned = false;
          g.nibbles = 0;
        }
        break;
      }
      case 'wait': {
        g.waitT += dt;
        if (!g.bitePlanned && g.waitT > 0.6) planBite();
        // An interested fish that arrived starts nibbling.
        const arrived = g.school.find((f) => f.interested && f.arrived);
        if (arrived && g.waitT > 1.2) {
          g.phase = 'nibble';
          g.nibbleT = 0;
          g.nibbles = 0;
        } else if (g.waitT > 9) {
          // Nothing bit: reel the empty line back in.
          g.bobber = null;
          for (const f of g.school) { f.interested = false; f.arrived = false; }
          g.phase = 'idle';
          g.hint = '没鱼咬钩，换个地方再抛一竿';
        }
        break;
      }
      case 'nibble': {
        g.nibbleT += dt;
        // Bobber dips twice, then the real bite.
        const dipPhase = Math.floor(g.nibbleT / 0.55);
        if (dipPhase !== g.nibbles) {
          g.nibbles = dipPhase;
          if (g.nibbles <= 2) {
            g.bobber.dip = 5;
            AudioFX.nibble();
            splash(g.bobber.x, g.bobber.y, 3);
          }
        }
        if (g.nibbleT > 0.25) g.bobber.dip = Math.max(0, (g.bobber.dip || 0) - dt * 30);
        if (g.nibbleT > 1.5) startBite();
        break;
      }
      case 'bite': {
        g.biteT -= dt;
        if (struck) { hookFish(); break; }
        if (g.biteT <= 0) {
          // Missed the bite: the fish takes the bait and leaves.
          for (const f of g.school) { f.interested = false; f.arrived = false; }
          g.bobber = null;
          g.phase = 'idle';
          g.combo = 0;
          g.hint = '错过咬钩了！再抛一竿';
        }
        break;
      }
      case 'reel': {
        const f = g.hookedFish;
        // Fish pulls in bursts: tension spikes, line jerks sideways.
        g.pullT -= dt;
        if (g.pullT <= 0) {
          g.pullBurst = 0.5 + f.species.fight * 0.9;
          g.pullT = Fish.rand(...TUNING.pullInterval);
          g.pullDir = Math.random() < 0.5 ? -1 : 1;
          splash(g.bobber.x, g.bobber.y, 4);
        }
        const burst = g.pullBurst > 0 ? g.pullBurst : 0;
        g.pullBurst = Math.max(0, g.pullBurst - dt);
        if (holding) {
          g.distance -= g.gear.reelRate * dt * (1 - f.species.fight * 0.35);
          g.tension += (TUNING.reelTensionUp + burst * 34) * dt;
          if (Math.random() < dt * 14) AudioFX.reelTick();
        } else {
          g.tension -= TUNING.reelTensionDown * dt;
          g.distance += TUNING.fishRegain * dt * (0.5 + f.species.fight);
        }
        g.tension += burst * 22 * dt;
        g.tension = Math.max(0, Math.min(120, g.tension));
        // The hooked fish fights at the surface near the bobber.
        g.bobber.x += (g.pullDir || 1) * burst * 26 * dt;
        g.bobber.x = Math.max(220, Math.min(CFG.W - 60, g.bobber.x));
        f.x = g.bobber.x;
        f.y = g.bobber.y + 26 + Math.sin(t * 6) * 6;
        f.dir = g.pullDir || 1;
        // Snap / escape checks.
        if (g.tension > 92) {
          g.overTime += dt;
          if (g.overTime > g.gear.snapTime) { loseFish('snap'); break; }
        } else {
          g.overTime = 0;
        }
        if (g.tension < 12) {
          g.slackTime += dt;
          if (g.slackTime > CFG.REEL_SLACK_T) { loseFish('escape'); break; }
        } else {
          g.slackTime = 0;
        }
        if (g.distance <= 0) landFish();
        break;
      }
      case 'caught': {
        g.caughtT -= dt;
        if (g.caughtT <= 0 || struck) {
          g.phase = 'idle';
          g.hint = '按住 空格 / 鼠标 蓄力抛竿';
        }
        break;
      }
      default:
        break;
    }
  }

  function draw(t) {
    const pal = Render.phasePalette(g.elapsed);
    Render.drawSky(ctx, pal, t);
    const rodAngle = g.phase === 'reel' ? -0.2 + Math.sin(t * 9) * 0.06 : g.rodAngle;
    const tip = Render.drawAngler(ctx, rodAngle, g.phase === 'reel');
    Render.drawWater(ctx, pal, t);
    // Fish under the water (hooked fish drawn at the bobber).
    for (const f of g.school) {
      if (f.hooked) continue;
      Render.drawFish(ctx, f, t);
    }
    if (g.hookedFish) Render.drawFish(ctx, g.hookedFish, t);
    // Cast arc preview while charging.
    if (g.phase === 'charging') {
      const { dist } = castDepthFrom(g.castPower);
      const tx = CFG.DOCK_X + 60 + dist;
      ctx.save();
      ctx.strokeStyle = 'rgba(255,255,255,0.75)';
      ctx.setLineDash([8, 8]);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(tip.tipX, tip.tipY);
      ctx.quadraticCurveTo((tip.tipX + tx) / 2, Math.min(tip.tipY, 60) - 90, tx, Fish.depthY(castDepthFrom(g.castPower).depth));
      ctx.stroke();
      ctx.restore();
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      ctx.beginPath(); ctx.arc(tx, Fish.depthY(castDepthFrom(g.castPower).depth), 6, 0, Math.PI * 2); ctx.fill();
    }
    Render.drawBobberAndLine(ctx, tip, g.bobber, t, g.phase === 'reel');
    Render.drawParticles(ctx, [...g.particles, ...g.floaters]);
    if (g.screen === 'play') {
      Render.drawHUD(ctx, g, t);
      if (g.phase === 'charging') Render.drawCastPower(ctx, g.castPower);
      if (g.phase === 'bite') Render.drawBitePrompt(ctx, t);
      if (g.phase === 'reel') Render.drawReel(ctx, g, t);
    } else if (g.screen === 'title') {
      Render.drawTitle(ctx, t);
    } else if (g.screen === 'shop') {
      Render.drawHUD(ctx, g, t);
      Render.drawShop(ctx, g);
    } else if (g.screen === 'end') {
      Render.drawEnd(ctx, g);
    }
  }

  let last = performance.now();
  function loop(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    update(dt, now / 1000);
    draw(now / 1000);
    Input.endFrame();
    requestAnimationFrame(loop);
  }

  // Playtest hooks: read-only state for the CDP driver, plus a day-length
  // override through ?time=. Nothing here changes how the game plays.
  window.__fishing = {
    get state() {
      return {
        screen: g.screen, phase: g.phase, score: g.score, coins: g.coins,
        timeLeft: Math.round(g.timeLeft), combo: g.combo,
        tension: Math.round(g.tension), distance: Math.round(g.distance),
        startDistance: Math.round(g.startDistance),
        catches: g.catches.length, kinds: g.caughtKinds.size,
        hooked: g.hookedFish ? g.hookedFish.species.name : null,
        biteIn: g.phase === 'bite' ? +g.biteT.toFixed(2) : null,
      };
    },
  };

  requestAnimationFrame(loop);
  return g;
})();
