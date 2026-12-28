"use strict";
/* ============================================================
   الإعدادات: عدّل هذا القسم فقط
   ============================================================ */
// الصق هنا رابط Web App من Google Apps Script (ينتهي بـ /exec)
const SHEETS_WEB_APP_URL = "PASTE_YOUR_APPS_SCRIPT_WEB_APP_URL_HERE";

// كل الأسعار أمثلة افتراضية بالليرة التركية، وليست أسعار المتجر
const PRICING = {
  size: { s: 1450, m: 2250, l: 3400 },
  frame: { walnut: 0, gold: 250 },
  customText: 200,                       // تُضاف للتصميم حسب الطلب فقط
  wholesaleMin: 5,
  wholesaleTiers: [[20, .22], [5, .15]]  // [من كمية، نسبة الخصم]
};

const SHAPES = {
  h: { name: "أفقي",  ratio: 2,     sizes: { s: "50×25", m: "60×30", l: "80×40" }, icon: [40, 20] },
  v: { name: "عمودي", ratio: 2 / 3, sizes: { s: "20×30", m: "30×45", l: "40×60" }, icon: [22, 33] },
  q: { name: "مربع",  ratio: 1,     sizes: { s: "30×30", m: "40×40", l: "50×50" }, icon: [28, 28] }
};
const SIZES  = { s: "صغير", m: "وسط", l: "كبير" };
const THEMES = { burgundy: "سجاد عنّابي كلاسيكي", navy: "كحلي مزخرف", cream: "بيج/وردي هادئ", kilim: "كليم هندسي ملوّن" };
const FRAMES = { walnut: "خشب جوزي داكن", gold: "ذهبي معتّق" };
const TYPES  = { retail: "تجزئة", wholesale: "جملة" };

const READY = [
  { id: "R1", text: "وما كان ربّك نسيًّا",                     shape: "h", theme: "burgundy", frame: "gold",   size: "m" },
  { id: "R2", text: "ولسوف\nيعطيك\nربّك\nفترضى",               shape: "v", theme: "kilim",    frame: "walnut", size: "s" },
  { id: "R3", text: "حاجةٌ في النفس يا ربّ\nفاقضها يا خير قاضٍ", shape: "q", theme: "navy",     frame: "walnut", size: "m" },
  { id: "R4", text: "إنّ ربّي لطيفٌ لما يشاء",                 shape: "h", theme: "cream",    frame: "gold",   size: "l" }
];
const IDEAS  = ["وكلّ داجيةٍ يومًا لإشراق", "ربّ اشرح لي صدري", "على قدر أهل العزم تأتي العزائم"];
const CITIES = ["إسطنبول","أنقرة","إزمير","بورصة","أنطاليا","غازي عنتاب","شانلي أورفا","هاتاي","مرسين","أضنة","قونية","قيصري","كوجالي","سكاريا","طرابزون","يالوفا","سامسون","إسكي شهير","ديار بكر","ماردين","كيليس","دنيزلي","موغلا","مانيسا","تكيرداغ"];

/* ============================================================
   رسم السجادة: كل نقطة لون = عقدة نسيج
   ============================================================ */
