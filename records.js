const key = "seven-v1";
let data = {};
try {
  data = JSON.parse(localStorage.getItem(key)) || {};
} catch {}
// Preserve previously earned titles when switching to the song-themed names.
const renamed = new Map([
  ["伝説のママ友", "ナナナNO.1！！"],
  ["全ママ友が泣いた", "ちょっとの魔法が足りなかった！"],
  ["ラッキーママ友", "何だか何でも偶然！"],
  ["7は合ってる！", "ナナナナナ ナナ！"],
  ["気が早すぎる！", "GOOD WAKE UP BOO！"],
  ["もしかして忘れてる？", "これからも、いてよね…？"],
]);
// Before reels were introduced, the displayed result was the measured time.
function gameTime(r) {
  return r.slot || (r.ms / 1000).toFixed(6);
}
function gameError(r) {
  // Compare integer display units so equal distances on either side tie.
  return Math.abs(
    Number(gameTime(r).replace(".", "")) - Math.round(cfg.target * 1000),
  );
}
function bestTen(entries) {
  return entries.sort((a, b) => gameError(a) - gameError(b)).slice(0, 10);
}
for (const mode of Object.keys(cfg.modes)) {
  const s = data[mode];
  if (!s) continue;
  // Every prior jackpot came from the 7.777xxx interval, always SSS.
  if (s.jackpots && s.ranks.PERFECT === undefined) {
    s.ranks.PERFECT = s.jackpots;
    s.ranks.SSS = Math.max(0, (s.ranks.SSS || 0) - s.jackpots);
    for (const r of [...s.top, ...s.recent]) {
      if (r.jackpot) r.rank = "PERFECT";
    }
  }
  if (!s.rankedByGameTime) {
    const saved = new Map();
    for (const r of [...s.top, ...s.recent]) {
      saved.set([r.date, r.ms, r.slot].join("/"), r);
    }
    s.top = bestTen([...saved.values()]);
    s.rankedByGameTime = true;
  }
  s.secrets = s.secrets.map((name) => renamed.get(name) || name);
  for (const [count, title] of Object.entries(cfg.milestones)) {
    if (s.count >= Number(count) && !s.secrets.includes(title))
      s.secrets.push(title);
  }
}
function save() {
  try {
    localStorage.setItem(key, JSON.stringify(data));
  } catch {}
}
function stats(name) {
  return (data[name] ??= {
    rankedByGameTime: true,
    count: 0,
    total: 0,
    ranks: {},
    recent: [],
    top: [],
    secrets: [],
  });
}
function record(r) {
  const s = stats(r.mode);
  if (r.secret && !s.secrets.includes(r.secret)) s.secrets.push(r.secret);
  if (!r.timeout) {
    r.fresh = !s.top.length || gameError(r) < gameError(s.top[0]);
    s.count++;
    r.milestone = cfg.milestones[s.count];
    if (r.milestone && !s.secrets.includes(r.milestone))
      s.secrets.push(r.milestone);
    if (r.jackpot) s.jackpots = (s.jackpots || 0) + 1;
    if (r.award && !s.secrets.includes(r.award)) s.secrets.push(r.award);
    s.total += r.error;
    s.ranks[r.rank] = (s.ranks[r.rank] || 0) + 1;
    s.recent = [r, ...s.recent].slice(0, 10);
    s.top = bestTen([...s.top, r]);
  }
  save();
}
function openPanel(title, html) {
  modal.innerHTML =
    "<h3>" + title + "</h3>" + html + '<br><button id="close">閉じる</button>';
  $("close").onclick = () => modal.close();
  if (!modal.open) modal.showModal();
}
function help() {
  openPanel(
    "遊び方",
    `<p>体内時計で <b>${seconds(cfg.target)} 秒</b> を狙おう！<br>① モードを選んで START<br>② 数字が消えても心の中でカウント<br>③ ここだと思ったら STOP！</p>
 <p>自己ベストはゲーム結果が目標に最も近い記録です。7.777777でSSSを超える「PERFECT」！<br>それ以外のランクは実測タイムで決まります。</p>
 <p>PCではスペースキーでも操作できます。<br>演出はタップでスキップ。15秒で終了し、画面を離れると中断します。</p>
 <p>記録はこの端末内に保存されます。</p>
 <label><input type="checkbox" id="quiet" ${data.quiet ? "checked" : ""}> 演出を短縮する</label>`,
  );
  $("quiet").onchange = (e) => {
    data.quiet = e.target.checked;
    body.dataset.quiet = data.quiet;
    save();
  };
}
function records(name) {
  const s = stats(name);
  const list = (title, items) =>
    `<details><summary>${title}</summary>${items.map((r, i) => `<p>${i + 1}. ${gameTime(r)} 秒　${r.rank}<br>${r.award ? r.award + "<br>" : ""}<small>実測 ${seconds(r.ms)} 秒<br>実測誤差 ${delta(r)} 秒<br>${new Date(r.date).toLocaleString("ja-JP")}</small></p>`).join("") || "記録なし"}</details>`;
  openPanel(
    "記録一覧",
    `<div id="filter" role="group" aria-label="記録のモード">${Object.keys(cfg.modes)
      .map((m) => `<button value="${m}" aria-pressed="${m === name}">${m}</button>`)
      .join("")}</div>
 <p>自己ベスト　${s.count ? gameTime(s.top[0]) + " 秒 " + s.top[0].rank : "—"}<br>JACKPOT　${s.jackpots || 0} 回<br>通算 ${s.count} 回 ／ 平均絶対誤差（実測） ${s.count ? (s.total / s.count).toFixed(3) + " ms" : "—"}</p>
 <details><summary>ランク別獲得回数</summary>PERFECT　${s.ranks.PERFECT || 0}回<br>${cfg.ranks.map(([, k]) => k + "　" + (s.ranks[k] || 0) + "回").join("<br>")}</details>
 ${list("直近10回", s.recent)}${list("ベスト10", s.top)}
 <details><summary>隠し称号　${s.secrets.length} / ${cfg.secrets.length + 2 + cfg.awards.length + Object.keys(cfg.milestones).length}</summary><div id="secrets"></div></details>
 <button id="reset">このモードの記録をリセット</button>`,
  );
  $("secrets").textContent = s.secrets.join(" ／ ") || "未獲得";
  for (const button of $("filter").children) {
    button.onclick = () => {
      if (button.value === name) return;
      records(button.value);
      $("filter").querySelector('[aria-pressed="true"]').focus({ preventScroll: true });
    };
  }
  $("reset").onclick = () => {
    if (confirm(name + " の記録と隠し称号をすべて消しますか？")) {
      delete data[name];
      save();
      home();
      records(name);
    }
  };
}
