const key = "seven-v1";
let data = {};
try {
  data = JSON.parse(localStorage.getItem(key)) || {};
} catch {}
function save() {
  try {
    localStorage.setItem(key, JSON.stringify(data));
  } catch {}
}
function stats(name) {
  return (data[name] ??= {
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
    r.fresh = !s.count || r.error < s.top[0].error;
    s.count++;
    if (r.jackpot) s.jackpots = (s.jackpots || 0) + 1;
    if (r.award && !s.secrets.includes(r.award)) s.secrets.push(r.award);
    s.total += r.error;
    s.ranks[r.rank] = (s.ranks[r.rank] || 0) + 1;
    s.recent = [r, ...s.recent].slice(0, 10);
    s.top = [...s.top, r].sort((a, b) => a.error - b.error).slice(0, 10);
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
 <p>ランクとベストは実測だけで決定。リールは小数第3位まで実測（切り捨て）、残り3桁は独立抽選。7.777777でJACKPOT！</p>
 <details><summary>各桁の7出現率</summary>${Object.entries(cfg.chances)
   .map(
     ([name, [rate]]) =>
       (name === "normal" ? "C以下" : name) + "　" + rate + "%",
   )
   .join("<br>")}</details>
 <p>PCではスペースキーでも操作できます。<br>演出はタップでスキップ。15秒で終了し、画面を離れると中断します。</p>
 <details><summary>ランクと絶対誤差</summary>${cfg.ranks.map(([n, k, t]) => k + "　" + (isFinite(n) ? n + "ms以内" : "それ以上") + "　" + t).join("<br>")}</details>
 <p>計測の細かさは端末・ブラウザによって異なります。記録はこの端末内に保存されます。</p>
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
    `<details><summary>${title}</summary>${items.map((r, i) => `<p>${i + 1}. ${seconds(r.ms)} 秒　${r.rank}<br>${r.slot ? "抽選 " + r.slot + " " + r.award + "<br>" : ""}<small>${delta(r)} 秒 ／ ${new Date(r.date).toLocaleString("ja-JP")}</small></p>`).join("") || "記録なし"}</details>`;
  openPanel(
    "記録一覧",
    `<select aria-label="モード" id="filter">${Object.keys(cfg.modes)
      .map(
        (m) =>
          "<option " + (m === name ? "selected" : "") + ">" + m + "</option>",
      )
      .join("")}</select>
 <p>自己ベスト　${s.count ? seconds(s.top[0].ms) + " 秒 " + s.top[0].rank : "—"}<br>JACKPOT　${s.jackpots || 0} 回<br>通算 ${s.count} 回 ／ 平均絶対誤差 ${s.count ? (s.total / s.count).toFixed(3) + " ms" : "—"}</p>
 <details><summary>ランク別獲得回数</summary>${cfg.ranks.map(([, k]) => k + "　" + (s.ranks[k] || 0) + "回").join("<br>")}</details>
 ${list("直近10回", s.recent)}${list("ベスト10", s.top)}
 <details><summary>隠し称号　${s.secrets.length} / ${cfg.secrets.length + 2 + cfg.awards.length}</summary><div id="secrets"></div></details>
 <button id="reset">このモードの記録をリセット</button>`,
  );
  $("secrets").textContent = s.secrets.join(" ／ ") || "未獲得";
  $("filter").onchange = (e) => records(e.target.value);
  $("reset").onclick = () => {
    if (confirm(name + " の記録と隠し称号をすべて消しますか？")) {
      delete data[name];
      save();
      home();
      records(name);
    }
  };
}