const PALETTES = {
  burgundy: ["#6B1A2A","#3B1019","#9C3438","#D8B98E","#23304E","#8A5A34"],
  navy:     ["#1C2947","#111A30","#C9B79A","#8F3A43","#5F7B98","#7E8A6A"],
  cream:    ["#E8DDCB","#B9646C","#7B3148","#5C7990","#8C9574","#D09A74","#F4EDE0"],
  kilim:    ["#B4422F","#E0CDA9","#4E7480","#83803F","#5A3437","#D98A4A","#2F2A33"]
};
function makeCanvas(w, h) { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; }
function seeded(a) { return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

function stepDiamond(g, cx, cy, rx, ry, step, color) {
  g.fillStyle = color;
  for (let y = -ry; y <= ry; y++) {
    const band = Math.floor(Math.abs(y) / step) * step;
    const w = Math.round(rx * (1 - band / (ry + 1)));
    if (w > 0) g.fillRect(cx - w, cy + y, w * 2 + 1, 1);
  }
}
function flower(g, x, y, r, n, outer, inner, heart, rot = 0) {
  [[r, outer, .62], [r * .66, inner, .5]].forEach(([len, color, fat]) => {
    g.fillStyle = color;
    for (let i = 0; i < n; i++) {
      const a = rot + i * Math.PI * 2 / n;
      g.beginPath(); g.ellipse(x + Math.cos(a) * len * .55, y + Math.sin(a) * len * .55, len * .5, len * .5 * fat, a, 0, 7); g.fill();
    }
  });
  g.fillStyle = heart; g.beginPath(); g.arc(x, y, r * .22, 0, 7); g.fill();
}
function leaf(g, x, y, len, a, color) {
  g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = color; g.beginPath(); g.moveTo(0, 0);
  g.quadraticCurveTo(len * .5, -len * .42, len, 0); g.quadraticCurveTo(len * .5, len * .3, 0, 0); g.fill(); g.restore();
}
function ring(g, w, h, off, t, color) {
  g.fillStyle = color;
  g.fillRect(off, off, w - 2 * off, t); g.fillRect(off, h - off - t, w - 2 * off, t);
  g.fillRect(off, off, t, h - 2 * off); g.fillRect(w - off - t, off, t, h - 2 * off);
}
function along(w, h, inset, pitch, fn) {   // يوزّع الزخرفة على الحواف بتناظر
  const nx = Math.max(2, Math.round((w - 2 * inset) / pitch)), ny = Math.max(2, Math.round((h - 2 * inset) / pitch));
  for (let i = 0; i <= nx; i++) { const x = Math.round(inset + i * (w - 2 * inset - 1) / nx); fn(x, inset, i); fn(x, h - inset - 1, i); }
  for (let i = 1; i < ny; i++)  { const y = Math.round(inset + i * (h - 2 * inset - 1) / ny); fn(inset, y, i); fn(w - inset - 1, y, i); }
}
const WEAVERS = {
  burgundy(g, w, h, p) {
    g.fillStyle = p[0]; g.fillRect(0, 0, w, h);
    const s = 28, cx = w >> 1, cy = h >> 1;
    for (let j = -12; j <= 12; j++) for (let i = -16; i <= 16; i++) {
      const x = cx + i * s + (j & 1 ? s / 2 : 0), y = cy + j * s / 2;
      stepDiamond(g, x, y, 11, 11, 2, p[1]); stepDiamond(g, x, y, 9, 9, 2, (i + j) & 1 ? p[2] : p[4]);
      stepDiamond(g, x, y, 5, 5, 1, p[3]); stepDiamond(g, x, y, 3, 3, 1, p[0]);
    }
    ring(g, w, h, 0, 15, p[1]); ring(g, w, h, 1, 1, p[3]); ring(g, w, h, 3, 9, p[2]); ring(g, w, h, 13, 1, p[3]);
    along(w, h, 7, 12, (x, y, i) => { stepDiamond(g, x, y, 4, 4, 1, i & 1 ? p[4] : p[1]); stepDiamond(g, x, y, 2, 2, 1, p[3]); });
  },
  navy(g, w, h, p) {
    g.fillStyle = p[0]; g.fillRect(0, 0, w, h);
    const s = 34, cx = w / 2, cy = h / 2; g.lineWidth = 1.3;
    for (let j = -9; j <= 9; j++) for (let i = -13; i <= 13; i++) {
      const x = cx + i * s + (j & 1 ? s / 2 : 0), y = cy + j * s * .56;
      g.strokeStyle = p[4];
      [-1, 1].forEach(d => { g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + d * 10, y - 2, x + d * 6, y + 14, x + d * s / 2, y + s * .56); g.stroke(); });
      leaf(g, x + 6, y + 6, 7, .5, p[5]); leaf(g, x - 6, y + 6, 7, Math.PI - .5, p[5]);
      (i + j) & 1 ? flower(g, x, y, 7.5, 6, p[2], p[3], p[2]) : flower(g, x, y, 6.5, 5, p[4], p[2], p[3], -Math.PI / 2);
    }
    ring(g, w, h, 0, 16, p[1]); ring(g, w, h, 1, 1, p[2]); ring(g, w, h, 14, 1, p[2]);
    along(w, h, 7, 15, (x, y, i) => i & 1 ? flower(g, x, y, 5.5, 5, p[3], p[2], p[1]) : stepDiamond(g, x, y, 3, 3, 1, p[4]));
  },
  cream(g, w, h, p) {
    g.fillStyle = p[0]; g.fillRect(0, 0, w, h);
    const s = 64, cx = w / 2, cy = h / 2; g.lineCap = "round";
    for (let j = -5; j <= 5; j++) for (let i = -8; i <= 8; i++) {
      g.save(); g.translate(cx + i * s + s / 2, cy + j * s + s / 2); g.scale((i + j) & 1 ? -1 : 1, 1);
      g.strokeStyle = p[4]; g.lineWidth = 2.2;
      g.beginPath(); g.moveTo(-32, 32); g.bezierCurveTo(-6, 34, -28, -16, 0, -6); g.bezierCurveTo(26, 4, 6, -32, 32, -32); g.stroke();
      g.strokeStyle = p[2]; g.lineWidth = 2;
      g.beginPath(); g.arc(16, 17, 12, 1, 5.2); g.stroke();
      [[-20,19,19,-2.5,3],[-17,24,15,.2,4],[-25,4,16,-.9,4],[8,-8,18,.75,2],[13,-19,17,-2.7,5],[22,-25,14,.9,3],[6,24,15,2.7,2],[10,28,16,.1,5],[25,24,14,-.5,3],[-6,10,14,1.3,3]]
        .forEach(([x, y, l, a, c]) => leaf(g, x, y, l, a, p[c]));
      flower(g, -5, -9, 19, 7, p[1], p[6], p[2], .3); flower(g, -5, -9, 9, 6, p[5], p[1], p[6]);
      flower(g, 21, 11, 10, 5, p[5], p[1], p[6]);
      flower(g, -25, -26, 8, 5, p[3], p[6], p[5]);
      g.restore();
    }
  },
  kilim(g, w, h, p) {
    const sx = 50, sy = 62, cx = w >> 1, cy = h >> 1, grounds = [p[0], p[4], p[2], p[5]];
    g.fillStyle = p[4]; g.fillRect(0, 0, w, h);
    for (let j = -8; j <= 8; j++) for (let i = -10; i <= 10; i++) {
      const x = cx + i * sx + (j & 1 ? sx / 2 : 0), y = cy + j * sy / 2, k = ((i * 2 + (j & 1) + j) % 4 + 4) % 4;
      stepDiamond(g, x, y, 25, 31, 5, grounds[k]);
      stepDiamond(g, x, y, 18, 22, 4, p[1]); stepDiamond(g, x, y, 14, 17, 3, k & 1 ? p[0] : p[3]);
      stepDiamond(g, x, y, 9, 11, 2, p[6]); stepDiamond(g, x, y, 6, 8, 2, p[5]); stepDiamond(g, x, y, 2, 3, 1, p[1]);
    }
  }
};
const rugCache = new Map();
function weave(theme, w, h) {
  const key = theme + w + "x" + h;
  if (rugCache.has(key)) return rugCache.get(key);
  const pal = PALETTES[theme], small = makeCanvas(w, h), g = small.getContext("2d", { willReadFrequently: true });
  WEAVERS[theme](g, w, h, pal);
  const rgb = pal.map(c => [1, 3, 5].map(i => parseInt(c.substr(i, 2), 16)));
  const img = g.getImageData(0, 0, w, h), d = img.data, rnd = seeded(7);
  let band = 0;
  for (let y = 0; y < h; y++) {
    band = band * .9 + (rnd() - .5) * 3;                       // تفاوت الصبغة بين الصفوف
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4; let best = rgb[0], bd = 1e9;
      for (const c of rgb) { const e = (d[i] - c[0]) ** 2 + (d[i + 1] - c[1]) ** 2 + (d[i + 2] - c[2]) ** 2; if (e < bd) { bd = e; best = c; } }
      const n = band + (rnd() - .5) * 20;
      d[i] = best[0] + n; d[i + 1] = best[1] + n; d[i + 2] = best[2] + n;
    }
  }
  g.putImageData(img, 0, 0);
  const K = 4, big = makeCanvas(w * K, h * K), b = big.getContext("2d");
  b.imageSmoothingEnabled = false; b.drawImage(small, 0, 0, w * K, h * K);
  const knot = makeCanvas(K, K), kx = knot.getContext("2d");
  kx.fillStyle = "rgba(0,0,0,.2)"; kx.fillRect(0, K - 1, K, 1); kx.fillStyle = "rgba(0,0,0,.1)"; kx.fillRect(0, 0, 1, K);
  kx.fillStyle = "rgba(255,255,255,.1)"; kx.fillRect(1, 0, K - 1, 1);
  b.fillStyle = b.createPattern(knot, "repeat"); b.fillRect(0, 0, w * K, h * K);
  if (rugCache.size > 24) rugCache.clear();
  rugCache.set(key, big);
  return big;
}

