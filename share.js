function gameURL() {
  return cfg.url || location.origin + location.pathname;
}
function tweet(r) {
  window.open(
    cfg.intent +
      "?" +
      new URLSearchParams({ text: cfg.post(r), url: gameURL() }),
    "_blank",
    "noopener,noreferrer",
  );
}
function card(r, og = false) {
  const canvas = document.createElement("canvas"),
    ctx = canvas.getContext("2d");
  canvas.width = 1200;
  canvas.height = og ? 630 : 1200;
  const { ink, pink, blue, yellow } = cfg.colors;
  function text(str, y, size, color = ink) {
    ctx.fillStyle = color;
    ctx.font = "1000 " + size + "px Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(str, 600, y, 1040);
  }
  const color = og ? pink : r.color;
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, 1200, 1200);
  ctx.fillStyle = "#ffffff36";
  for (let i = 0; i < 22; i++) {
    ctx.beginPath();
    ctx.moveTo(600, 300);
    ctx.arc(600, 300, 1200, (i * Math.PI) / 11, ((i + 0.5) * Math.PI) / 11);
    ctx.fill();
  }
  ctx.fillStyle = ink;
  ctx.fillRect(50, 50, 1100, canvas.height - 100);
  ctx.fillStyle = "#fff8df";
  ctx.fillRect(60, 60, 1080, canvas.height - 130);
  text("★   Hey!Mommy!   •   FAN GAME   ★", 135, 40, pink);
  text(cfg.title, 235, 72);
  ctx.fillStyle = ink;
  ctx.fillRect(80, 280, 1040, 200);
  text(og ? seconds(cfg.target) : r.slot || seconds(r.ms), 443, 191, yellow);
  if (og) {
    text("体内時計で、7を揃えよう！", 545, 46);
    return canvas;
  }
  text(
    r.mode +
      " ／ " +
      (r.slot ? "下3桁抽選" : "TIME UP") +
      "　" +
      (r.award || ""),
    538,
    44,
  );
  text("実測 " + seconds(r.ms) + " 秒 ／ 誤差 " + delta(r) + " 秒", 606, 44);
  text("★  " + r.rank + "  ★", 785, 195, color);
  text(r.title, 875, 77);
  text(new Date(r.date).toLocaleString("ja-JP"), 952, 38);
  text(cfg.tags, 1032, 41);
  text(gameURL(), 1100, 32);
  return canvas;
}
function picture(r) {
  const c = card(r),
    src = c.toDataURL("image/png");
  openPanel(
    "結果画像",
    '<img alt="結果カード" id="preview"><p>画像を長押しして保存できます</p><a id="download" download="7777777.png">PNGを保存</a><button hidden id="share">画像を共有</button>',
  );
  $("preview").src = $("download").href = src;
  const btn = $("share");
  c.toBlob((blob) => {
    if (!blob || !navigator.share || !navigator.canShare) return;
    const files = [new File([blob], "7777777.png", { type: "image/png" })];
    if (navigator.canShare({ files })) {
      btn.hidden = false;
      btn.onclick = () => navigator.share({ files }).catch(() => {});
    }
  });
}
