const $ = (id) => document.getElementById(id),
  body = document.body;
const seconds = (ms) => (ms / 1000).toFixed(6);
const delta = (r) => (r.diff >= 0 ? "+" : "") + seconds(r.diff);
const action = $("action"),
  modal = $("modal"),
  links = $("links"),
  original = links.innerHTML;
let mode = cfg.modes[data.mode] !== undefined ? data.mode : "NORMAL",
  state,
  start,
  wall,
  frame,
  alarm,
  unlock = 0;
for (const [key, color] of Object.entries(cfg.colors))
  body.style.setProperty("--" + key, color);
function judge(ms) {
  const diff = ms - cfg.target,
    error = Math.abs(diff);
  const [, rank, title, color] = cfg.ranks.find(([limit]) => error <= limit);
  return { mode, ms, diff, error, rank, title, color, date: Date.now() };
}
const pick = (lines) => lines[Math.floor(Math.random() * lines.length)];
function screen(next) {
  $("cue").textContent = next === "home" ? "ARE YOU READY?" : "";
  state = body.dataset.state = next;
  for (const id of ["home", "play", "spin", "result"])
    $(id).hidden = id !== next;
  $("sound").disabled = next === "play";
}
function display(value) {
  const digits = $("digits");
  if (digits.children.length !== value.length) {
    digits.innerHTML = Array.from(value, (c) =>
      c === "." ? "<i>.</i>" : "<b><em></em></b>",
    ).join("");
  }
  Array.from(value, (c, i) => {
    if (c !== ".") digits.children[i].firstChild.textContent = c;
  });
}
function best() {
  const b = stats(mode).top[0];
  return (
    "自己ベスト　" + (b ? gameTime(b) + " 秒　" + b.rank : "--.------ 秒")
  );
}
function home() {
  clean();
  screen("home");
  $("label").textContent = "ぴったり";
  $("sub").textContent = "チャレンジ！";
  display(seconds(cfg.target));
  $("modes").innerHTML = Object.entries(cfg.modes)
    .map(
      ([name, t], i) =>
        `<button aria-pressed="${mode === name}"><strong>${name}</strong><small>${t ? t / 1000 + "秒間表示" : "表示なし"}</small></button>`,
    )
    .join("");
  Array.from(
    $("modes").children,
    (btn, i) =>
      (btn.onclick = () => {
        mode = data.mode = Object.keys(cfg.modes)[i];
        save();
        home();
        $("modes").children[i].focus({ preventScroll: true });
      }),
  );
  $("best").innerHTML = icon("cup") + best();
  if (mode === "EXTREME") $("cue").textContent = "押した瞬間に計測スタート！";
  action.textContent = "START";
  links.innerHTML = original;
  $("help").onclick = help;
  $("history").onclick = () => records(mode);
  $("help").insertAdjacentHTML("afterbegin", icon("help"));
  $("history").insertAdjacentHTML("afterbegin", icon("chart"));
}
let lastSecond;
function begin(now) {
  clean();
  start = now;
  wall = Date.now();
  screen("play");
  $("play").textContent = pick(cfg.lyrics.start);
  action.textContent = "STOP";
  links.innerHTML = '<button id="cancel">中断する</button>';
  $("cancel").onclick = abort;
  $("label").textContent = mode;
  $("sub").textContent = "目標 " + seconds(cfg.target) + " 秒";
  lastSecond = 0;
  playCue([660, 990]);
  if (!reduced()) startMarquee();
  tick();
  if (mode === "EXTREME") {
    body.classList.add("go");
    $("play").insertAdjacentHTML("afterbegin", '<div id="goSignal" role="status">GO!</div>');
    goTimer = setTimeout(endSignal, 850);
  }
  alarm = setTimeout(
    () => stop(Math.max(start + cfg.limit, performance.now())),
    Math.ceil(Math.max(0, cfg.limit - performance.now() + start)),
  );
}
function tick() {
  const ms = performance.now() - start;
  if (ms >= cfg.limit) return stop(start + ms);
  const second = Math.floor(ms / 1000);
  if (mode === "NORMAL" && second > lastSecond) {
    lastSecond = second;
    // Do not replay missed beats after a delayed frame.
    if (second * 1000 <= cfg.modes[mode] && ms % 1000 < 120)
      tone([880], 0, 0.105, "sine", true);
  }
  if (ms >= cfg.modes[mode]) {
    display("?.??????");
    $("play").innerHTML =
      "<strong>● 計測中</strong><br>" + pick(cfg.lyrics.hidden);
    return;
  }
  display(seconds(ms));
  frame = requestAnimationFrame(tick);
}
// One clockwise loop for both the unlit bulbs and the moving light.
// Each corner has a single bulb halfway around the quarter-circle.
function buildMarquee() {
  const ring = document.createElement("div");
  ring.id = "marquee";
  ring.setAttribute("aria-hidden", "true");
  const lamps = [];
  function bulb(x, y) {
    const lamp = document.createElement("div");
    lamp.style.left = x;
    lamp.style.top = y;
    const glow = document.createElement("div");
    lamp.append(glow);
    ring.append(lamp);
    lamps.push(glow);
  }
  const inset = 1.85;
  const radius = 2.5;
  const corner = inset + radius * (1 - Math.SQRT1_2);
  const near = corner + "em";
  const far = "calc(100% - " + near + ")";
  const edge = inset + "em";
  const opposite = "calc(100% - " + edge + ")";
  // Interpolate between the corner centers, including the closing left edge.
  function along(i, count) {
    const t = i / count;
    return "calc(" + (100 * t) + "% + " + (corner * (1 - 2 * t)) + "em)";
  }
  bulb(near, near);
  for (let i = 1; i < 20; i++) bulb(along(i, 20), edge);
  bulb(far, near);
  for (let i = 1; i < 5; i++) bulb(opposite, along(i, 5));
  bulb(far, far);
  for (let i = 19; i > 0; i--) bulb(along(i, 20), opposite);
  bulb(near, far);
  for (let i = 4; i > 0; i--) bulb(edge, along(i, 5));
  $("machine").append(ring);
  return lamps;
}