/* الإطار: أربع قطع خشب تلتقي بزاوية 45 */
const MOULD = {
  walnut: [[0,"#1F110A"],[.08,"#4A2D1D"],[.3,"#5D3A26"],[.62,"#412617"],[.86,"#331C11"],[1,"#170C07"]],
  gold:   [[0,"#51300F"],[.08,"#B37A33"],[.24,"#E3B469"],[.4,"#B37A35"],[.55,"#8A5420"],[.72,"#CF994C"],[.88,"#97622A"],[1,"#38200B"]]
};
function drawFrame(c, W, H, f, kind) {
  const sides = [
    { pts: [[0,0],[W,0],[W-f,f],[f,f]],         grad: [0,0,0,f],     len: W, horiz: true,  shade: 0 },
    { pts: [[W,0],[W,H],[W-f,H-f],[W-f,f]],     grad: [W,0,W-f,0],   len: H, horiz: false, shade: .1, at: W - f },
    { pts: [[0,H],[W,H],[W-f,H-f],[f,H-f]],     grad: [0,H,0,H-f],   len: W, horiz: true,  shade: .16, at: H - f },
    { pts: [[0,0],[0,H],[f,H-f],[f,f]],         grad: [0,0,f,0],     len: H, horiz: false, shade: .05 }
  ];
  const rnd = seeded(kind === "gold" ? 3 : 11);
  sides.forEach(s => {
    c.save(); c.beginPath(); s.pts.forEach((q, i) => i ? c.lineTo(...q) : c.moveTo(...q)); c.closePath(); c.clip();
    const g = c.createLinearGradient(...s.grad); MOULD[kind].forEach(([o, col]) => g.addColorStop(o, col));
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    const n = Math.round(s.len / 5);
    for (let i = 0; i < n; i++) {
      const a = rnd() * s.len, b = (s.at || 0) + rnd() * f, L = kind === "gold" ? 1 + rnd() * 5 : 20 + rnd() * 110;
      c.fillStyle = kind === "gold" ? `rgba(50,30,8,${.1 + rnd() * .3})` : (rnd() > .5 ? "rgba(20,9,4,.22)" : "rgba(170,115,78,.13)");
      s.horiz ? c.fillRect(a, b, L, 1.2) : c.fillRect(b, a, 1.2, L);
    }
    c.fillStyle = `rgba(0,0,0,${s.shade})`; c.fillRect(0, 0, W, H); c.restore();
  });
  c.strokeStyle = "rgba(0,0,0,.35)"; c.lineWidth = 1;
  [[0,0,f,f],[W,0,W-f,f],[0,H,f,H-f],[W,H,W-f,H-f]].forEach(([a,b,x,y]) => { c.beginPath(); c.moveTo(a,b); c.lineTo(x,y); c.stroke(); });
}

