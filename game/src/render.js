// render.js — every pixel of Golden Hook Lake: sky by time of day, the
// dock and angler, layered water, species-drawn fish, the line and bobber,
// HUD, collection panel, tension bar, and the title/shop/end screens.
const Render = (() => {
  const TAU = Math.PI * 2;

  function lerp(a, b, t) { return a + (b - a) * t; }
  function hexRgb(h) {
    return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  }
  function mixHex(a, b, t) {
    const A = hexRgb(a), B = hexRgb(b);
    return `rgb(${Math.round(lerp(A[0], B[0], t))},${Math.round(lerp(A[1], B[1], t))},${Math.round(lerp(A[2], B[2], t))})`;
  }

  // Blend the three phase palettes across the day: morning -> noon -> dusk.
  function phasePalette(elapsed) {
    const f = Math.min(1, elapsed / CFG.DAY_LENGTH);
    const a = CFG.PHASES[0], b = CFG.PHASES[1], c = CFG.PHASES[2];
    if (f < 0.5) {
      const t = f / 0.5;
      return {
        sky: [mixHex(a.sky[0], b.sky[0], t), mixHex(a.sky[1], b.sky[1], t), mixHex(a.sky[2], b.sky[2], t)],
        sun: mixHex(a.sun, b.sun, t), water: mixHex(a.water, b.water, t),
        name: f < 0.33 ? a.name : b.name, sunX: lerp(200, 640, t), sunY: lerp(120, 70, t),
      };
    }
    const t = (f - 0.5) / 0.5;
    return {
      sky: [mixHex(b.sky[0], c.sky[0], t), mixHex(b.sky[1], c.sky[1], t), mixHex(b.sky[2], c.sky[2], t)],
      sun: mixHex(b.sun, c.sun, t), water: mixHex(b.water, c.water, t),
      name: f < 0.66 ? b.name : c.name, sunX: lerp(640, 1120, t), sunY: lerp(70, 130, t),
    };
  }

  function drawSky(ctx, pal, t) {
    const g = ctx.createLinearGradient(0, 0, 0, CFG.WATER_TOP);
    g.addColorStop(0, pal.sky[0]);
    g.addColorStop(0.55, pal.sky[1]);
    g.addColorStop(1, pal.sky[2]);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, CFG.W, CFG.WATER_TOP);
    // Sun with a soft halo.
    ctx.save();
    ctx.globalAlpha = 0.35;
    ctx.fillStyle = pal.sun;
    ctx.beginPath(); ctx.arc(pal.sunX, pal.sunY, 52, 0, TAU); ctx.fill();
    ctx.globalAlpha = 1;
    ctx.beginPath(); ctx.arc(pal.sunX, pal.sunY, 30, 0, TAU); ctx.fill();
    ctx.restore();
    // Drifting clouds.
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = 0; i < 4; i++) {
      const cx = ((i * 340 + t * (6 + i * 3)) % (CFG.W + 220)) - 110;
      const cy = 34 + i * 26;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 62, 16, 0, 0, TAU);
      ctx.ellipse(cx + 34, cy + 6, 44, 12, 0, 0, TAU);
      ctx.fill();
    }
    // Distant green hills.
    ctx.fillStyle = '#5d8a5a';
    ctx.beginPath();
    ctx.moveTo(0, CFG.WATER_TOP);
    for (let x = 0; x <= CFG.W; x += 40) {
      ctx.lineTo(x, CFG.WATER_TOP - 26 - Math.sin(x * 0.006 + 1.2) * 18);
    }
    ctx.lineTo(CFG.W, CFG.WATER_TOP);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#4a7a48';
    ctx.beginPath();
    ctx.moveTo(0, CFG.WATER_TOP);
    for (let x = 0; x <= CFG.W; x += 40) {
      ctx.lineTo(x, CFG.WATER_TOP - 10 - Math.sin(x * 0.009 + 4) * 10);
    }
    ctx.lineTo(CFG.W, CFG.WATER_TOP);
    ctx.closePath();
    ctx.fill();
  }

  // The angler on the dock: straw hat, teal shirt, rod that bends with
  // the cast charge and the fight. rodAngle in radians from vertical.
  function drawAngler(ctx, rodAngle, reeling) {
    const ax = CFG.DOCK_X, ay = CFG.DOCK_Y;
    // Wooden dock.
    ctx.fillStyle = '#8a6a45';
    ctx.fillRect(30, ay + 8, 260, 14);
    ctx.fillStyle = '#6d5233';
    for (let x = 40; x < 280; x += 34) ctx.fillRect(x, ay + 8, 4, 14);
    ctx.fillStyle = '#7a5a38';
    ctx.fillRect(52, ay + 22, 12, 34);
    ctx.fillRect(252, ay + 22, 12, 34);
    // Legs, body, head.
    ctx.strokeStyle = '#3d2f22';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(ax - 6, ay + 8); ctx.lineTo(ax - 8, ay - 26); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(ax + 6, ay + 8); ctx.lineTo(ax + 10, ay - 26); ctx.stroke();
    ctx.fillStyle = '#2e7f7a';
    ctx.beginPath();
    ctx.roundRect(ax - 15, ay - 66, 30, 42, 9);
    ctx.fill();
    // Arm + rod.
    const tipX = ax + Math.sin(rodAngle) * 74;
    const tipY = ay - 58 - Math.cos(rodAngle) * 74;
    ctx.strokeStyle = '#5a3d22';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(ax + 8, ay - 52); ctx.lineTo(tipX, tipY); ctx.stroke();
    ctx.strokeStyle = '#2e2a24';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(ax + 8, ay - 52); ctx.lineTo(ax + 22, ay - 44); ctx.stroke();
    // Head + straw hat.
    ctx.fillStyle = '#f2c89b';
    ctx.beginPath(); ctx.arc(ax, ay - 78, 12, 0, TAU); ctx.fill();
    ctx.fillStyle = '#e8c25a';
    ctx.beginPath(); ctx.ellipse(ax, ay - 86, 20, 6, 0, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(ax, ay - 88, 10, Math.PI, 0); ctx.fill();
    if (reeling) {
      // Effort lines while reeling.
      ctx.strokeStyle = 'rgba(255,255,255,0.8)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.moveTo(ax - 22 - i * 4, ay - 70 + i * 10);
        ctx.lineTo(ax - 30 - i * 4, ay - 70 + i * 10);
        ctx.stroke();
      }
    }
    return { tipX, tipY };
  }

  function drawWater(ctx, pal, t) {
    const top = CFG.WATER_TOP;
    const g = ctx.createLinearGradient(0, top, 0, CFG.H);
    g.addColorStop(0, pal.water);
    g.addColorStop(0.45, '#1d6f8f');
    g.addColorStop(1, '#0b3550');
    ctx.fillStyle = g;
    ctx.fillRect(0, top, CFG.W, CFG.H - top);
    // Depth bands: shallow / mid / deep, with labels on the left edge.
    ctx.save();
    ctx.globalAlpha = 0.10;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, top + 130, CFG.W, 2);
    ctx.fillRect(0, top + 290, CFG.W, 2);
    ctx.restore();
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('浅滩', 14, top + 30);
    ctx.fillText('中层', 14, top + 160);
    ctx.fillText('深水', 14, top + 320);
    // Sunbeams slanting into the water.
    ctx.save();
    ctx.globalAlpha = 0.10;
    ctx.fillStyle = '#fff8d0';
    for (let i = 0; i < 5; i++) {
      const bx = 240 + i * 210 + Math.sin(t * 0.4 + i) * 14;
      ctx.beginPath();
      ctx.moveTo(bx, top);
      ctx.lineTo(bx + 60, top);
      ctx.lineTo(bx + 150, CFG.H);
      ctx.lineTo(bx + 40, CFG.H);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
    // Surface shimmer.
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 9; i++) {
      const wx = ((i * 173 + t * 22) % (CFG.W + 120)) - 60;
      const wy = top + 4 + Math.sin(t * 2 + i * 1.7) * 2;
      ctx.beginPath();
      ctx.moveTo(wx, wy);
      ctx.quadraticCurveTo(wx + 18, wy - 4, wx + 40, wy);
      ctx.stroke();
    }
    // Lily pads near the shore.
    ctx.fillStyle = '#3f7d3a';
    for (const [lx, ly, lr] of [[1080, 236, 20], [1140, 252, 15], [990, 258, 12], [1200, 240, 16]]) {
      ctx.beginPath();
      ctx.arc(lx, ly, lr, 0.3, TAU - 0.3);
      ctx.lineTo(lx, ly);
      ctx.fill();
    }
  }

  // One fish, drawn like its species: body, tail that wags, dorsal fin,
  // eye, stripes or whiskers, and a golden glow for the rare ones.
  function drawFish(ctx, f, t) {
    const s = f.species;
    const sc = s.size / 44;
    const wag = Math.sin(t * 8 + f.phase) * 0.25;
    ctx.save();
    ctx.translate(f.x, f.y);
    ctx.scale(f.dir, 1);
    if (s.glow) {
      ctx.shadowColor = '#ffcf3d';
      ctx.shadowBlur = 18 + Math.sin(t * 5) * 6;
    }
    // Tail.
    ctx.fillStyle = s.color;
    ctx.beginPath();
    ctx.moveTo(-16 * sc, 0);
    ctx.lineTo(-30 * sc, -11 * sc + wag * 22);
    ctx.lineTo(-30 * sc, 11 * sc + wag * 22);
    ctx.closePath();
    ctx.fill();
    // Body.
    ctx.beginPath();
    ctx.ellipse(0, 0, 22 * sc, 11 * sc, 0, 0, TAU);
    ctx.fill();
    ctx.shadowBlur = 0;
    // Belly.
    ctx.fillStyle = s.belly;
    ctx.globalAlpha = 0.85;
    ctx.beginPath();
    ctx.ellipse(2 * sc, 4 * sc, 16 * sc, 6 * sc, 0, 0, TAU);
    ctx.fill();
    ctx.globalAlpha = 1;
    // Stripes.
    if (s.stripes) {
      ctx.strokeStyle = 'rgba(30,40,20,0.55)';
      ctx.lineWidth = 3 * sc;
      for (const sx of [-6, 2, 10]) {
        ctx.beginPath();
        ctx.moveTo(sx * sc, -9 * sc);
        ctx.lineTo((sx + 3) * sc, 9 * sc);
        ctx.stroke();
      }
    }
    // Dorsal fin.
    ctx.fillStyle = s.color;
    ctx.beginPath();
    ctx.moveTo(-6 * sc, -10 * sc);
    ctx.lineTo(4 * sc, -18 * sc);
    ctx.lineTo(12 * sc, -9 * sc);
    ctx.closePath();
    ctx.fill();
    // Whiskers.
    if (s.whiskers) {
      ctx.strokeStyle = 'rgba(255,240,200,0.9)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(20 * sc, 3 * sc);
      ctx.quadraticCurveTo(27 * sc, 7 * sc, 30 * sc, 12 * sc);
      ctx.stroke();
    }
    // Eye.
    ctx.fillStyle = '#10202a';
    ctx.beginPath(); ctx.arc(13 * sc, -3 * sc, 2.6 * sc, 0, TAU); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(14 * sc, -4 * sc, 1 * sc, 0, TAU); ctx.fill();
    ctx.restore();
  }

  function drawBobberAndLine(ctx, tip, bobber, t, lineTaut) {
    if (!bobber) return;
    // Line from the rod tip to the bobber, with a sag unless taut.
    const sag = lineTaut ? 4 : 26;
    ctx.strokeStyle = 'rgba(240,240,230,0.9)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    const mx = (tip.x + bobber.x) / 2;
    const my = Math.max(tip.y, bobber.y) + sag;
    ctx.quadraticCurveTo(mx, my, bobber.x, bobber.y);
    ctx.stroke();
    // Ripple rings around the bobber.
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 2; i++) {
      const r = 10 + ((t * 22 + i * 14) % 28);
      ctx.globalAlpha = 0.6 - (r - 10) / 28 * 0.5;
      ctx.beginPath(); ctx.arc(bobber.x, bobber.y + 2, r, 0, TAU); ctx.stroke();
    }
    ctx.globalAlpha = 1;
    // The bobber itself: red-and-white float, dipping when a fish nibbles.
    const dip = bobber.dip || 0;
    ctx.fillStyle = '#e33f2f';
    ctx.beginPath(); ctx.arc(bobber.x, bobber.y + dip, 7, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(bobber.x, bobber.y + dip, 7, 0, Math.PI); ctx.fill();
    ctx.strokeStyle = '#333';
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(bobber.x, bobber.y + dip - 10); ctx.lineTo(bobber.x, bobber.y + dip - 4); ctx.stroke();
  }

  function drawParticles(ctx, particles) {
    for (const p of particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      if (p.kind === 'spark') {
        ctx.fillStyle = '#ffe27a';
        ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, TAU); ctx.fill();
      } else if (p.kind === 'drop') {
        ctx.fillStyle = '#bfeaff';
        ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, TAU); ctx.fill();
      } else {
        ctx.fillStyle = p.color || '#ffffff';
        ctx.font = `bold ${p.size}px sans-serif`;
        ctx.textAlign = 'center';
        ctx.fillText(p.text, p.x, p.y);
      }
      ctx.restore();
    }
  }

  function bar(ctx, x, y, w, h, frac, fill, bg) {
    ctx.fillStyle = bg || 'rgba(0,0,0,0.45)';
    ctx.beginPath(); ctx.roundRect(x, y, w, h, h / 2); ctx.fill();
    ctx.fillStyle = fill;
    ctx.beginPath(); ctx.roundRect(x, y, w * Math.max(0, Math.min(1, frac)), h, h / 2); ctx.fill();
  }

  function drawHUD(ctx, g, t) {
    // Top bar.
    ctx.fillStyle = 'rgba(8,30,44,0.72)';
    ctx.fillRect(0, 0, CFG.W, 62);
    ctx.fillStyle = '#ffe9a0';
    ctx.font = 'bold 26px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('金钩湖', 16, 40);
    ctx.fillStyle = '#bfeaff';
    ctx.font = '16px sans-serif';
    ctx.fillText(g.phaseName + ' · 第 1 天', 128, 38);
    // Score + target progress.
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 24px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`分数 ${g.score}`, 560, 30);
    bar(ctx, 440, 40, 240, 12, g.score / CFG.TARGET_SCORE, '#ffcf3d');
    ctx.fillStyle = '#ffe9a0';
    ctx.font = '13px sans-serif';
    ctx.fillText(`目标 ${CFG.TARGET_SCORE}`, 560, 60);
    // Timer, coins, combo.
    const mm = Math.floor(g.timeLeft / 60);
    const ss = Math.floor(g.timeLeft % 60);
    ctx.fillStyle = g.timeLeft <= 10 ? '#ff7a5c' : '#ffffff';
    ctx.font = 'bold 26px sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(`⏱ ${mm}:${String(ss).padStart(2, '0')}`, 900, 40);
    ctx.fillStyle = '#ffd94d';
    ctx.fillText(`🪙 ${g.coins}`, 1050, 40);
    if (g.combo >= 2) {
      ctx.fillStyle = '#ff9d5c';
      ctx.font = 'bold 22px sans-serif';
      ctx.fillText(`连钓 ×${g.combo}`, 1240, 40);
    }
    // Collection panel: 8 species, coloured once caught.
    ctx.fillStyle = 'rgba(8,30,44,0.66)';
    ctx.beginPath(); ctx.roundRect(CFG.W - 168, 74, 156, 218, 10); ctx.fill();
    ctx.fillStyle = '#ffe9a0';
    ctx.font = 'bold 15px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('图鉴 ' + g.caughtKinds.size + '/8', CFG.W - 156, 96);
    let i = 0;
    for (const s of SPECIES) {
      const px = CFG.W - 156 + (i % 2) * 74;
      const py = 108 + Math.floor(i / 2) * 44;
      const got = g.caughtKinds.has(s.id);
      ctx.save();
      ctx.globalAlpha = got ? 1 : 0.35;
      ctx.fillStyle = got ? s.color : '#9fb4c0';
      ctx.beginPath(); ctx.ellipse(px + 14, py + 8, 13, 7, 0, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.moveTo(px + 2, py + 8); ctx.lineTo(px - 6, py + 2); ctx.lineTo(px - 6, py + 14); ctx.closePath(); ctx.fill();
      ctx.restore();
      ctx.fillStyle = got ? '#ffffff' : 'rgba(255,255,255,0.55)';
      ctx.font = '13px sans-serif';
      ctx.fillText(got ? s.name : '？？', px + 32, py + 13);
      if (s.rarity >= 2) {
        ctx.fillStyle = got ? '#ffd94d' : 'rgba(255,217,77,0.5)';
        ctx.fillText('★', px + 32, py + 27);
      }
      i++;
    }
    // Bottom hint.
    ctx.fillStyle = 'rgba(8,30,44,0.6)';
    ctx.beginPath(); ctx.roundRect(12, CFG.H - 34, 560, 24, 8); ctx.fill();
    ctx.fillStyle = '#dff3fb';
    ctx.font = '14px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(g.hint, 22, CFG.H - 17);
    // Shop button (bottom right).
    ctx.fillStyle = 'rgba(8,30,44,0.66)';
    ctx.beginPath(); ctx.roundRect(CFG.W - 168, CFG.H - 40, 156, 30, 8); ctx.fill();
    ctx.fillStyle = '#ffe9a0';
    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('渔具店 [B]', CFG.W - 90, CFG.H - 20);
  }

  // The reeling mini-game: tension bar with green/yellow/red zones, the
  // fish's remaining distance, and the hooked fish fighting at the surface.
  function drawReel(ctx, g, t) {
    const bx = 330, by = 112, bw = 620, bh = 26;
    ctx.fillStyle = 'rgba(8,30,44,0.8)';
    ctx.beginPath(); ctx.roundRect(bx - 14, by - 34, bw + 28, 108, 12); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 17px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`上钩了：${g.hookedFish.species.name}  剩余 ${Math.max(0, g.distance).toFixed(0)} 米`, bx, by - 12);
    // Zones: green 12–75, yellow 75–92, red 92–100.
    ctx.fillStyle = '#2fae5f';
    ctx.fillRect(bx, by, bw * 0.75, bh);
    ctx.fillStyle = '#e8b93c';
    ctx.fillRect(bx + bw * 0.75, by, bw * 0.17, bh);
    ctx.fillStyle = '#e0402f';
    ctx.fillRect(bx + bw * 0.92, by, bw * 0.08, bh);
    ctx.strokeStyle = 'rgba(255,255,255,0.7)';
    ctx.lineWidth = 2;
    ctx.strokeRect(bx, by, bw, bh);
    // Tension marker.
    const tx = bx + bw * Math.min(1, g.tension / 100);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(tx, by - 8);
    ctx.lineTo(tx - 8, by - 20);
    ctx.lineTo(tx + 8, by - 20);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(tx - 2, by, 4, bh);
    // Distance meter.
    bar(ctx, bx, by + 36, bw, 10, 1 - g.distance / g.startDistance, '#7fd4ff');
    ctx.fillStyle = '#dff3fb';
    ctx.font = '14px sans-serif';
    ctx.fillText('按住 空格 / 鼠标 收线：拉力进红区会断线，太松鱼会逃', bx, by + 66);
    if (g.tension > 92) {
      ctx.fillStyle = '#ff5c40';
      ctx.font = 'bold 18px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('⚠ 快断线了！松一松！', 640, by + 92);
    } else if (g.tension < 12 && g.slackTime > 0.4) {
      ctx.fillStyle = '#ffd94d';
      ctx.font = 'bold 18px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('线太松了！快收线！', 640, by + 92);
    }
  }

  function drawBitePrompt(ctx, t) {
    const pulse = 1 + Math.sin(t * 10) * 0.12;
    ctx.save();
    ctx.translate(640, 300);
    ctx.scale(pulse, pulse);
    ctx.fillStyle = '#ffdf3d';
    ctx.beginPath(); ctx.arc(0, 0, 44, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#b3541e';
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.fillStyle = '#b3541e';
    ctx.font = 'bold 56px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('!', 0, 20);
    ctx.restore();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 26px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('咬钩了！按 空格 / 点击 提竿！', 640, 380);
  }

  function drawCastPower(ctx, power) {
    const bx = 330, by = 640, bw = 620, bh = 22;
    ctx.fillStyle = 'rgba(8,30,44,0.8)';
    ctx.beginPath(); ctx.roundRect(bx - 14, by - 30, bw + 28, 76, 12); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 16px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('蓄力抛竿：松开抛竿 — 越远水越深，稀有鱼越多', bx, by - 10);
    const g = ctx.createLinearGradient(bx, 0, bx + bw, 0);
    g.addColorStop(0, '#7fd4ff');
    g.addColorStop(0.6, '#ffcf3d');
    g.addColorStop(1, '#ff7a3c');
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, 8); ctx.fill();
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.roundRect(bx, by, bw * power, bh, 8); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.8)';
    ctx.lineWidth = 2;
    ctx.strokeRect(bx, by, bw, bh);
    // Depth hint at the far end.
    ctx.fillStyle = '#dff3fb';
    ctx.font = '13px sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('浅滩 → 深水', bx + bw, by + bh + 18);
  }

  function drawTitle(ctx, t) {
    ctx.fillStyle = 'rgba(6,24,38,0.45)';
    ctx.fillRect(0, 0, CFG.W, CFG.H);
    ctx.fillStyle = '#ffe9a0';
    ctx.font = 'bold 84px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('金 钩 湖', 640, 240);
    ctx.fillStyle = '#ffffff';
    ctx.font = '28px sans-serif';
    ctx.fillText('Golden Hook Lake · 90 秒的垂钓时光', 640, 292);
    ctx.font = '18px sans-serif';
    ctx.fillStyle = '#dff3fb';
    ctx.fillText('抛竿 → 等咬钩 → 收线拉锯：太松脱钩，太紧断线', 640, 340);
    ctx.fillText('越深的水越有大鱼，黄昏时金龙鱼才会现身', 640, 368);
    ctx.fillText(`目标 ${CFG.TARGET_SCORE} 分丰收 · 8 种鱼等你集齐`, 640, 396);
    const bob = Math.sin(t * 3) * 6;
    ctx.fillStyle = '#ffcf3d';
    ctx.beginPath(); ctx.roundRect(540, 440 + bob, 200, 56, 12); ctx.fill();
    ctx.fillStyle = '#5a2d00';
    ctx.font = 'bold 24px sans-serif';
    ctx.fillText('开始钓鱼', 640, 477 + bob);
    ctx.fillStyle = '#bfeaff';
    ctx.font = '15px sans-serif';
    ctx.fillText('鼠标 / 空格 操作 · B 渔具店 · M 静音', 640, 540);
  }

  function drawShop(ctx, g) {
    ctx.fillStyle = 'rgba(6,24,38,0.6)';
    ctx.fillRect(0, 0, CFG.W, CFG.H);
    ctx.fillStyle = '#0e2a3a';
    ctx.beginPath(); ctx.roundRect(340, 110, 600, 480, 16); ctx.fill();
    ctx.strokeStyle = '#ffcf3d';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = '#ffe9a0';
    ctx.font = 'bold 30px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('湖畔渔具店', 640, 160);
    ctx.fillStyle = '#ffffff';
    ctx.font = '18px sans-serif';
    ctx.fillText(`你的金币：🪙 ${g.coins}（按 B 或点右下角关闭，计时暂停）`, 640, 192);
    let y = 230;
    for (const item of GEAR) {
      const owned = g.gearOwned.has(item.id);
      const afford = g.coins >= item.cost;
      ctx.fillStyle = owned ? 'rgba(47,174,95,0.25)' : 'rgba(255,255,255,0.08)';
      ctx.beginPath(); ctx.roundRect(380, y, 520, 84, 10); ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 20px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(item.name, 400, y + 32);
      ctx.fillStyle = '#bfeaff';
      ctx.font = '15px sans-serif';
      ctx.fillText(item.desc, 400, y + 60);
      ctx.textAlign = 'right';
      ctx.fillStyle = owned ? '#7be2a0' : afford ? '#ffd94d' : '#ff8a70';
      ctx.font = 'bold 18px sans-serif';
      ctx.fillText(owned ? '已拥有 ✓' : `🪙 ${item.cost}  [${GEAR.indexOf(item) + 1}]`, 880, y + 46);
      y += 100;
    }
    ctx.fillStyle = '#dff3fb';
    ctx.font = '15px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('数字键 1 / 2 / 3 购买 · Esc 关闭', 640, 560);
  }

  function drawEnd(ctx, g) {
    ctx.fillStyle = 'rgba(6,24,38,0.62)';
    ctx.fillRect(0, 0, CFG.W, CFG.H);
    const won = g.score >= CFG.TARGET_SCORE;
    ctx.fillStyle = won ? '#ffcf3d' : '#bfeaff';
    ctx.font = 'bold 64px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(won ? '丰收！' : '收竿了', 640, 150);
    ctx.fillStyle = '#ffffff';
    ctx.font = '24px sans-serif';
    ctx.fillText(won ? '你钓满了今天的目标，湖畔传为佳话。' : `还差 ${CFG.TARGET_SCORE - g.score} 分，下次一定钓到大的。`, 640, 196);
    // Stars.
    const stars = g.score >= 900 ? 3 : g.score >= 600 ? 2 : won ? 1 : 0;
    ctx.font = '44px sans-serif';
    ctx.fillText('★'.repeat(stars) + '☆'.repeat(3 - stars), 640, 252);
    // Summary + catch log.
    ctx.fillStyle = '#0e2a3a';
    ctx.beginPath(); ctx.roundRect(300, 280, 680, 300, 14); ctx.fill();
    ctx.fillStyle = '#ffe9a0';
    ctx.font = 'bold 20px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`总分 ${g.score}　金币 +${g.coinsEarned}　钓获 ${g.catches.length} 条　图鉴 ${g.caughtKinds.size}/8`, 330, 318);
    ctx.strokeStyle = 'rgba(255,255,255,0.2)';
    ctx.beginPath(); ctx.moveTo(330, 334); ctx.lineTo(950, 334); ctx.stroke();
    ctx.font = '16px sans-serif';
    ctx.fillStyle = '#dff3fb';
    const log = g.catches.slice(-9);
    if (!log.length) {
      ctx.fillText('今天没有钓到鱼 —— 湖还在等你。', 330, 366);
    }
    log.forEach((c, i) => {
      const y = 366 + i * 24;
      ctx.fillStyle = c.species.rarity >= 2 ? '#ffd94d' : '#dff3fb';
      ctx.fillText(`${i + 1}. ${c.species.name}　+${c.points} 分　🪙${c.coins}${c.combo > 1 ? '　连钓×' + c.combo : ''}`, 330, y);
    });
    ctx.fillStyle = '#ffcf3d';
    ctx.beginPath(); ctx.roundRect(540, 606, 200, 50, 12); ctx.fill();
    ctx.fillStyle = '#5a2d00';
    ctx.font = 'bold 22px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('再钓一天 [R]', 640, 638);
  }

  return {
    phasePalette, drawSky, drawAngler, drawWater, drawFish, drawBobberAndLine,
    drawParticles, drawHUD, drawReel, drawBitePrompt, drawCastPower,
    drawTitle, drawShop, drawEnd,
  };
})();