const lamps = buildMarquee();
// Vary the two rhythms independently so neither acts as a metronome.
let lightFrame;
function startMarquee() {
  let last = performance.now(),
    head = Math.random() * lamps.length;
  let phase = 0,
    pulseDuration = 2400,
    speed = 18,
    nextChange = 0;
  function light(now) {
    const dt = Math.max(0, Math.min(80, now - last));
    last = now;
    if (now >= nextChange) {
      speed = 11 + Math.random() * 15;
      nextChange = now + 550 + Math.random() * 1050;
    }
    head = (head + (dt * speed) / 1000) % lamps.length;
    lamps.forEach((lamp, i) => {
      const distance = (head - i + lamps.length) % lamps.length;
      const strength = Math.max(
        0,
        1 - Math.min(distance / 8, lamps.length - distance),
      );
      if (strength || lamp.style.opacity !== "0") lamp.style.opacity = strength;
    });
    phase += dt / pulseDuration;
    if (phase >= 1) {
      phase -= 1;
      pulseDuration = 2100 + Math.random() * 1600;
    }
    action.style.setProperty(
      "--pulse",
      (1 - Math.cos(phase * 2 * Math.PI)) / 2,
    );
    lightFrame = requestAnimationFrame(light);
  }
  light(last);
}
let goTimer;
function endSignal() {
  body.classList.remove("go");
  $("goSignal")?.remove();
}
function cancel() {
  silence();
  clearTimeout(goTimer);
  endSignal();
  cancelAnimationFrame(lightFrame);
  lamps.forEach(lamp => lamp.style.removeProperty("opacity"));
  action.style.removeProperty("--pulse");
  clearTimeout(alarm);
  cancelAnimationFrame(frame);
}
function abort() {
  if (state === "play") {
    cancel();
    home();
    unlock = performance.now() + 300;
  }
}
function stop(now) {
  const ms = now - start;
  if (
    document.hidden ||
    Math.abs(Date.now() - wall - ms) > 1000 ||
    ms > cfg.limit + 1000
  )
    return abort();
  if (ms < 150) return;
  cancel();
  reveal(Math.min(ms, cfg.limit));
}
function drawSlot(r, random = Math.random) {
  const [chance] = cfg.chances[r.rank] || cfg.chances.normal;
  const tail = Array.from({ length: 3 }, () => {
    if (random() < chance / 100) return "7";
    return "012345689"[Math.floor(random() * 9)];
  }).join("");
  r.slot = (Math.floor(r.ms) / 1000).toFixed(3) + tail;
  r.jackpot = r.slot === "7.777777";
  r.award = r.jackpot
    ? cfg.awards[0]
    : r.slot.startsWith("7.77777")
      ? cfg.awards[1]
      : tail === "777"
        ? cfg.awards[2]
        : "";
}
function reveal(ms, test = false, random = Math.random) {
  const r = judge(ms);
  r.test = test;
  r.timeout = ms >= cfg.limit;
  r.secret = secret(ms);
  if (!r.timeout) drawSlot(r, random);
  if (r.jackpot) {
    r.timingRank = r.rank;
    r.rank = "PERFECT";
    r.color = cfg.colors.yellow;
  }
  if (!test) record(r);
  screen("spin");
  $("chant").textContent = cfg.lyrics.stop;
  resumeSound();
  tone([330, 220]);
  $("label").textContent = mode;
  $("sub").textContent = "RESULT";
  action.textContent = "SKIP";
  links.innerHTML = "";
  $("digits").innerHTML = "";
  display((r.slot || seconds(ms)).replace(/[0-9]/g, "?"));
  spin(r, () => finish(r));
}
function finish(r) {
  screen("result");
  celebrate(r);
  $("cue").textContent =
    r.milestone || (r.fresh ? cfg.lyrics.best : pick(cfg.lyrics.retry));
  $("label").textContent = r.slot ? "ゲーム結果" : mode;
  $("sub").textContent = r.test
    ? "TEST PLAY"
    : r.timeout
      ? "TIME UP"
      : r.fresh
        ? "NEW BEST!"
        : "RESULT";
  $("result").innerHTML =
    `<div class="rank">${r.rank}</div><strong>${r.title}</strong>
 <div>${r.award || (r.secret ? "★ " + r.secret : ["E", "F"].includes(r.rank) ? "リズムを変えて再挑戦！" : "")}</div>
 <p>実測 ${seconds(r.ms)}秒 ／ 誤差 ${delta(r)}秒<br>目標 ${seconds(cfg.target)}秒 ／ ${r.error ? r.error.toFixed(3) + "ミリ秒" + (r.diff < 0 ? "早い" : "遅い") : "ぴったり！"}</p>
 ${best()}`;
  action.textContent = "もう一度挑戦";
  unlock = performance.now() + 350;
  links.innerHTML =
    '<button id="tweet">𝕏 で共有</button><button id="png">画像保存</button><button id="back">タイトルへ</button>';
  $("back").onclick = home;
  bindSharing(r);
}
function press() {
  const now = performance.now();
  if (modal.open || now < unlock) return;
  if (state === "play") stop(now);
  else if (state === "spin") skip();
  else begin(now);
}
action.onpointerdown = (e) => {
  if (e.button === 0 && e.isPrimary) {
    e.preventDefault();
    press();
  }
};
action.addEventListener("pointerup", resumeSound);
action.addEventListener("touchend", resumeSound, { passive: true });
action.onclick = (e) => {
  if (e.detail === 0) press();
};
document.addEventListener(
  "pointerdown",
  (e) => {
    if (state === "spin" && e.target !== action && e.isPrimary) {
      e.preventDefault();
      skip();
    }
  },
  true,
);
document.onkeydown = (e) => {
  if (e.key === "Enter" && e.repeat && e.target === action) e.preventDefault();
  if (e.code === "Space" && !modal.open && !e.altKey && !e.ctrlKey) {
    e.preventDefault();
    if (!e.repeat) press();
  } else if (e.key === "Escape") abort();
};
document.onvisibilitychange = () => {
  if (document.hidden) abort();
};
window.onpagehide = abort;
window.onblur = abort;
$("about").onclick = () => {
  openPanel("このゲームについて", $("aboutContent").innerHTML);
  modal.scrollTop = 0;
};
$("sound").onclick = () => {
  data.sound = !data.sound;
  save();
  soundLabel();
  if (data.sound) playCue([660, 880]);
  else silence();
};
body.dataset.quiet = !!data.quiet;
decorate();
cfg.lyrics.background.forEach((line, i) => {
  const word = document.createElement("div");
  word.className = "lyric";
  word.setAttribute("aria-hidden", "true");
  word.textContent = line;
  word.style.top = [13, 30, 47, 60, 82, 89][i] + "%";
  word.style[i % 2 ? "right" : "left"] = "4%";
  $("decor").append(word);
});
soundLabel();
home();
if (
  ["localhost", "127.0.0.1", "::1", "[::1]"].includes(location.hostname) &&
  location.search === "?dev"
) {
  document.addEventListener("keydown", (e) => {
    if (e.key === "t" && state === "home" && !modal.open) {
      const n = prompt("TEST 秒数 0〜15", "7.777777");
      if (n && +n >= 0 && +n <= 15) reveal(+n * 1000, true);
    }
  });
}