/* العبارة: يختار أفضل تقسيم للأسطر وأكبر حجم يناسب المساحة */
// في Aref Ruqaa تلتبس نقطة الباء في كلمات مثل «ربّي» و«أبي»، فنرسم هذه العبارات بخط Gulzar
const RUQAA = '"Aref Ruqaa","Geeza Pro","Traditional Arabic",serif';
const unclearBa = t => /(^|[^\u0621-\u064A\u064B-\u0652]|[اأإآدذرزوؤةء][\u064B-\u0652]*)ب[\u064B-\u0652]*(ن[\u064B-\u0652]*)?[يى][\u064B-\u0652]*(?![\u0621-\u064A])/.test(t);
function fitText(c, text, maxW, maxH) {
  const alt = unclearBa(text), font = px => alt ? `400 ${px}px Gulzar,${RUQAA}` : `700 ${px}px ${RUQAA}`, LH = alt ? 1.62 : 1.42;
  c.font = font(100);
  const wid = s => c.measureText(s).width / 100;
  const typed = text.split("\n").map(s => s.trim().replace(/\s+/g, " ")).filter(Boolean);
  const options = [];
  if (typed.length > 1) options.push(typed);
  else {
    const words = (typed[0] || "").split(" ");
    for (let n = 1; n <= Math.min(words.length, 8); n++) {
      const target = wid(words.join(" ")) / n, lines = [[]];
      words.forEach((w, i) => {
        const cur = lines[lines.length - 1], next = wid([...cur, w].join(" "));
        const left = words.length - i, need = n - lines.length;
        if (cur.length && lines.length < n && (next - target > target - wid(cur.join(" ")) || left <= need)) lines.push([w]); else cur.push(w);
      });
      options.push(lines.map(l => l.join(" ")));
    }
  }
  let best = { px: 0 };
  options.forEach(lines => { const px = Math.min(maxW / Math.max(...lines.map(wid)), maxH / (lines.length * LH)); if (px > best.px) best = { px, lines }; });
  best.px = Math.min(best.px, maxH * .62);
  c.font = font(best.px); best.lh = best.px * LH; best.bold = alt;
  return best;
}

const PLAQUE = { h: [.72, .46], v: [.5, .8], q: [.62, .56] };
/* o: ratio, theme, frame, text, short(px), knots, plaque, progress(0..1), ghost */
function drawPiece(cv, o) {
  const r = o.ratio, S = o.short || 560, W = Math.round(r >= 1 ? S * r : S), H = Math.round(r >= 1 ? S : S / r);
  if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
  const c = cv.getContext("2d"), f = Math.round(S * (o.frameW || .085)), iw = W - 2 * f, ih = H - 2 * f;
  const u = (o.knots || (r === 1 ? 190 : 150)) / Math.min(iw, ih), rug = weave(o.theme, Math.round(iw * u), Math.round(ih * u)), p = o.progress ?? 1;
  c.clearRect(0, 0, W, H);
  if (p < 1) {                                                  // خيوط السداة قبل النسج
    c.fillStyle = "#E4D8C2"; c.fillRect(f, f, iw, ih); c.fillStyle = "rgba(110,80,50,.25)";
    for (let x = f; x < W - f; x += 5) c.fillRect(x, f, 1.5, ih);
  }
  c.imageSmoothingQuality = "high";
  c.save(); c.beginPath(); c.rect(f, f + ih * (1 - p), iw, ih * p); c.clip(); c.drawImage(rug, f, f, iw, ih); c.restore();

  const [pw, ph] = o.plaque || [.7, .5], w = iw * pw, h = ih * ph, x = f + (iw - w) / 2, y = f + (ih - h) / 2;
  c.fillStyle = "#EBDCCD"; c.fillRect(x, y, w, h);
  c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip();
  const rnd = seeded(21); c.lineWidth = 1.1;
  for (let i = 0; i < w * h / 700; i++) {                       // ألياف الورق
    const a = x + rnd() * w, b = y + rnd() * h; c.strokeStyle = rnd() > .4 ? "rgba(255,252,245,.5)" : "rgba(165,125,100,.14)";
    c.beginPath(); c.moveTo(a, b); c.quadraticCurveTo(a + rnd() * 18 - 9, b + rnd() * 18 - 9, a + rnd() * 34 - 17, b + rnd() * 26 - 13); c.stroke();
  }
  c.restore();
  c.strokeStyle = "#BF7C68"; c.lineWidth = Math.max(1.5, S * .004); c.strokeRect(x, y, w, h);
  c.lineWidth = 1; c.strokeRect(x + S * .012, y + S * .012, w - S * .024, h - S * .024);

  if (o.text) {
    const t = fitText(c, o.text, w * .87, h * .84);
    if (t.lines) {
      c.direction = "rtl"; c.textAlign = "center"; c.fillStyle = o.ghost ? "rgba(27,16,13,.28)" : "#1B100D";
      const a = c.measureText(t.lines[0]).actualBoundingBoxAscent, b = c.measureText(t.lines[t.lines.length - 1]).actualBoundingBoxDescent;
      const top = y + (h - (a + b + (t.lines.length - 1) * t.lh)) / 2 + a;
      c.strokeStyle = c.fillStyle; c.lineWidth = t.px * .022; c.lineJoin = "round";   // سماكة أقرب لقلم الخطاط
      t.lines.forEach((l, i) => { c.fillText(l, x + w / 2, top + i * t.lh); if (t.bold) c.strokeText(l, x + w / 2, top + i * t.lh); });
    }
  }
  [[f, f, 0, 1], [f, f, 1, 0]].forEach(([a, b, dx, dy]) => {    // ظل الإطار على القماش
    const s = f * .35, g = c.createLinearGradient(a, b, a + dx * s, b + dy * s);
    g.addColorStop(0, "rgba(0,0,0,.42)"); g.addColorStop(1, "rgba(0,0,0,0)"); c.fillStyle = g; c.fillRect(a, b, dx ? s : iw, dy ? s : ih);
  });
  drawFrame(c, W, H, f, o.frame);
}
const calm = matchMedia("(prefers-reduced-motion: reduce)");
const running = new WeakMap();
function weaveIn(cv, o, ms) {
  cancelAnimationFrame(running.get(cv));
  if (calm.matches || document.hidden) return drawPiece(cv, o);
  const t0 = performance.now();
  (function tick(now) {
    const k = Math.min(1, Math.max(0, (now - t0) / ms)); drawPiece(cv, { ...o, progress: 1 - (1 - k) ** 2 });
    if (k < 1) running.set(cv, requestAnimationFrame(tick));
  })(t0);
}

