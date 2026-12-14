const paths = {
  cup: "M6 3H18V10A6 6 0 0 1 6 10Z M6 5H2Q2 12 7 12M18 5H22Q22 12 17 12M12 16V21M7 21H17",
  chart: "M3 21V12H9V21ZM9 21V4H15V21ZM15 21V9H21V21Z",
  help: "M22 12A10 10 0 1 1 2 12A10 10 0 1 1 22 12M9 9Q9 5 13 6Q18 8 12 12V13M12 17V17.2",
  mute: "M3 9H7L12 4V20L7 15H3ZM16 9L22 15M16 15L22 9",
  sound: "M3 9H7L12 4V20L7 15H3ZM16 8Q20 12 16 16M19 5Q25 12 19 19",
};
function icon(name) {
  return `<svg aria-hidden="true" viewBox="0 0 24 24"><path d="${paths[name]}" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" fill="${name === "cup" ? "var(--yellow)" : name === "chart" ? "var(--blue)" : "none"}"/></svg>`;
}
function soundLabel() {
  $("sound").innerHTML =
    icon(data.sound ? "sound" : "mute") + (data.sound ? "ON" : "OFF");
  $("sound").setAttribute(
    "aria-label",
    "サウンド " + (data.sound ? "ON" : "OFF"),
  );
}
let audio, pendingCue;
const voices = new Set();

function silence() {
  pendingCue = null;
  for (const osc of voices) osc.stop();
  voices.clear();
}

// Touch browsers may grant audio playback only on release.
function resumeSound() {
  if (!data.sound) return;
  try {
    if (!audio || audio.state === "closed") {
      audio = new (window.AudioContext || window.webkitAudioContext)();
      audio.onstatechange = flushCue;
    }
    if (audio.state !== "running") audio.resume().then(flushCue).catch(() => {});
    else flushCue();
  } catch { /* Timing must work without Web Audio. */ }
}
function flushCue() {
  if (!pendingCue || audio.state !== "running") return;
  const cue = pendingCue;
  pendingCue = null;
  if (data.sound && !document.hidden && performance.now() < cue.expires)
    tone(cue.notes, 0.115, 0.21, "sine", true);
}
function playCue(notes) {
  silence();
  pendingCue = {notes, expires: performance.now() + 600};
  resumeSound();
}
function tone(notes, step = 0.09, length = 0.16, wave = "sine", clearTone = false) {
  if (!data.sound || audio?.state !== "running") return;
  try {
    const onset = audio.currentTime + 0.008;
    notes.forEach((freq, i) => {
      const osc = audio.createOscillator(),
        gain = audio.createGain(),
        t = onset + i * step;
      osc.type = wave;
      osc.frequency.value = freq;
      osc.connect(gain);
      gain.connect(audio.destination);
      if (clearTone) {
        gain.gain.setValueAtTime(0, t);
        gain.gain.linearRampToValueAtTime(0.13, t + 0.005);
        gain.gain.setValueAtTime(0.13, t + length * 0.45);
      } else gain.gain.setValueAtTime(0.07, t);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
      osc.onended = () => voices.delete(osc);
      osc.start(t);
      voices.add(osc);
      osc.stop(t + length);
    });
  } catch {}
}
const reduced = () =>
  data.quiet || matchMedia("(prefers-reduced-motion: reduce)").matches;
let jobs = [],
  skip,
  particles = [],
  raf;
