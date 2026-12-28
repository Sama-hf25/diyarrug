"use strict";
/* ============================================================
   الإعدادات: عدّل هذا القسم فقط
   ============================================================ */
// الصق هنا رابط Web App من Google Apps Script (ينتهي بـ /exec)
const SHEETS_WEB_APP_URL = "PASTE_YOUR_APPS_SCRIPT_WEB_APP_URL_HERE";

// رقم واتساب المتجر بالصيغة الدولية وبلا رموز، مثل 905XXXXXXXXX. إذا بقي فارغًا يختار الزائر جهة الاتصال بنفسه
const STORE_WHATSAPP = "";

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

// الأماكن المقترحة، وقطعة الأثاث التي يُقاس عليها في مشهد الغرفة
const ROOMS = {
  majlis:   { name: "المجلس",     ref: "كنبة عرضها 200 سم" },
  bedroom:  { name: "غرفة النوم", ref: "سرير عرضه 170 سم" },
  entrance: { name: "المدخل",     ref: "طاولة مدخل عرضها 120 سم" },
  office:   { name: "المكتب",     ref: "مكتب عرضه 140 سم" }
};
const MAX_SAVED = 8;

const READY = [
  { id: "R1", text: "وما كان ربّك نسيًّا",                     shape: "h", theme: "burgundy", frame: "gold",   size: "m", rooms: ["majlis", "entrance"] },
  { id: "R2", text: "ولسوف\nيعطيك\nربّك\nفترضى",               shape: "v", theme: "kilim",    frame: "walnut", size: "s", rooms: ["bedroom", "entrance", "office"] },
  { id: "R3", text: "حاجةٌ في النفس يا ربّ\nفاقضها يا خير قاضٍ", shape: "q", theme: "navy",     frame: "walnut", size: "m", rooms: ["office", "bedroom"] },
  { id: "R4", text: "إنّ ربّي لطيفٌ لما يشاء",                 shape: "h", theme: "cream",    frame: "gold",   size: "l", rooms: ["majlis", "bedroom"] }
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
const rugCache = new Map(), fineCache = new Map();
function weave(theme, w, h, fine) {      // fine: عقد أدقّ للنظر عن قرب
  const key = theme + w + "x" + h, cache = fine ? fineCache : rugCache;
  if (cache.has(key)) return cache.get(key);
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
  const K = fine ? 10 : 4, big = makeCanvas(w * K, h * K), b = big.getContext("2d");
  b.imageSmoothingEnabled = false; b.drawImage(small, 0, 0, w * K, h * K);
  const knot = makeCanvas(K, K), kx = knot.getContext("2d");
  kx.fillStyle = "rgba(0,0,0,.2)"; kx.fillRect(0, K - 1, K, 1); kx.fillStyle = "rgba(0,0,0,.1)"; kx.fillRect(0, 0, 1, K);
  kx.fillStyle = "rgba(255,255,255,.1)"; kx.fillRect(1, 0, K - 1, 1);
  if (fine) {                                                  // عقدة صوف مستديرة بشعيرات مائلة
    kx.clearRect(0, 0, K, K);
    const lump = kx.createRadialGradient(4.5, 3.8, 1, 5, 5, 7);
    lump.addColorStop(0, "rgba(255,246,228,.24)"); lump.addColorStop(.5, "rgba(0,0,0,0)"); lump.addColorStop(1, "rgba(20,8,4,.5)");
    kx.fillStyle = lump; kx.fillRect(0, 0, K, K);
    kx.lineWidth = .8; [2.5, 5, 7.5].forEach((x, i) => { kx.strokeStyle = i & 1 ? "rgba(255,246,228,.16)" : "rgba(20,8,4,.17)"; kx.beginPath(); kx.moveTo(x - 1, 9); kx.lineTo(x + 1, 1); kx.stroke(); });
  }
  b.fillStyle = b.createPattern(knot, "repeat"); b.fillRect(0, 0, w * K, h * K);
  if (cache.size >= (fine ? 2 : 24)) cache.clear();
  cache.set(key, big);
  return big;
}

/* الإطار: أربع قطع خشب تلتقي بزاوية 45 */
const MOULD = {
  walnut: [[0,"#1F110A"],[.08,"#4A2D1D"],[.3,"#5D3A26"],[.62,"#412617"],[.86,"#331C11"],[1,"#170C07"]],
  gold:   [[0,"#51300F"],[.08,"#B37A33"],[.24,"#E3B469"],[.4,"#B37A35"],[.55,"#8A5420"],[.72,"#CF994C"],[.88,"#97622A"],[1,"#38200B"]]
};
function drawFrame(c, W, H, f, kind, q = 1) {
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
    const n = Math.round(s.len / 5 / q);
    for (let i = 0; i < n; i++) {
      const a = rnd() * s.len, b = (s.at || 0) + rnd() * f, L = q * (kind === "gold" ? 1 + rnd() * 5 : 20 + rnd() * 110);
      c.fillStyle = kind === "gold" ? `rgba(50,30,8,${.1 + rnd() * .3})` : (rnd() > .5 ? "rgba(20,9,4,.22)" : "rgba(170,115,78,.13)");
      s.horiz ? c.fillRect(a, b, L, 1.2 * q) : c.fillRect(b, a, 1.2 * q, L);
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
/* o: ratio, theme, frame, text, short(px), knots, plaque, progress(0..1), ghost, fine */
function drawPiece(cv, o) {
  const r = o.ratio, S = o.short || (o.fine ? 1400 : 560), q = o.fine ? S / 560 : 1, W = Math.round(r >= 1 ? S * r : S), H = Math.round(r >= 1 ? S : S / r);
  if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
  const c = cv.getContext("2d"), f = Math.round(S * (o.frameW || .085)), iw = W - 2 * f, ih = H - 2 * f;
  const u = (o.knots || (r === 1 ? 190 : 150)) / Math.min(iw, ih), rug = weave(o.theme, Math.round(iw * u), Math.round(ih * u), o.fine), p = o.progress ?? 1;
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
  const rnd = seeded(21); c.lineWidth = 1.1 * q;
  for (let i = 0; i < w * h / 700 / q / q; i++) {                       // ألياف الورق
    const a = x + rnd() * w, b = y + rnd() * h; c.strokeStyle = rnd() > .4 ? "rgba(255,252,245,.5)" : "rgba(165,125,100,.14)";
    c.beginPath(); c.moveTo(a, b); c.quadraticCurveTo(a + (rnd() * 18 - 9) * q, b + (rnd() * 18 - 9) * q, a + (rnd() * 34 - 17) * q, b + (rnd() * 26 - 13) * q); c.stroke();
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
  drawFrame(c, W, H, f, o.frame, q);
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
   جدار المعاينة: القطعة، عن قرب، وفي الغرفة بالمقاس الحقيقي
   ============================================================ */
// رسوم الأثاث بالسنتيمتر: الصفر على الأرض، والسالب إلى أعلى
const BOOKS = '<rect x="38" y="-81" width="26" height="5" fill="#6B1D2B"/><rect x="40" y="-86" width="22" height="5" fill="#4E7480"/><rect x="39" y="-90" width="24" height="4" fill="#C9A66B"/>';
const FURNITURE = {
  majlis: '<g fill="#A08D77"><rect x="-100" y="-85" width="200" height="60" rx="7"/></g><g fill="#B3A18B"><rect x="-90" y="-80" width="58" height="45" rx="6"/><rect x="-29" y="-80" width="58" height="45" rx="6"/><rect x="32" y="-80" width="58" height="45" rx="6"/></g><g fill="#8E7B66"><rect x="-104" y="-64" width="17" height="64" rx="6"/><rect x="87" y="-64" width="17" height="64" rx="6"/></g><rect x="-86" y="-46" width="172" height="30" rx="4" fill="#BDAC96"/><g transform="translate(-68 -56) rotate(-9)"><rect x="-16" y="-16" width="32" height="32" rx="4" fill="#6B1D2B"/><path d="M0-11 11 0 0 11-11 0z" fill="#D8B98E"/><path d="M0-6 6 0 0 6-6 0z" fill="#23304E"/></g><g transform="translate(69 -56) rotate(8)"><rect x="-16" y="-16" width="32" height="32" rx="4" fill="#1C2947"/><path d="M0-11 11 0 0 11-11 0z" fill="#C9B79A"/></g>',
  bedroom: '<rect x="-85" y="-95" width="170" height="95" rx="4" fill="#4A2D1D"/><g fill="#5D3A26"><rect x="-79" y="-89" width="50" height="60"/><rect x="-25" y="-89" width="50" height="60"/><rect x="29" y="-89" width="50" height="60"/></g><g fill="#F4EDE0"><rect x="-74" y="-66" width="68" height="34" rx="11"/><rect x="6" y="-66" width="68" height="34" rx="11"/></g><rect x="-85" y="-46" width="170" height="46" rx="6" fill="#DCCBB2"/><rect x="-85" y="-46" width="170" height="5" rx="2" fill="#9A5A50"/>',
  entrance: '<g fill="#3C2418"><rect x="-60" y="-82" width="120" height="5"/><rect x="-55" y="-77" width="110" height="13"/><rect x="-55" y="-64" width="5" height="64"/><rect x="50" y="-64" width="5" height="64"/></g><circle cx="0" cy="-70.500" r="1.600" fill="#C9A66B"/><path d="M-57-82c-4-8-2-13 2-17h6c4 4 6 9 2 17z" fill="#4E7480"/><g stroke="#6F7550" stroke-width="1.200" fill="none"><path d="M-52-99q-1-14-7-23M-52-99q1-13 4-22"/></g><g fill="#7E8A6A"><ellipse cx="-58" cy="-117" rx="2" ry="4.500" transform="rotate(-30 -58 -117)"/><ellipse cx="-53" cy="-111" rx="1.800" ry="4.500" transform="rotate(40 -53 -111)"/><ellipse cx="-49" cy="-119" rx="1.800" ry="4.500" transform="rotate(15 -49 -119)"/><ellipse cx="-56" cy="-106" rx="1.800" ry="4" transform="rotate(-50 -56 -106)"/></g><path d="M30-88h24q-2 6-8 6h-8q-6 0-8-6z" fill="#9A7230"/>',
  office: '<g fill="#5D3A26"><rect x="-70" y="-76" width="140" height="5"/><rect x="-66" y="-71" width="6" height="71"/><rect x="60" y="-71" width="6" height="71"/><rect x="24" y="-71" width="36" height="24"/></g><rect x="37" y="-60" width="10" height="1.600" fill="#C9A66B"/>' + BOOKS + '<rect x="-20" y="-77.500" width="34" height="1.500" fill="#F4EDE0"/><path d="M-60-76h10v-7a5 5 0 0 0-10 0z" fill="#8F3A43"/><path d="M-57-85l-2-13M-54-85l2-11" stroke="#3C2418" stroke-width="1.200"/>'
};
const LAMP = '<path d="M-141-150h2V0h-2z" fill="#3C2418"/><path class="shade" d="M-149-168h18l6 24h-30z"/>';
const VIEWS = { piece: "القطعة", close: "عن قرب", room: "في الغرفة" };
const SHOWN = 145, BELOW = 40, HANG = 140;    // يظهر من ارتفاع 40 إلى 185 سم، ومنتصف اللوحة على 140 سم
const walls = [];
let room = "", light = "day";

function segment(box, name, list, current, onPick) {
  Object.entries(list).forEach(([val, label]) => {
    const l = document.createElement("label"), i = document.createElement("input"), t = document.createElement("span");
    i.type = "radio"; i.name = name; i.value = val; i.checked = val === current; t.textContent = label;
    i.addEventListener("change", () => onPick(val)); l.append(i, t); box.append(l);
  });
}
function setLight(v) {
  light = v;
  walls.forEach(w => { w.scene.dataset.light = v; w.host.querySelector(`input[value=${v}]`).checked = true; });
}
function makeWall(host, id, view, labels) {
  host.innerHTML = `<div class="scene" data-light="day"><div class="sun"></div><svg class="room" viewBox="-200 -185 400 145" aria-hidden="true"></svg><canvas role="img"></canvas><i class="ghost"></i><i class="ghost"></i><div class="dusk"></div><div class="glow"></div><bdi class="dim" aria-hidden="true"></bdi></div>
    <div class="tools"><fieldset class="seg"><legend class="vh">طريقة العرض</legend></fieldset><fieldset class="seg"><legend class="vh">الإضاءة</legend></fieldset></div><p class="hint" role="status"></p>`;
  const scene = host.querySelector(".scene"), cv = scene.querySelector("canvas"), [viewBox, lightBox] = host.querySelectorAll(".seg");
  const w = { host, scene, cv, view, pan: [.2, .2], design: null, sharp: false };

  w.draw = animate => {
    const o = pieceOf(w.design); w.sharp = w.view === "close";
    if (animate && !w.sharp) weaveIn(cv, o, 650); else { cancelAnimationFrame(running.get(cv)); drawPiece(cv, { ...o, fine: w.sharp }); }
  };
  w.set = (design, animate) => { w.design = design; w.draw(animate); w.layout(); };
  w.setView = v => {
    w.view = v; if (v === "close") { w.pan = [.2, .2]; if (!w.sharp) w.draw(); }
    viewBox.querySelector(`input[value=${v}]`).checked = true; w.layout();
  };
  w.layout = () => {
    const d = w.design, W = scene.clientWidth, H = scene.clientHeight; if (!d || !W) return;
    const sh = SHAPES[d.shape], r = sh.ratio, pad = Math.min(32, W * .05), bw = Math.min(W - 2 * pad, (H - 2 * pad) * r), bh = bw / r;
    const pc = Math.min(H / SHOWN, W / 175), cm = s => sh.sizes[s].split("×").map(Number), midY = H - (HANG - BELOW) * pc;
    let k = { s: .76, m: .88, l: 1 }[d.size], x = 0, y = 0;
    if (w.view === "room") { k = cm(d.size)[0] * pc / bw; y = midY - H / 2; }
    if (w.view === "close") {
      k = Math.max(2.2, 900 / Math.min(bw, bh));
      x = (.5 - w.pan[0]) * Math.max(0, bw * k - W + 2 * pad); y = (.5 - w.pan[1]) * Math.max(0, bh * k - H + 2 * pad);
    }
    Object.assign(cv.style, { width: bw + "px", height: bh + "px", left: (W - bw) / 2 + "px", top: (H - bh) / 2 + "px", transform: `translate(${x}px,${y}px) scale(${k})` });
    scene.dataset.view = w.view;
    const place = ROOMS[room] ? room : d.rooms ? d.rooms[0] : "majlis", svg = scene.querySelector(".room");
    if (svg.dataset.place !== place) { svg.dataset.place = place; svg.innerHTML = LAMP + FURNITURE[place]; }
    svg.style.width = 400 * pc + "px"; svg.style.height = SHOWN * pc + "px";
    scene.style.setProperty("--mid", midY + "px"); scene.style.setProperty("--lamp", W / 2 - 140 * pc + "px"); scene.style.setProperty("--shade", H - (156 - BELOW) * pc + "px"); scene.style.setProperty("--cm", pc + "px");
    const all = Object.keys(SIZES), bigger = all.slice(all.indexOf(d.size) + 1);   // لا نرسم المقاس الأصغر كي لا يقطع العبارة
    scene.querySelectorAll(".ghost").forEach((g, i) => { g.hidden = !bigger[i]; if (g.hidden) return; const [a, b] = cm(bigger[i]); Object.assign(g.style, { width: a * pc + "px", height: b * pc + "px", left: W / 2 - a * pc / 2 + "px", top: midY - b * pc / 2 + "px" }); });
    const dim = scene.querySelector(".dim"); dim.textContent = dims(d) + " سم"; dim.style.top = midY - cm("l")[1] * pc / 2 + "px";
    if (w.view === "close") { scene.tabIndex = 0; scene.setAttribute("role", "group"); scene.setAttribute("aria-label", "النسيج عن قرب. حرّك المشهد بالأسهم، واضغط Esc للخروج"); }
    else { scene.removeAttribute("tabindex"); scene.removeAttribute("role"); scene.removeAttribute("aria-label"); }
    const hint = { piece: "اضغط على اللوحة لتقترب من النسيج.", close: "حرّك المؤشر أو اسحب بإصبعك. النسيج رسم تقريبي وليس صورة للقطعة.",
      room: `اللوحة بمقاسها الحقيقي بالنسبة إلى ${ROOMS[place].ref}. ${bigger.length ? "المنقّط حولها: " + bigger.map(s => sh.sizes[s]).join(" ثم ") + " سم." : "هذا أكبر مقاس."}` }[w.view], el = host.querySelector(".hint");
    if (el.textContent !== hint) el.textContent = hint;
  };

  const clamp = n => Math.min(1, Math.max(0, n));
  const move = (a, b) => { w.pan = [clamp(a), clamp(b)]; scene.classList.add("panning"); w.layout(); };
  let from = null, dragged = false;
  scene.addEventListener("pointerdown", e => { dragged = false; if (w.view === "close" && e.pointerType !== "mouse") { from = [e.clientX, e.clientY, ...w.pan]; scene.setPointerCapture(e.pointerId); } });
  scene.addEventListener("pointermove", e => {
    if (w.view !== "close") return;
    const b = scene.getBoundingClientRect();
    if (e.pointerType === "mouse") return move((e.clientX - b.left) / b.width, (e.clientY - b.top) / b.height);
    if (!from) return;
    const dx = e.clientX - from[0], dy = e.clientY - from[1]; if (Math.hypot(dx, dy) > 6) dragged = true;
    if (dragged) move(from[2] - dx / b.width, from[3] - dy / b.height);
  });
  ["pointerup", "pointercancel"].forEach(n => scene.addEventListener(n, () => from = null));
  scene.addEventListener("click", e => {
    if (dragged) return;
    if (w.view === "close") { scene.classList.remove("panning"); w.setView(w.home || "piece"); }
    else if (e.target === cv) { w.home = w.view; scene.classList.remove("panning"); w.setView("close"); }
  });
  scene.addEventListener("keydown", e => {
    if (w.view !== "close") return;
    const d = { ArrowLeft: [-.12, 0], ArrowRight: [.12, 0], ArrowUp: [0, -.12], ArrowDown: [0, .12] }[e.key];
    if (d) { e.preventDefault(); move(w.pan[0] + d[0], w.pan[1] + d[1]); }
    if (e.key === "Escape") { scene.classList.remove("panning"); w.setView(w.home || "piece"); viewBox.querySelector(":checked").focus(); }
  });
  segment(viewBox, id + "-view", VIEWS, view, v => { if (v === "close") w.home = w.view; scene.classList.remove("panning"); w.setView(v); });
  segment(lightBox, id + "-light", labels, light, setLight);
  new ResizeObserver(() => { scene.classList.add("still"); w.layout(); requestAnimationFrame(() => scene.classList.remove("still")); }).observe(scene);
  walls.push(w);
  return w;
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

function pieceOf(d) {
  const empty = !flat(d.text);
  return { ratio: SHAPES[d.shape].ratio, theme: d.theme, frame: d.frame, plaque: PLAQUE[d.shape], text: empty ? "عبارتك هنا" : d.text, ghost: empty };
}
const specOf = d => `لوحة ${SHAPES[d.shape].name}ة، ${dims(d)} سم، ${THEMES[d.theme]}، إطار ${FRAMES[d.frame]}`;
let studio, viewer;
function render(animate) {
  studio.set({ ...state }, animate);
  studio.cv.setAttribute("aria-label", `معاينة لوحة ${SHAPES[state.shape].name}ة، ${THEMES[state.theme]}، إطار ${FRAMES[state.frame]}، بعبارة: ${flat(state.text) || "لم تُكتب بعد"}`);
  $("count").textContent = state.text.length + " / 80";
  $("priceTop").textContent = money(quote(state).total);
  fillRows($("bill"), priceRows(state));
  document.querySelectorAll("#sizeOpts small").forEach(el => el.textContent = SHAPES[state.shape].sizes[el.dataset.size] + " سم");
  $("qtyHint").textContent = state.type === "wholesale" ? `أقل كمية للجملة ${PRICING.wholesaleMin} قطع. الخصم 15%، ويصبح 22% من 20 قطعة.` : `للطلب من ${PRICING.wholesaleMin} قطع فأكثر، اختر «جملة» ليظهر الخصم.`;
  syncSaves();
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

const BOOKMARK = '<svg viewBox="0 0 16 20" width="16" height="20" aria-hidden="true"><path d="M2 1.500h12v16.500l-6-4.500-6 4.500z" stroke="currentColor" stroke-width="1.800" stroke-linejoin="round"/></svg>';
function useDesign(d) {                    // ينقل القطعة إلى قسم الطلب
  Object.assign(state, { text: d.text, shape: d.shape, theme: d.theme, frame: d.frame, size: d.size, type: "retail", qty: 1 });
  syncInputs(); clearErr("phrase"); render(true);
  const n = $("prefill"), a = document.createElement("a"); a.href = "#details"; a.textContent = "أكمل بياناتك";
  n.replaceChildren(isReady(d) ? `جهّزنا لك «${flat(d.text)}» كما هي. ` : `نقلنا «${flat(d.text)}» إلى طلبك، بمقاس ${dims(d)} سم. `, a, " أو عدّل ما تريد."); n.hidden = false;
  $("order").scrollIntoView();
}
function showOnWall(d) {
  viewer.set({ ...d }, false);
  viewer.cv.setAttribute("aria-label", "معاينة " + specOf(d) + "، بعبارة: " + flat(d.text));
  $("viewName").textContent = flat(d.text); $("viewName").style.font = unclearBa(d.text) ? "400 1.4rem/1.85 Gulzar," + RUQAA : "";
  $("viewSpec").textContent = specOf(d); $("viewCost").textContent = money(quote({ ...d, type: "retail", qty: 1 }).unit);
  document.querySelector(`input[name=viewSize][value=${d.size}]`).checked = true;
  syncSaves();
}
function filterRooms(v) {
  room = v; const shown = [];
  document.querySelectorAll("#shelf .item").forEach((el, i) => { el.hidden = !!v && !READY[i].rooms.includes(v); if (!el.hidden) shown.push(i); });
  // تبقى القطع بحجمها نفسه، ويُترك الفراغ في نهاية الرف
  const fr = [1.75, .95, 1.2, 1.75], rest = fr.reduce((s, n) => s + n, 0) - shown.reduce((s, i) => s + fr[i], 0);
  $("shelf").style.setProperty("--cols", shown.map(i => fr[i] + "fr").join(" ") + (rest > .01 ? ` ${rest}fr` : ""));
  const n = shown.length;
  $("roomCount").textContent = v ? `${n === 1 ? "قطعة واحدة" : n === 2 ? "قطعتان" : n + " قطع"} ${n === 2 ? "نقترحهما" : "نقترحها"} لـ${ROOMS[v].name.replace(/^ال/, "ل")}`.replace("لـل", "لل").replace("لـغ", "لغ") : "";
  if (n && !shown.some(i => READY[i].text === viewer.design.text)) showOnWall(READY[shown[0]]); else viewer.layout();
  studio.layout();
}

function build() {
  studio = makeWall($("liveWall"), "live", "piece", { day: "نهار", evening: "مساء" });
  viewer = makeWall($("viewWall"), "view", "room", { day: "ضوء النهار", evening: "مساء دافئ" });
  segment($("roomFilter"), "roomFilter", { "": "الكل", ...Object.fromEntries(Object.entries(ROOMS).map(([k, r]) => [k, r.name])) }, "", filterRooms);
  segment($("viewSizes"), "viewSize", SIZES, READY[0].size, v => showOnWall({ ...viewer.design, size: v }));
  $("viewOrder").onclick = () => useDesign(viewer.design);
  saveButton($("viewSave"), () => viewer.design, "احفظها في مختاراتك");
  saveButton($("saveDesign"), () => state, "احفظ التصميم في مختاراتك");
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
    el.innerHTML = `<div class="stand"><canvas role="img"></canvas></div><div class="cap"><h3></h3><p class="spec"></p><p class="cost"><bdi></bdi> <small>تقديري</small></p><button type="button" class="btn quiet look">عاينها على الجدار</button><div class="pair"><button type="button" class="btn take">اطلب الجاهزة</button><button type="button" class="btn quiet save"></button></div></div>`;
    const name = flat(r.text);
    el.querySelector("canvas").setAttribute("aria-label", "لوحة بعبارة: " + name);
    el.querySelector("h3").textContent = name; if (unclearBa(name)) el.querySelector("h3").style.font = "400 1.3rem/1.85 Gulzar," + RUQAA;
    el.querySelector(".spec").textContent = `${dims(r)} سم، ${THEMES[r.theme]}، إطار ${FRAMES[r.frame]}`;
    el.querySelector("bdi").textContent = money(PRICING.size[r.size] + PRICING.frame[r.frame]);
    const take = el.querySelector(".take"), look = el.querySelector(".look");
    take.setAttribute("aria-label", "اطلب الجاهزة: " + name); take.onclick = () => useDesign(r);
    look.setAttribute("aria-label", "عاينها على الجدار: " + name);
    look.onclick = el.querySelector("canvas").onclick = () => { showOnWall(r); $("viewer").scrollIntoView(); };
    saveButton(el.querySelector(".save"), () => r, "", name);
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
  syncInputs(); showOnWall(READY[0]); buildInquiry();
}
function heroPiece() {
  const narrow = matchMedia("(max-width:640px)").matches;
  return { ratio: narrow ? .86 : 2.25, theme: "burgundy", frame: "gold", short: narrow ? 760 : 900, knots: narrow ? 130 : 190, frameW: narrow ? .06 : .062, plaque: narrow ? [.68, .72] : [.76, .54] };
}
function drawAll() { document.querySelectorAll("#shelf canvas").forEach(c => drawPiece(c, c._piece)); document.querySelectorAll("#picks canvas").forEach(c => drawPiece(c, c._piece)); viewer.draw(); render(); }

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
function newId(prefix) {
  const d = new Date(), z = n => String(n).padStart(2, "0");
  return `${prefix}-${String(d.getFullYear()).slice(2)}${z(d.getMonth() + 1)}${z(d.getDate())}-${Math.random().toString(36).slice(2, 6).toUpperCase().padEnd(4, "X")}`;
}
let order = null;
function newOrder() {
  const q = quote(state);
  return {
    orderId: newId("DYR"),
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

/* ============================================================
   مختاراتك والاستفسار
   ============================================================ */
const PICKS_KEY = "diyar-picks";            // تُحفظ القطع والملاحظات في متصفح الزائر فقط، بلا اسم أو رقم
const keyOf = d => [flat(d.text), d.shape, d.theme, d.frame, d.size].join("|");
const validPick = p => p && typeof p.text === "string" && flat(p.text) && SHAPES[p.shape] && THEMES[p.theme] && FRAMES[p.frame] && SIZES[p.size];
let picks = [];
try { picks = (JSON.parse(localStorage.getItem(PICKS_KEY)) || []).filter(validPick).slice(0, MAX_SAVED).map(p => ({ ...p, text: p.text.slice(0, 80), place: ROOMS[p.place] ? p.place : "", note: String(p.note || "").slice(0, 120) })); } catch {}
const keepPicks = () => { try { localStorage.setItem(PICKS_KEY, JSON.stringify(picks)); } catch {} };
const saveButtons = [];

function saveButton(btn, get, label, name) {
  const word = document.createElement("span"); btn.innerHTML = BOOKMARK; btn.append(word);
  const sync = () => {
    const on = picks.some(p => keyOf(p) === keyOf(get()));
    btn.setAttribute("aria-pressed", on);
    word.textContent = label ? (on ? "محفوظة في مختاراتك" : label) : ""; word.hidden = !label;
    if (name) { btn.setAttribute("aria-label", "احفظ في مختاراتك: " + name); btn.title = on ? "أزلها من مختاراتك" : "احفظها في مختاراتك"; }
  };
  btn.onclick = () => {
    const d = get(), at = picks.findIndex(p => keyOf(p) === keyOf(d));
    if (at >= 0) picks.splice(at, 1);
    else if (!flat(d.text)) { setErr("phrase", "اكتب العبارة أولًا، ثم احفظ التصميم"); return $("phrase").focus(); }
    else if (picks.length >= MAX_SAVED) { $("savedLead").textContent = `تتسع القائمة لـ${MAX_SAVED} قطع. أزل قطعة لتحفظ غيرها.`; return $("saved").scrollIntoView(); }
    else picks.push({ text: d.text, shape: d.shape, theme: d.theme, frame: d.frame, size: d.size, place: room, note: "" });
    keepPicks(); renderPicks();
  };
  saveButtons.push(sync);
}
function syncSaves() { saveButtons.forEach(f => f()); }

function renderPicks() {
  const n = picks.length;
  $("savedCount").hidden = !n; $("savedCount").textContent = n; $("inquiry").hidden = !n;
  $("savedLead").textContent = n ? "اكتب أين تتخيّل كل قطعة، وسنرتّب لك الاستفسار." : "لم تحفظ أي قطعة بعد. اضغط علامة الحفظ بجانب القطعة التي تعجبك، وستجدها هنا.";
  $("picks").replaceChildren(...picks.map((p, i) => {
    const li = document.createElement("li"), name = flat(p.text);
    li.innerHTML = `<div class="thumb"><canvas aria-hidden="true"></canvas></div><div class="about"><h3></h3><p class="spec"></p><p class="cost"><bdi></bdi> <small>تقديري</small></p></div>
      <div class="where"><label>المكان<select><option value="">لم أحدّد بعد</option></select></label><label>ملاحظة قصيرة<input type="text" maxlength="120" placeholder="مثلًا: فوق الكنبة"></label></div>
      <div class="does"><button type="button" class="link edit">اطلبها أو عدّلها</button><button type="button" class="link drop">أزلها</button></div>`;
    const cv = li.querySelector("canvas"); cv._piece = { ...pieceOf(p), short: 300 }; drawPiece(cv, cv._piece); cv.style.aspectRatio = SHAPES[p.shape].ratio;
    li.querySelector("h3").textContent = name; if (unclearBa(name)) li.querySelector("h3").style.font = "400 1.3rem/1.85 Gulzar," + RUQAA;
    li.querySelector(".spec").textContent = specOf(p); li.querySelector("bdi").textContent = money(quote({ ...p, type: "retail", qty: 1 }).unit);
    const s = li.querySelector("select"), t = li.querySelector("input");
    Object.entries(ROOMS).forEach(([k, r]) => s.append(new Option(r.name, k))); s.value = p.place; t.value = p.note;
    s.onchange = () => { p.place = s.value; keepPicks(); writeLetter(); };
    t.oninput = () => { p.note = t.value; keepPicks(); writeLetter(); };
    const drop = li.querySelector(".drop"), edit = li.querySelector(".edit");
    drop.setAttribute("aria-label", "أزل من مختاراتك: " + name); edit.setAttribute("aria-label", "اطلبها أو عدّلها: " + name);
    drop.onclick = () => { picks.splice(i, 1); keepPicks(); renderPicks(); const next = $("picks").querySelectorAll(".drop"); (next[Math.min(i, next.length - 1)] || $("saved").querySelector("h2")).focus(); };
    edit.onclick = () => useDesign(p);
    return li;
  }));
  syncSaves(); writeLetter();
}

const priceOf = p => quote({ ...p, type: "retail", qty: 1 }).unit;
const pickLines = () => picks.map((p, i) => [`${i + 1}. «${flat(p.text)}»`, specOf(p), p.place && "المكان: " + ROOMS[p.place].name, flat(p.note) && "ملاحظة: " + flat(p.note), "السعر التقديري: " + money(priceOf(p))].filter(Boolean).join("\n")).join("\n\n");
const picksTotal = () => picks.reduce((s, p) => s + priceOf(p), 0);
function inquiryText() {
  const name = cleanName($("askName").value);
  return ["السلام عليكم، أودّ الاستفسار عن " + (picks.length === 1 ? "هذه القطعة" : picks.length === 2 ? "هاتين القطعتين" : "هذه القطع") + " من ديار:", pickLines(),
    [picks.length > 1 && "المجموع التقديري، قطعة من كل تصميم: " + money(picksTotal()), name && "الاسم: " + name, "الأسعار تقديرية من نموذج تجريبي، ويؤكدها المتجر."].filter(Boolean).join("\n")].join("\n\n");
}
function writeLetter() {
  if (!picks.length) return;
  const text = inquiryText(); $("letter").textContent = text; $("askStatus").hidden = true;
  $("askWhatsapp").href = `https://wa.me/${STORE_WHATSAPP}?text=${encodeURIComponent(text)}`;
}
let lastAsk = { sign: "", id: "" };
async function sendInquiry(btn) {
  const name = cleanName($("askName").value), phone = normPhone($("askPhone").value), bad = [];
  if (name.length < 2) bad.push(["askName", "اكتب اسمك"]);
  if (!phone) bad.push(["askPhone", "اكتب رقم جوال تركي من 10 أرقام يبدأ بـ 5"]);
  ["askName", "askPhone"].forEach(clearErr); bad.forEach(b => setErr(...b));
  if (bad.length) return $(bad[0][0]).focus();
  const body = { kind: "inquiry", name, phone, count: picks.length, items: pickLines(), total: picksTotal() }, sign = JSON.stringify(body);
  if (lastAsk.sign !== sign) lastAsk = { sign, id: newId("ASK") };      // إعادة المحاولة بالرقم نفسه لا تكرر الصف
  btn.disabled = true; const label = btn.textContent; btn.textContent = "جارٍ الإرسال…";
  const result = await sendToSheet({ ...body, orderId: lastAsk.id }), st = $("askStatus");
  btn.disabled = false; btn.textContent = label;
  st.className = "status " + (result === "sent" ? "ok" : result === "failed" ? "bad" : ""); st.hidden = false;
  st.textContent = result === "sent" ? `وصل استفسارك إلى المتجر برقم ${lastAsk.id}.`
    : result === "failed" ? "لم يؤكد جدول المتجر وصول الاستفسار. أعد الإرسال، أو انسخه وأرسله عبر واتساب."
    : "وضع العرض: لم يُرسل شيء إلى المتجر. يمكنك نسخ الاستفسار أو إرساله عبر واتساب.";
}
function buildInquiry() {
  $("saved").querySelector("h2").tabIndex = -1;
  $("waHint").textContent = STORE_WHATSAPP ? "يفتح واتساب والرسالة مكتوبة، ولا تُرسل حتى تضغط إرسال." : "يفتح واتساب والرسالة مكتوبة، وتختار أنت جهة الاتصال ثم ترسلها.";
  $("askName").addEventListener("input", () => { clearErr("askName"); writeLetter(); });
  $("askPhone").addEventListener("input", e => { clearErr("askPhone"); const v = digits(e.target.value); if (v !== e.target.value) e.target.value = v; });
  $("askSend").onclick = e => sendInquiry(e.currentTarget);
  $("askCopy").onclick = async e => {
    const b = e.currentTarget; let ok = false;
    try { await navigator.clipboard.writeText(inquiryText()); ok = true; }
    catch { const r = document.createRange(); r.selectNodeContents($("letter")); const s = getSelection(); s.removeAllRanges(); s.addRange(r); try { ok = document.execCommand("copy"); } catch {} }
    b.textContent = ok ? "نُسخ الاستفسار" : "حدّدنا النص، انسخه الآن"; setTimeout(() => b.textContent = "انسخ الاستفسار", 2500);
  };
  renderPicks();
}

/* التشغيل */
build(); drawAll();
weaveIn($("heroCanvas"), heroPiece(), 1500);
if (document.fonts) ['700 40px "Aref Ruqaa"', '400 40px Gulzar'].forEach(f => document.fonts.load(f, "ديار").then(drawAll).catch(() => {}));
let wasNarrow = matchMedia("(max-width:640px)").matches;
addEventListener("resize", () => { const n = matchMedia("(max-width:640px)").matches; if (n !== wasNarrow) { wasNarrow = n; cancelAnimationFrame(running.get($("heroCanvas"))); drawPiece($("heroCanvas"), heroPiece()); } });