/* ============================================================
   الحالة والسعر
   ============================================================ */
const $ = id => document.getElementById(id);
const money = n => Math.round(n).toLocaleString("en-US") + "\u00A0₺";
const first = { ...READY[0] };
const state = { text: first.text, shape: first.shape, theme: first.theme, frame: first.frame, size: first.size, type: "retail", qty: 1 };
const flat = s => s.trim().replace(/\s+/g, " ");
const dims = s => SHAPES[s.shape].sizes[s.size];
const isReady = s => READY.find(r => ["shape","theme","frame","size"].every(k => r[k] === s[k]) && flat(r.text) === flat(s.text));

function quote(s) {
  const ready = isReady(s), unit = PRICING.size[s.size] + PRICING.frame[s.frame] + (ready ? 0 : PRICING.customText);
  const rate = s.type === "wholesale" ? (PRICING.wholesaleTiers.find(([min]) => s.qty >= min) || [0, 0])[1] : 0;
  const sub = unit * s.qty, off = Math.round(sub * rate);
  return { ready, unit, sub, rate, off, total: sub - off };
}
function fillRows(el, rows) {
  el.replaceChildren(...rows.map(([k, v, cls]) => {
    const d = document.createElement("div"), a = document.createElement("dt"), b = document.createElement("dd"), i = document.createElement("bdi");
    if (cls) d.className = cls; a.textContent = k; i.textContent = v; b.append(i); d.append(a, b); return d;
  }));
}
function priceRows(s) {
  const q = quote(s), rows = [["لوحة " + SHAPES[s.shape].name + "ة " + { s: "صغيرة", m: "وسط", l: "كبيرة" }[s.size] + "، " + dims(s) + "\u00A0سم", money(PRICING.size[s.size])]];
  rows.push(["إطار " + FRAMES[s.frame], PRICING.frame[s.frame] ? "+ " + money(PRICING.frame[s.frame]) : "ضمن السعر"]);
  if (!q.ready) rows.push(["تنفيذ حسب الطلب", "+ " + money(PRICING.customText)]);
  if (s.qty > 1) rows.push(["سعر القطعة", money(q.unit)], ["الكمية", "× " + s.qty]);
  if (q.off) rows.push(["المجموع قبل الخصم", money(q.sub)], ["خصم الجملة " + Math.round(q.rate * 100) + "%", "− " + money(q.off)]);
  rows.push(["الشحن داخل تركيا", "مجاني حاليًا"], ["الإجمالي (تقديري للتأكيد)", money(q.total), "sum"]);
  return rows;
}

function livePiece() {
  const sh = SHAPES[state.shape], empty = !flat(state.text);
  return { ratio: sh.ratio, theme: state.theme, frame: state.frame, plaque: PLAQUE[state.shape], text: empty ? "عبارتك هنا" : state.text, ghost: empty };
}
function render(animate) {
  const cv = $("live"), piece = livePiece();
  if (animate) weaveIn(cv, piece, 650); else { cancelAnimationFrame(running.get(cv)); drawPiece(cv, piece); }
  sizeLive();
  cv.setAttribute("aria-label", `معاينة لوحة ${SHAPES[state.shape].name}ة، ${THEMES[state.theme]}، إطار ${FRAMES[state.frame]}، بعبارة: ${flat(state.text) || "لم تُكتب بعد"}`);
  $("count").textContent = state.text.length + " / 80";
  $("priceTop").textContent = money(quote(state).total);
  fillRows($("bill"), priceRows(state));
  document.querySelectorAll("#sizeOpts small").forEach(el => el.textContent = SHAPES[state.shape].sizes[el.dataset.size] + " سم");
  $("qtyHint").textContent = state.type === "wholesale" ? `أقل كمية للجملة ${PRICING.wholesaleMin} قطع. الخصم 15%، ويصبح 22% من 20 قطعة.` : `للطلب من ${PRICING.wholesaleMin} قطع فأكثر، اختر «جملة» ليظهر الخصم.`;
}
function sizeLive() {                 // المقاس الأكبر يظهر أكبر على الجدار
  const box = $("fit"), cv = $("live"), r = SHAPES[state.shape].ratio, k = { s: .76, m: .88, l: 1 }[state.size];
  const w = Math.min(box.clientWidth, box.clientHeight * r) * k;
  cv.style.width = w + "px"; cv.style.height = w / r + "px";
}

