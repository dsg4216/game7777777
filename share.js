function gameURL() {
  return cfg.url || location.origin + location.pathname;
}
function textIntent(r) {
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
      (r.slot ? "ゲーム結果" : "TIME UP") +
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
function postText(r) {
  return cfg.post(r) + "\n" + gameURL();
}

// Prepare the PNG before the tap so mobile browsers retain user activation.
function bindSharing(r) {
  const button = $("tweet");
  const save = $("png");
  let file;
  button.onclick = async () => {
    if (!file) return textIntent(r);
    try {
      await navigator.share({ files: [file], text: postText(r) });
    } catch (error) {
      if (error.name !== "AbortError" && button.isConnected)
        picture(r, file, true);
    }
  };
  save.onclick = () => picture(r, file);
  if (!navigator.share || !navigator.canShare || !window.File) return;
  button.disabled = true;
  try {
    card(r).toBlob((blob) => {
      button.disabled = false;
      if (!button.isConnected || !blob) return;
      try {
        const png = new File([blob], "7777777.png", { type: "image/png" });
        if (!navigator.canShare({ files: [png] })) return;
        file = png;
        button.textContent = "𝕏 画像付き共有";
        if (!navigator.canShare({ files: [png], text: postText(r) }))
          button.onclick = () => picture(r, file, true);
      } catch {
        file = undefined;
        button.textContent = "𝕏 で共有";
      }
    }, "image/png");
  } catch {
    button.disabled = false;
  }
}

function picture(r, file, failed = false) {
  const src = card(r).toDataURL("image/png");
  openPanel(
    "結果画像",
    `
    ${failed ? "<p>画像と投稿文を一緒に共有できませんでした。画像を保存し、Xで添付してください。</p>" : ""}
    <img alt="結果カード" id="preview">
    <p>画像を長押しして保存できます</p>
    <a id="download" download="7777777.png">PNGを保存</a>
    <button hidden id="share">画像のみ共有</button>
    <button id="copyPost">投稿文をコピー</button>
    <button id="textPost">𝕏 で投稿文を開く</button>
    <textarea hidden id="manualPost" readonly aria-label="投稿文"></textarea>`,
  );
  $("preview").src = $("download").href = src;
  $("textPost").onclick = () => textIntent(r);
  const copy = $("copyPost"),
    manual = $("manualPost");
  copy.onclick = async () => {
    try {
      await navigator.clipboard.writeText(postText(r));
      copy.textContent = "コピーしました";
    } catch {
      manual.hidden = false;
      manual.value = postText(r);
      manual.select();
    }
  };
  const btn = $("share");
  if (file) {
    btn.hidden = false;
    btn.onclick = async () => {
      try {
        await navigator.share({ files: [file] });
      } catch (error) {
        if (error.name !== "AbortError")
          btn.textContent = "画像を保存してください";
      }
    };
  }
}