function later(fn, t) {
  jobs.push(setTimeout(fn, t));
}
function clearJobs() {
  jobs.forEach(clearTimeout);
  jobs = [];
}
function clean() {
  clearJobs();
  cancelAnimationFrame(raf);
  particles = [];
  $("fx").width = innerWidth;
  body.className = "";
  $("digits").innerHTML = "";
}
function burst(count, stars = false) {
  if (reduced()) return;
  const canvas = $("fx"),
    ctx = canvas.getContext("2d");
  canvas.width = innerWidth;
  canvas.height = innerHeight;
  for (let i = 0; i < count; i++)
    particles.push({
      x: innerWidth * (i % 2 ? 0.2 : 0.8),
      y: innerHeight * 0.48,
      dx: Math.random() * 520 - 260,
      dy: -180 - Math.random() * 520,
      color: Object.values(cfg.colors)[Math.floor(i / 2) % 4],
      stars,
      angle: i,
    });
  cancelAnimationFrame(raf);
  let last = performance.now();
  function draw(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    particles = particles.filter((p) => p.y < innerHeight + 20);
    for (const p of particles) {
      p.x += p.dx * dt;
      p.y += p.dy * dt;
      p.dy += 820 * dt;
      p.angle += 5 * dt;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.angle);
      ctx.fillStyle = p.color;
      if (p.stars) {
        ctx.font = "24px Arial";
        ctx.fillText("★", 0, 0);
      } else ctx.fillRect(-4, -8, 8, 16 * Math.cos(p.angle));
      ctx.restore();
    }
    if (particles.length) raf = requestAnimationFrame(draw);
  }
  raf = requestAnimationFrame(draw);
}
function spin(r, done) {
  const value = r.slot || seconds(r.ms),
    nums = value.replace(".", ""),
    run = nums.match(/^7*/)[0].length;
  const reels = Array.from($("digits").querySelectorAll("b"));
  const split = nums.length - 3;
  const [, call, color] = cfg.chances[r.timingRank || r.rank] || cfg.chances.normal;
  const end = () => {
    body.classList.remove("drawing");
    clearJobs();
    display(value);
    reels.forEach((b, i) => {
      b.className = nums[i] === "7" ? "lit" : "";
    });
    done();
  };
  skip = end;
  if (reduced()) {
    later(end, 180);
    return;
  }
  later(() => {
    reels.forEach((b, i) => {
      b.firstChild.innerHTML = Array.from(
        { length: 11 },
        (_, j) => (10 + i - j) % 10,
      ).join("<br>");
      b.className = "rolling";
    });
  }, 140);
  const delay = (i) =>
    390 + i * 215 + (i >= split ? 490 : 0) + (run >= 6 && i === 6 ? 690 : 0);
  for (let t = 150; t < delay(nums.length - 1); t += 80)
    later(() => tone([160], 0, 0.045, "triangle"), t);
  reels.forEach((b, i) =>
    later(() => {
      b.firstChild.textContent = nums[i];
      b.className = "locked";
      if (r.slot && i === split - 1) {
        body.style.setProperty("--chance", color);
        body.classList.add("drawing");
        if ((r.timingRank || r.rank) === "SSS") body.classList.add("rainbow");
        $("label").textContent = call;
        $("sub").textContent = "7を揃えよう！";
        tone([523, 784, 1047]);
      }
      tone([270], 0, 0.08, "triangle");
      if (nums[i] === "7")
        tone(
          [523, 659, 784, 988, 1175, 1319, 1568].slice(
            i < run ? i : 0,
            (i < run ? i : 0) + 1,
          ),
        );
      if (nums[i] === "7") b.classList.add("lit");
      if (i >= run) return;
      $("chant").textContent = cfg.lyrics.chain[i];
      if (i === 1) burst(14, true);
      if (i === 2) body.classList.add("lights");
      if (i === 3) body.classList.add("rainbow");
      if (i === 4) burst(110);
      if (i === 5) $("sub").textContent = "超リーチ！！";
      if (i === 6) burst(100, true);
    }, delay(i)),
  );
  later(end, delay(nums.length - 1) + 270);
}
function celebrate(r) {
  body.style.setProperty("--rank", r.color);
  if (r.jackpot) {
    body.className = "rainbow jackpot";
    burst(160);
    burst(65, true);
    tone(
      [523, 659, 784, 1047, 784, 1047, 1319, 1568, 2093],
      0.105,
      0.55,
      "triangle",
    );
  } else if (r.rank === "SSS") {
    body.className = "rainbow";
    burst(90);
    burst(30, true);
    tone([523, 784, 1047, 1319, 1568], 0.105, 0.5);
  } else if (r.rank === "SS") {
    body.className = "gold";
    burst(120);
    tone([523, 784, 988, 1047, 1568], 0.1, 0.46);
  } else if (r.rank === "S") {
    burst(48, true);
    tone([523, 659, 784, 1047], 0.1, 0.36);
  } else if (["A", "B"].includes(r.rank)) {
    burst(55);
    tone([659, 784, 1047]);
  } else if (["C", "D"].includes(r.rank)) {
    burst(12);
    tone([523, 784]);
  } else {
    body.classList.add("comic");
    tone([392, 294, 196], 0.12, 0.26, "triangle");
  }
  if (r.fresh) later(() => tone([1175, 1568], 0.1, 0.3), 1000);
}
function secret(ms) {
  if (ms < 1000) return cfg.early;
  if (ms >= cfg.limit) return cfg.timeout;
  const closest = cfg.secrets.reduce((a, b) =>
    Math.abs(ms - a[0]) < Math.abs(ms - b[0]) ? a : b,
  );
  return Math.abs(ms - closest[0]) <= cfg.tolerance ? closest[1] : "";
}
function decorate() {
  const shapes = [
    "M50 3L64 33 97 39 73 62 79 95 50 79 21 95 27 62 3 39 36 33Z",
    "M50 90C-40 33 23 -17 50 24C77 -17 140 33 50 90Z",
    "M50 2Q55 44 97 50Q55 56 50 98Q45 56 3 50Q45 44 50 2Z",
    "M37 7H63V93H37Z",
  ];
  const positions = [
    [12, 24, 0, 3, -19],
    [86, 21, 1, 0, 18],
    [17, 70, 1, 0, -21],
    [87, 74, 0, 3, 16],
    [22, 40, 2, 2, 5],
    [79, 53, 2, 0, 0],
    [6, 57, 2, 3, 0],
    [94, 40, 2, 3, 0],
    [27, 11, 2, 3, 0],
    [74, 87, 2, 2, 0],
  ];
  for (let i = 0; i < 44; i++)
    positions.push([(i * 67) % 100, (i * 37 + 11) % 100, 3, i % 4, i * 71]);
  $("decor").innerHTML = positions
    .map(([x, y, s, c, a], i) => {
      const size =
        s === 3 ? "clamp(10px,1.7vw,26px)" : s === 2 ? "3vw" : "5.6vw";
      return `<svg style="left:${x}%;top:${y}%;width:${size};transform:translate(-50%,-50%) rotate(${a}deg)" viewBox="0 0 100 100"><path fill="${Object.values(cfg.colors)[c]}" stroke="var(--ink)" stroke-width="${s === 3 ? 0 : 6}" stroke-linejoin="round" d="${shapes[s]}"/></svg>`;
    })
    .join("");
}