/* ============================================================
   بناء الواجهة
   ============================================================ */
function radios(boxId, name, list, inner) {
  Object.entries(list).forEach(([val, label]) => {
    const l = document.createElement("label"), i = document.createElement("input"), t = document.createElement("span");
    l.className = "opt"; i.type = "radio"; i.name = name; i.value = val; t.textContent = label.name || label;
    l.append(i); inner && inner(l, val); l.append(t);
    if (name === "size") { const s = document.createElement("small"); s.dataset.size = val; s.dir = "rtl"; l.append(s); }
    i.addEventListener("change", () => {
      state[name] = val;
      if (name === "type") setQty(val === "wholesale" ? Math.max(state.qty, PRICING.wholesaleMin) : 1);
      $("prefill").hidden = true; render(name === "theme");
    });
    $(boxId).append(l);
  });
}
function syncInputs() {
  ["shape","theme","frame","size","type"].forEach(n => document.querySelector(`input[name=${n}][value=${state[n]}]`).checked = true);
  $("phrase").value = state.text; $("qty").value = state.qty;
}
function setQty(n) {
  const min = state.type === "wholesale" ? PRICING.wholesaleMin : 1;
  state.qty = Math.min(500, Math.max(min, n || min)); $("qty").value = state.qty; render();
}
const digits = s => s.replace(/[٠-٩]/g, d => "٠١٢٣٤٥٦٧٨٩".indexOf(d)).replace(/[۰-۹]/g, d => "۰۱۲۳۴۵۶۷۸۹".indexOf(d));

function build() {
  radios("shapeOpts", "shape", SHAPES, (l, v) => { const i = document.createElement("i"); [i.style.width, i.style.height] = SHAPES[v].icon.map(n => n + "px"); l.append(i); });
  radios("themeOpts", "theme", THEMES, (l, v) => { l.classList.add("sw"); const c = makeCanvas(520, 130), g = c.getContext("2d"), r = weave(v, 300, 150); g.drawImage(r, 80, 0, 760, 190, 0, 0, 520, 130); c.setAttribute("aria-hidden", "true"); l.append(c); });
  radios("frameOpts", "frame", FRAMES, (l, v) => { l.classList.add("sw"); const c = makeCanvas(520, 130); drawFrame(c.getContext("2d"), 640, 700, 130, v); c.setAttribute("aria-hidden", "true"); l.append(c); });
  radios("sizeOpts", "size", SIZES);
  radios("typeOpts", "type", TYPES);
  CITIES.forEach(c => $("city").append(new Option(c, c))); $("city").append(new Option("مدينة أخرى", "other"));
  $("city").addEventListener("change", () => { clearErr("city"); clearErr("cityOther"); $("cityOtherBox").hidden = $("city").value !== "other"; });

  IDEAS.forEach(t => { const b = document.createElement("button"); b.type = "button"; b.textContent = t; b.onclick = () => { state.text = $("phrase").value = t; $("prefill").hidden = true; clearErr("phrase"); render(); }; $("ideas").append(b); });

  READY.forEach(r => {
    const el = document.createElement("article"); el.className = "item";
    el.innerHTML = `<div class="stand"><canvas role="img"></canvas></div><div class="cap"><h3></h3><p class="spec"></p><p class="cost"><bdi></bdi> <small>تقديري</small></p><button type="button" class="btn">اطلب الجاهزة</button></div>`;
    const name = flat(r.text);
    el.querySelector("canvas").setAttribute("aria-label", "لوحة بعبارة: " + name);
    el.querySelector("h3").textContent = name; if (unclearBa(name)) el.querySelector("h3").style.font = "400 1.3rem/1.85 Gulzar," + RUQAA;
    el.querySelector(".spec").textContent = `${dims(r)} سم، ${THEMES[r.theme]}، إطار ${FRAMES[r.frame]}`;
    el.querySelector("bdi").textContent = money(PRICING.size[r.size] + PRICING.frame[r.frame]);
    const b = el.querySelector("button"); b.setAttribute("aria-label", "اطلب الجاهزة: " + name);
    b.onclick = () => {
      Object.assign(state, { text: r.text, shape: r.shape, theme: r.theme, frame: r.frame, size: r.size, type: "retail", qty: 1 });
      syncInputs(); clearErr("phrase"); render(true);
      const n = $("prefill"), a = document.createElement("a"); a.href = "#details"; a.textContent = "أكمل بياناتك";
      n.replaceChildren(`جهّزنا لك «${name}» كما هي. `, a, " أو عدّل ما تريد."); n.hidden = false;
      $("order").scrollIntoView();
    };
    el.querySelector("canvas")._piece = { ratio: SHAPES[r.shape].ratio, theme: r.theme, frame: r.frame, text: r.text, plaque: PLAQUE[r.shape] };
    $("shelf").append(el);
  });

  $("phrase").addEventListener("input", e => { state.text = e.target.value; $("prefill").hidden = true; clearErr("phrase"); render(); });
  $("plus").onclick = () => setQty(state.qty + 1);
  $("minus").onclick = () => setQty(state.qty - 1);
  $("qty").addEventListener("change", e => setQty(parseInt(digits(e.target.value), 10)));
  $("qty").addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); e.target.blur(); } });
  ["name","phone","cityOther"].forEach(id => $(id).addEventListener("input", () => clearErr(id)));
  $("name").addEventListener("change", e => { e.target.value = cleanName(e.target.value); });
  $("phone").addEventListener("input", e => { const v = digits(e.target.value); if (v !== e.target.value) e.target.value = v; });
  syncInputs();
}
function heroPiece() {
  const narrow = matchMedia("(max-width:640px)").matches;
  return { ratio: narrow ? .86 : 2.25, theme: "burgundy", frame: "gold", short: narrow ? 760 : 900, knots: narrow ? 130 : 190, frameW: narrow ? .06 : .062, plaque: narrow ? [.68, .72] : [.76, .54] };
}
function drawAll() { document.querySelectorAll("#shelf canvas").forEach(c => drawPiece(c, c._piece)); render(); }

