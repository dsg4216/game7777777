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
  if (!og) {
    drawResult(ctx, r);
    return canvas;
  }
  const { ink, pink, yellow } = cfg.colors;
  function text(str, y, size, color = ink) {
    ctx.fillStyle = color;
    ctx.font = "1000 " + size + "px Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(str, 600, y, 1040);
  }
  const color = pink;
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
  text(seconds(cfg.target), 443, 191, yellow);
  text("体内時計で、7を揃えよう！", 545, 46);
  return canvas;
}
function drawResult(ctx, r) {
  const { ink, pink, blue, yellow } = cfg.colors;
  const white = "#fff",
    accent = r.color;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.lineJoin = "round";
  function paint(fill, stroke, width = 0) {
    ctx.fillStyle = fill;
    ctx.fill();
    if (width) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = width;
      ctx.stroke();
    }
  }
  function box(x, y, w, h, rad, fill, line = 0) {
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(x, y, w, h, rad);
    else ctx.rect(x, y, w, h);
    paint(fill, ink, line);
  }
  function label(str, x, y, size, max, fill = ink, outline = 0, stroke = ink) {
    ctx.font =
      "900 " + size + 'px Arial, "Hiragino Kaku Gothic ProN", sans-serif';
    if (outline) {
      ctx.lineWidth = outline;
      ctx.strokeStyle = stroke;
      ctx.strokeText(str, x, y, max);
    }
    ctx.fillStyle = fill;
    ctx.fillText(str, x, y, max);
  }
  function star(x, y, radius, color, points = 5, tilt = 0) {
    ctx.beginPath();
    for (let i = 0; i < points * 2; i++) {
      const a = (i * Math.PI) / points + tilt;
      const d = i % 2 ? radius * (points === 4 ? 0.29 : 0.54) : radius;
      ctx.lineTo(x + Math.sin(a) * d, y - Math.cos(a) * d);
    }
    ctx.closePath();
    paint(color, ink, Math.max(4, radius * 0.09));
  }

  // Sunburst and confetti stay clear of the central score.
  ctx.fillStyle = "#fff5cc";
  ctx.fillRect(0, 0, 1200, 1200);
  for (let i = 0; i < 20; i++) {
    const a = (i * Math.PI) / 10;
    ctx.beginPath();
    ctx.moveTo(600, 525);
    ctx.arc(600, 525, 1000, a, a + Math.PI / 20);
    paint(
      r.jackpot
        ? ["#ffb3cc", "#ffe769", "#a1f5ef", "#d5bbff"][i % 4]
        : "#ffe999",
    );
  }
  for (let i = 0; i < 42; i++) {
    ctx.save();
    ctx.translate(
      i % 2 ? 1190 - ((i * 41) % 205) : 10 + ((i * 41) % 205),
      (i * 137) % 1200,
    );
    ctx.rotate(i * 1.7);
    ctx.fillStyle = [pink, blue, ink, accent][i % 4];
    ctx.fillRect(-7, -19, 14, 38);
    ctx.restore();
  }
  box(365, 46, 470, 78, 39, ink);
  label("Hey!Mommy!  ×  " + r.mode, 600, 88, 36, 405, white);
  label(cfg.title, 600, 200, 76, 1040, blue, 24, white);
  label(cfg.title, 600, 190, 76, 1040, ink, 5);
  star(280, 85, 49, yellow, 5, -0.23);
  star(921, 83, 46, blue, 4);

  // Reels use the game result, never the measured time for the rank.
  const { value: score, run } = reelResult(r);
  const count = score.length - 1;
  const width = 962 / count;
  box(48, 307, 1104, 328, 62, ink);
  box(48, 286, 1104, 328, 62, pink, 13);
  box(86, 324, 1028, 252, 30, ink);
  for (let i = 0; i < 25; i++) {
    for (const y of [306, 594]) {
      ctx.beginPath();
      ctx.arc(108 + i * 41, y, 10, 0, 2 * Math.PI);
      paint("#fffceb", "#ffcd22", 3);
    }
  }
  let x = 99;
  let reelIndex = 0;
  for (const digit of score) {
    if (digit === ".") {
      ctx.beginPath();
      ctx.arc(x + 20, 535, 14, 0, 2 * Math.PI);
      paint(white);
      x += 40;
      continue;
    }
    box(x + 4, 338, width - 8, 224, 15, "#e0daed");
    box(x + 4, 352, width - 8, 195, 12, white);
    const lit = reelIndex < run;
    const color = lit ? pink : ink;
    ctx.save();
    if (lit) {
      ctx.shadowColor = "#ffc400";
      ctx.shadowBlur = 20;
    }
    label(digit, x + width / 2, 461, 205, width - 23, color, 6, color);
    ctx.restore();
    reelIndex++;
    x += width;
  }
  const headline = r.jackpot ? "JACKPOT!!" : r.slot ? "ゲーム結果" : "TIME UP";
  box(435, 254, 330, 73, 36, yellow, 8);
  label(headline, 600, 292, 42, 287);
  star(161, 797, 87, yellow, 5, -0.23);
  star(1039, 809, 87, pink, 5, 0.25);
  star(275, 712, 42, blue, 4);
  star(937, 699, 39, yellow, 4);
  box(506, 656, 188, 58, 29, ink);
  label("R A N K", 600, 687, 34, 157, white);
  ctx.save();
  ctx.translate(600, 840);
  ctx.transform(1, 0, -0.12, 1, 0, 0);
  label(r.rank, 0, 22, 240, 570, ink, 42, white);
  label(r.rank, 0, 18, 240, 570, ink, 25);
  label(r.rank, 0, 0, 240, 570, accent, 24);
  ctx.restore();
  const title = r.award || r.title;
  label(title, 600, 1003, 67, 1040, ink, 17, white);
  label(title, 600, 1003, 67, 1040, ink, 3);
  box(104, 1070, 992, 94, 47, blue, 8);
  label(
    "実測 " + seconds(r.ms) + "秒    ／    誤差 " + delta(r) + "秒",
    600,
    1121,
    45,
    914,
  );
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
