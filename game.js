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
function screen(next) {
  state = body.dataset.state = next;
  for (const id of ["home", "play", "result"]) $(id).hidden = id !== next;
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
    "自己ベスト　" + (b ? seconds(b.ms) + " 秒　" + b.rank : "--.------ 秒")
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
  action.textContent = "START";
  links.innerHTML = original;
  $("help").onclick = help;
  $("history").onclick = () => records(mode);
  $("help").insertAdjacentHTML("afterbegin", icon("help"));
  $("history").insertAdjacentHTML("afterbegin", icon("chart"));
}
function begin(now) {
  clean();
  start = now;
  wall = Date.now();
  screen("play");
  action.textContent = "STOP";
  links.innerHTML = '<button id="cancel">中断する</button>';
  $("cancel").onclick = abort;
  $("label").textContent = mode;
  $("sub").textContent = "目標 " + seconds(cfg.target) + " 秒";
  tone([660, 990]);
  tick();
  alarm = setTimeout(
    () => stop(Math.max(start + cfg.limit, performance.now())),
    Math.ceil(Math.max(0, cfg.limit - performance.now() + start)),
  );
}
function tick() {
  const ms = performance.now() - start;
  if (ms >= cfg.limit) return stop(start + ms);
  if (ms >= cfg.modes[mode]) return display("?.??????");
  display(seconds(ms));
  frame = requestAnimationFrame(tick);
}
function cancel() {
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
function reveal(ms, test = false) {
  const r = judge(ms);
  r.test = test;
  r.timeout = ms >= cfg.limit;
  r.secret = secret(ms);
  if (!test) record(r);
  screen("spin");
  tone([330, 220]);
  $("label").textContent = mode;
  $("sub").textContent = "RESULT";
  action.textContent = "SKIP";
  links.innerHTML = "";
  display(seconds(ms).replace(/[0-9]/g, "?"));
  spin(r, () => finish(r));
}
function finish(r) {
  screen("result");
  celebrate(r);
  $("sub").textContent = r.test
    ? "TEST PLAY"
    : r.timeout
      ? "TIME UP"
      : r.fresh
        ? "NEW BEST!"
        : "RESULT";
  $("result").innerHTML =
    `<div class="rank">${r.rank}</div><strong>${r.title}</strong>
 <div>${r.secret ? "★ " + r.secret : ["E", "F"].includes(r.rank) ? "リズムを変えて再挑戦！" : ""}</div>
 <p>目標 ${seconds(cfg.target)}秒 ／ 誤差 ${delta(r)}秒<br>${r.error ? r.error.toFixed(3) + "ミリ秒" + (r.diff < 0 ? "早い" : "遅い") : "ぴったり！"}</p>
 ${best()}`;
  action.textContent = "もう一度挑戦";
  unlock = performance.now() + 350;
  links.innerHTML =
    '<button id="tweet">𝕏 で共有</button><button id="png">画像保存</button><button id="back">タイトルへ</button>';
  $("back").onclick = home;
  $("tweet").onclick = () => tweet(r);
  $("png").onclick = () => picture(r);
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
$("sound").onclick = () => {
  data.sound = !data.sound;
  save();
  soundLabel();
  tone([660, 880]);
};
body.dataset.quiet = !!data.quiet;
decorate();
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