/* ============================================================
   التحقق والدفع التجريبي والإرسال
   ============================================================ */
function clearErr(id) { $(id).removeAttribute("aria-invalid"); $(id + "Err").hidden = true; }
function setErr(id, msg) { $(id).setAttribute("aria-invalid", "true"); $(id + "Err").textContent = msg; $(id + "Err").hidden = false; }
function normPhone(v) {
  let d = digits(v).replace(/\D/g, "").replace(/^00/, "");
  if (d.startsWith("90")) d = d.slice(2); d = d.replace(/^0/, "");
  return /^5\d{9}$/.test(d) ? `+90 ${d.slice(0,3)} ${d.slice(3,6)} ${d.slice(6,8)} ${d.slice(8)}` : null;
}
// يبقي الحروف والمسافات والشرطة والنقطة، ويزيل الرموز العالقة مثل = أو +
const cleanName = v => flat(v.normalize("NFC").replace(/[^\p{L}\p{M}\s'’.\-]/gu, "")).replace(/^[\s'’.\-]+|[\s'’\-]+$/g, "");
const cityValue = () => $("city").value === "other" ? cleanName($("cityOther").value) : $("city").value;
function validate() {
  const bad = [];
  if (!flat(state.text)) bad.push(["phrase", "اكتب العبارة التي تريدها على اللوحة"]);
  if (cleanName($("name").value).length < 2) bad.push(["name", "اكتب اسمك"]);
  if (!normPhone($("phone").value)) bad.push(["phone", "اكتب رقم جوال تركي من 10 أرقام يبدأ بـ 5"]);
  if (!$("city").value) bad.push(["city", "اختر مدينتك"]);
  else if (cityValue().length < 2) bad.push(["cityOther", "اكتب اسم مدينتك"]);
  ["phrase","name","phone","city","cityOther"].forEach(clearErr); bad.forEach(b => setErr(...b));
  if (bad.length) $(bad[0][0]).focus();
  return !bad.length;
}
let order = null;
function newOrder() {
  const q = quote(state), d = new Date(), z = n => String(n).padStart(2, "0");
  return {
    orderId: `DYR-${String(d.getFullYear()).slice(2)}${z(d.getMonth() + 1)}${z(d.getDate())}-${Math.random().toString(36).slice(2, 6).toUpperCase().padEnd(4, "X")}`,
    source: q.ready ? "قطعة جاهزة " + q.ready.id : "حسب الطلب",
    phrase: state.text.split("\n").map(flat).filter(Boolean).join(" / "),
    shape: SHAPES[state.shape].name, theme: THEMES[state.theme], frame: FRAMES[state.frame],
    size: `${SIZES[state.size]} (${dims(state)}\u00A0سم)`,
    orderType: TYPES[state.type], quantity: state.qty, unitPrice: q.unit, discount: q.off, total: q.total,
    name: cleanName($("name").value), phone: normPhone($("phone").value), city: cityValue(), notes: $("notes").value.trim()
  };
}
const orderRows = o => [["العبارة", o.phrase.replaceAll(" / ", " ")], ["اللوحة", `${o.shape}، ${o.size}`], ["السجاد", o.theme], ["الإطار", o.frame], ["الطلب", `${o.orderType}، العدد ${o.quantity}`], ["الاسم", o.name], ["المدينة", o.city],
  ...(o.quantity > 1 ? [["سعر القطعة", money(o.unitPrice)]] : []), ...(o.discount ? [["المجموع قبل الخصم", money(o.unitPrice * o.quantity)], ["خصم الجملة", "− " + money(o.discount)]] : []),
  ["الإجمالي (تقديري للتأكيد)", money(o.total), "sum"]];
const summary = o => ["طلب ديار " + o.orderId, "المصدر: " + o.source, "العبارة: " + o.phrase, "الشكل: " + o.shape, "المقاس: " + o.size, "السجاد: " + o.theme, "الإطار: " + o.frame,
  "نوع الطلب: " + o.orderType, "الكمية: " + o.quantity, o.quantity > 1 && "سعر القطعة: " + money(o.unitPrice), o.discount && "خصم الجملة: " + money(o.discount), "الإجمالي التقديري: " + money(o.total), "الاسم: " + o.name, "الجوال: " + o.phone, "المدينة: " + o.city, o.notes && "ملاحظات: " + o.notes, "الدفع: تجريبي، لم يُدفع أي مبلغ"].filter(Boolean).join("\n");

async function sendToSheet(o) {
  if (!/^https?:\/\//.test(SHEETS_WEB_APP_URL)) return "unlinked";
  const stop = new AbortController(), timer = setTimeout(() => stop.abort(), 20000);
  try {
    // text/plain يتجنب طلب preflight الذي لا يدعمه Apps Script
    const res = await fetch(SHEETS_WEB_APP_URL, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(o), signal: stop.signal });
    return (await res.json()).ok ? "sent" : "failed";
  } catch (e) { console.warn("Sheet sync failed:", e); return "failed"; }
  finally { clearTimeout(timer); }
}
async function submitOrder(btn) {
  const label = btn.textContent; btn.disabled = true; btn.textContent = "جارٍ الإرسال…"; $("back").disabled = true;
  const result = await sendToSheet(order);
  btn.disabled = $("back").disabled = false; btn.textContent = label;
  const ok = result === "sent", st = $("status");
  const id = document.createElement("bdi"); id.className = "oid"; id.textContent = order.orderId;
  $("doneTitle").replaceChildren(ok ? "وصل طلبك " : result === "failed" ? "لم يكتمل إرسال الطلب " : "ملخص طلبك ", id);
  st.className = "status " + (ok ? "ok" : result === "failed" ? "bad" : "");
  st.textContent = ok ? "أُضيف الطلب إلى جدول المتجر. سيتواصل معك المتجر لتأكيد السعر والتصميم."
    : result === "failed" ? "لم يؤكد جدول المتجر وصول الطلب. أعد الإرسال، أو انسخ الملخص وأرسله للمتجر."
    : "وضع العرض: هذا طلب تجريبي ولم يُرسل إلى المتجر. يمكنك نسخ ملخصه.";
  $("retry").hidden = result !== "failed"; $("copy").classList.toggle("quiet", result === "failed");
  fillRows($("doneRows"), orderRows(order)); $("copyBox").hidden = true;
  $("stepPay").hidden = true; $("stepDone").hidden = false; $("pay").setAttribute("aria-labelledby", "doneTitle"); $("doneTitle").focus(); $("pay").scrollTop = 0;
}
$("form").addEventListener("submit", e => {
  e.preventDefault(); if (!validate()) return;
  order = newOrder(); fillRows($("payRows"), orderRows(order));
  $("stepPay").hidden = false; $("stepDone").hidden = true; $("pay").setAttribute("aria-labelledby", "payTitle"); $("pay").showModal(); $("payTitle").focus(); $("pay").scrollTop = 0;
});
$("pay").addEventListener("cancel", e => { if ($("confirm").disabled || $("retry").disabled) e.preventDefault(); });
$("back").onclick = () => $("pay").close();
$("confirm").onclick = e => submitOrder(e.currentTarget);
$("retry").onclick = e => submitOrder(e.currentTarget);      // نفس رقم الطلب، والجدول يتجاهل المكرر
$("copy").onclick = async e => {
  const b = e.currentTarget, box = $("copyBox"), text = summary(order); let ok = false;
  try { await navigator.clipboard.writeText(text); ok = true; }
  catch { box.value = text; box.hidden = false; box.focus(); box.select(); try { ok = document.execCommand("copy"); } catch {} }
  b.textContent = ok ? "نُسخ الملخص" : "حدّد النص أعلاه وانسخه"; setTimeout(() => b.textContent = "نسخ ملخص الطلب", 2500);
};
$("again").onclick = () => {
  ["name","phone","city","cityOther","notes"].forEach(id => $(id).value = ""); $("cityOtherBox").hidden = true;
  Object.assign(state, { text: first.text, shape: first.shape, theme: first.theme, frame: first.frame, size: first.size, type: "retail", qty: 1 });
  syncInputs(); render(); $("prefill").hidden = true; $("pay").close(); $("order").scrollIntoView();
};

/* التشغيل */
build(); drawAll();
weaveIn($("heroCanvas"), heroPiece(), 1500);
if (document.fonts) ['700 40px "Aref Ruqaa"', '400 40px Gulzar'].forEach(f => document.fonts.load(f, "ديار").then(drawAll).catch(() => {}));
let wasNarrow = matchMedia("(max-width:640px)").matches;
addEventListener("resize", () => { sizeLive(); const n = matchMedia("(max-width:640px)").matches; if (n !== wasNarrow) { wasNarrow = n; cancelAnimationFrame(running.get($("heroCanvas"))); drawPiece($("heroCanvas"), heroPiece()); } });
