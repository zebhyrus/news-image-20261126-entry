// THE WORLD - Thursday 26 November 2026
// A one-page newspaper image summing up the day's world news.
// Pure Node.js standard library: a small bitmap canvas, a 5x7 bitmap
// font drawn at several scales, and a hand-rolled PNG encoder.
// No network, no dependencies, fully deterministic output.
import { mkdirSync, writeFileSync } from "node:fs";
import { deflateSync } from "node:zlib";
import { join } from "node:path";

const W = 1024;
const H = 1024;

// Palette: newsprint cream, near-black ink, and restrained accents.
const PAPER: RGB = [247, 242, 231];
const INK: RGB = [22, 22, 20];
const GREY: RGB = [110, 105, 95];
const LIGHT: RGB = [232, 224, 205];
const RED: RGB = [168, 42, 28];
const NAVY: RGB = [31, 58, 95];
const ORANGE: RGB = [224, 110, 30];
const GOLD: RGB = [198, 148, 44];
const GREEN: RGB = [46, 110, 62];
const SKY: RGB = [140, 175, 205];

type RGB = [number, number, number];

const px = new Uint8Array(W * H * 3);

function fillAll(c: RGB): void {
  for (let i = 0; i < W * H; i++) {
    px[i * 3] = c[0];
    px[i * 3 + 1] = c[1];
    px[i * 3 + 2] = c[2];
  }
}

function set(x: number, y: number, c: RGB): void {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = (y * W + x) * 3;
  px[i] = c[0];
  px[i + 1] = c[1];
  px[i + 2] = c[2];
}

function rect(x: number, y: number, w: number, h: number, c: RGB): void {
  for (let yy = y; yy < y + h; yy++) {
    for (let xx = x; xx < x + w; xx++) set(xx, yy, c);
  }
}

function hline(x: number, y: number, w: number, c: RGB, t = 1): void {
  rect(x, y, w, t, c);
}

function vline(x: number, y: number, h: number, c: RGB, t = 1): void {
  rect(x, y, t, h, c);
}

function line(x0: number, y0: number, x1: number, y1: number, c: RGB): void {
  const dx = Math.abs(x1 - x0);
  const dy = -Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1;
  const sy = y0 < y1 ? 1 : -1;
  let err = dx + dy;
  let x = x0;
  let y = y0;
  for (;;) {
    set(x, y, c);
    if (x === x1 && y === y1) break;
    const e2 = 2 * err;
    if (e2 >= dy) {
      err += dy;
      x += sx;
    }
    if (e2 <= dx) {
      err += dx;
      y += sy;
    }
  }
}

function circle(cx: number, cy: number, r: number, c: RGB): void {
  for (let y = -r; y <= r; y++) {
    for (let x = -r; x <= r; x++) {
      if (x * x + y * y <= r * r) set(cx + x, cy + y, c);
    }
  }
}

function ring(cx: number, cy: number, r: number, c: RGB): void {
  for (let a = 0; a < 360; a++) {
    const t = (a * Math.PI) / 180;
    set(Math.round(cx + r * Math.cos(t)), Math.round(cy + r * Math.sin(t)), c);
  }
}

function tri(x0: number, y0: number, x1: number, y1: number, x2: number, y2: number, c: RGB): void {
  const minX = Math.min(x0, x1, x2);
  const maxX = Math.max(x0, x1, x2);
  const minY = Math.min(y0, y1, y2);
  const maxY = Math.max(y0, y1, y2);
  const d = (y1 - y2) * (x0 - x2) + (x2 - x1) * (y0 - y2);
  if (d === 0) return;
  for (let y = minY; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      const a = ((y1 - y2) * (x - x2) + (x2 - x1) * (y - y2)) / d;
      const b = ((y2 - y0) * (x - x2) + (x0 - x2) * (y - y2)) / d;
      const cc = 1 - a - b;
      if (a >= 0 && b >= 0 && cc >= 0) set(x, y, c);
    }
  }
}

// ---- PNG encoder (stdlib zlib + hand-rolled CRC32) ----
const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type: string, data: Buffer): Buffer {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, "ascii");
  data.copy(out, 8);
  out.writeUInt32BE(crc32(Buffer.concat([Buffer.from(type, "ascii"), data])), 8 + data.length);
  return out;
}

function encodePng(): Buffer {
  const raw = Buffer.alloc(H * (1 + W * 3));
  for (let y = 0; y < H; y++) {
    raw[y * (1 + W * 3)] = 0;
    raw.set(px.subarray(y * W * 3, (y + 1) * W * 3), y * (1 + W * 3) + 1);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0);
  ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // truecolour RGB
  const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  return Buffer.concat([
    sig,
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

// ---- 5x7 bitmap font. Each glyph is 7 rows of 5 bits. ----
const FONT: Record<string, number[]> = {
  A: [0b01110, 0b10001, 0b10001, 0b11111, 0b10001, 0b10001, 0b10001],
  B: [0b11110, 0b10001, 0b10001, 0b11110, 0b10001, 0b10001, 0b11110],
  C: [0b01110, 0b10001, 0b10000, 0b10000, 0b10000, 0b10001, 0b01110],
  D: [0b11110, 0b10001, 0b10001, 0b10001, 0b10001, 0b10001, 0b11110],
  E: [0b11111, 0b10000, 0b10000, 0b11110, 0b10000, 0b10000, 0b11111],
  F: [0b11111, 0b10000, 0b10000, 0b11110, 0b10000, 0b10000, 0b10000],
  G: [0b01110, 0b10001, 0b10000, 0b10111, 0b10001, 0b10001, 0b01111],
  H: [0b10001, 0b10001, 0b10001, 0b11111, 0b10001, 0b10001, 0b10001],
  I: [0b01110, 0b00100, 0b00100, 0b00100, 0b00100, 0b00100, 0b01110],
  J: [0b00111, 0b00010, 0b00010, 0b00010, 0b00010, 0b10010, 0b01100],
  K: [0b10001, 0b10010, 0b10100, 0b11000, 0b10100, 0b10010, 0b10001],
  L: [0b10000, 0b10000, 0b10000, 0b10000, 0b10000, 0b10000, 0b11111],
  M: [0b10001, 0b11011, 0b10101, 0b10101, 0b10001, 0b10001, 0b10001],
  N: [0b10001, 0b11001, 0b10101, 0b10011, 0b10001, 0b10001, 0b10001],
  O: [0b01110, 0b10001, 0b10001, 0b10001, 0b10001, 0b10001, 0b01110],
  P: [0b11110, 0b10001, 0b10001, 0b11110, 0b10000, 0b10000, 0b10000],
  Q: [0b01110, 0b10001, 0b10001, 0b10001, 0b10101, 0b10010, 0b01101],
  R: [0b11110, 0b10001, 0b10001, 0b11110, 0b10100, 0b10010, 0b10001],
  S: [0b01111, 0b10000, 0b10000, 0b01110, 0b00001, 0b00001, 0b11110],
  T: [0b11111, 0b00100, 0b00100, 0b00100, 0b00100, 0b00100, 0b00100],
  U: [0b10001, 0b10001, 0b10001, 0b10001, 0b10001, 0b10001, 0b01110],
  V: [0b10001, 0b10001, 0b10001, 0b10001, 0b10001, 0b01010, 0b00100],
  W: [0b10001, 0b10001, 0b10001, 0b10101, 0b10101, 0b11011, 0b10001],
  X: [0b10001, 0b10001, 0b01010, 0b00100, 0b01010, 0b10001, 0b10001],
  Y: [0b10001, 0b10001, 0b01010, 0b00100, 0b00100, 0b00100, 0b00100],
  Z: [0b11111, 0b00001, 0b00010, 0b00100, 0b01000, 0b10000, 0b11111],
};

// Digits and punctuation, same 5x7 grid.
const FONT2: Record<string, number[]> = {
  "0": [0b01110, 0b10001, 0b10011, 0b10101, 0b11001, 0b10001, 0b01110],
  "1": [0b00100, 0b01100, 0b00100, 0b00100, 0b00100, 0b00100, 0b01110],
  "2": [0b01110, 0b10001, 0b00001, 0b00110, 0b01000, 0b10000, 0b11111],
  "3": [0b11110, 0b00001, 0b00001, 0b01110, 0b00001, 0b00001, 0b11110],
  "4": [0b00010, 0b00110, 0b01010, 0b10010, 0b11111, 0b00010, 0b00010],
  "5": [0b11111, 0b10000, 0b11110, 0b00001, 0b00001, 0b10001, 0b01110],
  "6": [0b00110, 0b01000, 0b10000, 0b11110, 0b10001, 0b10001, 0b01110],
  "7": [0b11111, 0b00001, 0b00010, 0b00100, 0b01000, 0b01000, 0b01000],
  "8": [0b01110, 0b10001, 0b10001, 0b01110, 0b10001, 0b10001, 0b01110],
  "9": [0b01110, 0b10001, 0b10001, 0b01111, 0b00001, 0b00010, 0b01100],
  " ": [0, 0, 0, 0, 0, 0, 0],
  ".": [0, 0, 0, 0, 0, 0b01100, 0b01100],
  ",": [0, 0, 0, 0, 0b01100, 0b00100, 0b01000],
  "-": [0, 0, 0, 0b01110, 0, 0, 0],
  "%": [0b11001, 0b11010, 0b00010, 0b00100, 0b01000, 0b01011, 0b10011],
  "(": [0b00010, 0b00100, 0b01000, 0b01000, 0b01000, 0b00100, 0b00010],
  ")": [0b01000, 0b00100, 0b00010, 0b00010, 0b00010, 0b00100, 0b01000],
  "/": [0b00001, 0b00010, 0b00010, 0b00100, 0b01000, 0b01000, 0b10000],
  "'": [0b00100, 0b00100, 0b01000, 0, 0, 0, 0],
  ":": [0, 0b01100, 0b01100, 0, 0b01100, 0b01100, 0],
  ";": [0, 0b01100, 0b01100, 0, 0b01100, 0b00100, 0b01000],
  "?": [0b01110, 0b10001, 0b00001, 0b00110, 0b00100, 0, 0b00100],
  "!": [0b00100, 0b00100, 0b00100, 0b00100, 0b00100, 0, 0b00100],
  "&": [0b01100, 0b10010, 0b10100, 0b01000, 0b10101, 0b10010, 0b01101],
  "+": [0, 0b00100, 0b00100, 0b11111, 0b00100, 0b00100, 0],
  "$": [0b00100, 0b01111, 0b10100, 0b01110, 0b00101, 0b11110, 0b00100],
  "=": [0, 0, 0b11111, 0, 0b11111, 0, 0],
  "*": [0, 0b10101, 0b01110, 0b11111, 0b01110, 0b10101, 0],
  "#": [0b01010, 0b01010, 0b11111, 0b01010, 0b11111, 0b01010, 0b01010],
  _: [0, 0, 0, 0, 0, 0, 0b11111],
  "[": [0b01110, 0b01000, 0b01000, 0b01000, 0b01000, 0b01000, 0b01110],
  "]": [0b01110, 0b00010, 0b00010, 0b00010, 0b00010, 0b00010, 0b01110],
};

for (const [k, v] of Object.entries(FONT2)) FONT[k] = v;

function glyph(ch: string): number[] {
  return FONT[ch] ?? FONT["?"];
}

// Draw one character at (x, y), top-left, scaled by s pixels per font pixel.
function drawChar(x: number, y: number, ch: string, s: number, c: RGB): void {
  const g = glyph(ch.toUpperCase());
  for (let r = 0; r < 7; r++) {
    for (let col = 0; col < 5; col++) {
      if (g[r] & (1 << (4 - col))) rect(x + col * s, y + r * s, s, s, c);
    }
  }
}

function textWidth(text: string, s: number): number {
  return text.length * 6 * s - s;
}

function drawText(x: number, y: number, text: string, s: number, c: RGB): void {
  for (let i = 0; i < text.length; i++) drawChar(x + i * 6 * s, y, text[i], s, c);
}

function drawTextCenter(cx: number, y: number, text: string, s: number, c: RGB): void {
  drawText(cx - Math.floor(textWidth(text, s) / 2), y, text, s, c);
}

// Word-wrap plain text to a pixel width. Returns wrapped lines.
function wrap(text: string, maxW: number, s: number): string[] {
  const words = text.split(" ");
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    const trial = cur ? cur + " " + w : w;
    if (textWidth(trial, s) <= maxW || !cur) {
      cur = trial;
    } else {
      lines.push(cur);
      cur = w;
    }
  }
  if (cur) lines.push(cur);
  return lines;
}

function drawPara(x: number, y: number, text: string, s: number, c: RGB, maxW: number): number {
  const lines = wrap(text, maxW, s);
  for (let i = 0; i < lines.length; i++) drawText(x, y + i * 9 * s, lines[i], s, c);
  return y + lines.length * 9 * s;
}

// Kicker: small white label on a solid colour bar.
function kicker(x: number, y: number, label: string, c: RGB): void {
  const w = textWidth(label, 2) + 16;
  rect(x, y, w, 22, c);
  drawText(x + 8, y + 4, label, 2, PAPER);
}

// Headline block: wrapped lines at scale s, returns y after the block.
function headline(x: number, y: number, text: string, s: number, maxW: number): number {
  const lines = wrap(text, maxW, s);
  for (let i = 0; i < lines.length; i++) drawText(x, y + i * 9 * s, lines[i], s, INK);
  return y + lines.length * 9 * s;
}

// ---- Illustrations: simple flat shapes, one per story ----

// Tariff bar chart: proposed ceiling rates by economy.
function drawTariffChart(x: number, y: number, w: number, h: number): void {
  rect(x, y, w, h, LIGHT);
  drawText(x + 10, y + 8, "PROPOSED TARIFF CEILING, %", 1, GREY);
  const bars: Array<[string, number]> = [
    ["VIETNAM", 35],
    ["INDIA", 25],
    ["CHINA", 20],
    ["SINGAPORE", 20],
    ["EU", 15],
    ["JAPAN", 15],
  ];
  const bw = 42;
  const gap = Math.floor((w - 20 - bars.length * bw) / (bars.length - 1));
  const base = y + h - 30;
  const top = y + 34;
  bars.forEach(([name, v], i) => {
    const bx = x + 10 + i * (bw + gap);
    const bh = Math.round(((base - top) * v) / 35);
    rect(bx, base - bh, bw, bh, i === 0 ? RED : NAVY);
    drawTextCenter(bx + bw / 2, base - bh - 12, String(v), 1, INK);
    drawTextCenter(bx + bw / 2, base + 6, name, 1, INK);
  });
  hline(x + 10, base, w - 20, INK, 2);
}

// Cairo: night road, burning tanker, charred cars.
function drawCairo(x: number, y: number, w: number, h: number): void {
  rect(x, y, w, h, [38, 34, 30]);
  rect(x, y + h - 34, w, 34, [70, 66, 60]);
  hline(x, y + h - 18, w, [220, 190, 90], 2);
  // tanker
  rect(x + 30, y + h - 78, 150, 34, [150, 150, 145]);
  circle(x + 55, y + h - 40, 9, INK);
  circle(x + 155, y + h - 40, 9, INK);
  // flames
  tri(x + 60, y + h - 78, x + 90, y + 12, x + 120, y + h - 78, ORANGE);
  tri(x + 100, y + h - 78, x + 130, y + 30, x + 160, y + h - 78, RED);
  tri(x + 150, y + h - 78, x + 175, y + 40, x + 200, y + h - 78, ORANGE);
  // smoke
  circle(x + 105, y + 22, 12, GREY);
  circle(x + 135, y + 12, 15, GREY);
  // charred cars
  rect(x + w - 130, y + h - 62, 52, 18, INK);
  rect(x + w - 70, y + h - 58, 46, 14, INK);
}

// Ras Tanura: refinery towers, smoke, small flame.
function drawRefinery(x: number, y: number, w: number, h: number): void {
  rect(x, y, w, h, SKY);
  circle(x + w - 40, y + 26, 16, [245, 240, 220]);
  // ground
  rect(x, y + h - 22, w, 22, [90, 80, 64]);
  // towers
  rect(x + 26, y + 14, 26, h - 36, INK);
  rect(x + 62, y + 30, 22, h - 52, INK);
  rect(x + 94, y + 8, 30, h - 30, NAVY);
  tri(x + 94, y + 8, x + 109, y + 0, x + 124, y + 8, NAVY);
  rect(x + 134, y + 38, 20, h - 60, INK);
  // storage tanks
  circle(x + w - 90, y + h - 36, 14, PAPER);
  circle(x + w - 50, y + h - 36, 14, PAPER);
  // smoke
  circle(x + 109, y + 6, 6, GREY);
  circle(x + 120, y + 2, 5, GREY);
  // flame at tower base
  tri(x + 40, y + h - 22, x + 52, y + h - 46, x + 64, y + h - 22, ORANGE);
}

// Savasleyka: jet silhouette over a runway, blast star.
function drawJet(x: number, y: number, w: number, h: number): void {
  rect(x, y, w, h, [214, 226, 232]);
  hline(x, y + h - 30, w, INK, 3);
  for (let i = 0; i < 8; i++) hline(x + 14 + i * 34, y + h - 24, 18, INK, 2);
  // jet: nose right, swept wings
  tri(x + 30, y + 52, x + 190, y + 66, x + 30, y + 74, NAVY);
  tri(x + 90, y + 58, x + 130, y + 22, x + 140, y + 60, NAVY);
  tri(x + 90, y + 70, x + 125, y + 100, x + 140, y + 68, NAVY);
  tri(x + 34, y + 52, x + 52, y + 38, x + 58, y + 56, NAVY);
  // blast star at the tail
  for (let a = 0; a < 8; a++) {
    const t = (a * Math.PI) / 4;
    line(x + 28, y + 62, Math.round(x + 28 + 22 * Math.cos(t)), Math.round(y + 62 + 22 * Math.sin(t)), ORANGE);
  }
  circle(x + 28, y + 62, 6, RED);
  drawText(x + 12, y + 8, "SAVASLEYKA AIRBASE", 1, GREY);
}

// Starmind: night sky, orbit ring, satellite with panels.
function drawSatellite(x: number, y: number, w: number, h: number): void {
  rect(x, y, w, h, [16, 24, 44]);
  const stars: Array<[number, number]> = [
    [18, 14], [60, 30], [110, 10], [160, 26], [210, 12], [40, 52], [90, 44],
    [150, 50], [200, 46], [24, 78], [130, 80], [180, 76], [70, 88], [230, 70],
  ];
  for (const [sx, sy] of stars) circle(x + sx, y + sy, 2, PAPER);
  ring(x + w / 2, y + h / 2 + 4, 36, [120, 150, 190]);
  // satellite body + panels
  rect(x + w / 2 - 44, y + h / 2 - 4, 30, 16, GOLD);
  rect(x + w / 2 + 14, y + h / 2 - 4, 30, 16, GOLD);
  rect(x + w / 2 - 14, y + h / 2 - 8, 28, 24, PAPER);
  circle(x + w / 2, y + h / 2 + 4, 4, NAVY);
  drawText(x + 12, y + 8, "STARMIND: 1,000,000 SATELLITES", 1, PAPER);
}

// Nasdaq: market line that dives, then climbs back.
function drawMarket(x: number, y: number, w: number, h: number): void {
  rect(x, y, w, h, PAPER);
  hline(x + 8, y + h - 24, w - 16, INK, 2);
  vline(x + 8, y + 10, h - 34, INK, 2);
  const pts: Array<[number, number]> = [
    [14, 30], [70, 34], [120, 30], [170, 42], [210, 78], [250, 84],
    [300, 60], [350, 48], [400, 52], [450, 40],
  ];
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, ay] = pts[i];
    const [bx, by] = pts[i + 1];
    line(x + ax, y + ay, x + bx, y + by, i < 4 ? RED : GREEN);
    line(x + ax, y + ay + 1, x + bx, y + by + 1, i < 4 ? RED : GREEN);
  }
  circle(x + 210, y + 78, 5, RED);
  drawText(x + 220, y + 66, "-20% INTRADAY", 1, RED);
  drawText(x + 330, y + 22, "CLOSE -0.6%", 1, GREEN);
}

// ---- Page layout: a one-page newspaper, 1024 x 1024 ----
function drawMasthead(): void {
  hline(28, 18, 968, INK, 4);
  drawTextCenter(512, 30, "THE WORLD", 11, INK);
  hline(28, 116, 968, INK, 2);
  drawTextCenter(512, 124, "THURSDAY 26 NOVEMBER 2026", 3, INK);
  hline(28, 152, 968, INK, 4);
}

function drawLead(): void {
  const y = 164;
  kicker(28, y, "TRADE", RED);
  headline(28, y + 30, "US PROPOSES NEW TARIFFS ON 14 PARTNERS", 4, 560);
  drawPara(
    28,
    y + 112,
    "Washington unveils Section 301 duties of up to 35% to fight excess factory capacity. China faces 20% on top of older levies; India up to 25%; the EU and Japan 15%.",
    2,
    INK,
    560,
  );
  drawTariffChart(620, y, 376, 200);
  hline(28, 378, 968, INK, 2);
}

function drawStoryBox(
  x: number,
  y: number,
  w: number,
  tag: string,
  colour: RGB,
  art: (x: number, y: number, w: number, h: number) => void,
  head: string,
  body: string,
): void {
  art(x, y, w, 72);
  kicker(x, y + 78, tag, colour);
  headline(x, y + 106, head, 3, w);
  drawPara(x, y + 166, body, 2, INK, w);
}

function drawRows(): void {
  drawStoryBox(
    28, 388, 468, "CAIRO", RED, drawCairo,
    "31 KILLED AS TANKER FIRE ENGULFS CAIRO RING ROAD",
    "A fuel tanker crashed and burst into flames on the ring road on Wednesday night. At least 31 were killed and 21 hurt.",
  );
  vline(512, 388, 238, GREY, 1);
  drawStoryBox(
    528, 388, 468, "GULF", NAVY, drawRefinery,
    "HOUTHIS HIT SAUDI PORTS, CLAIM REFINERY STRIKE",
    "Yemen's Houthis said they hit Ras Tanura, the kingdom's largest refinery, and the ports of Jeddah and Jazan. Saudi defences downed missiles and drones.",
  );
  hline(28, 636, 968, INK, 2);
  drawStoryBox(
    28, 646, 468, "UKRAINE", NAVY, drawJet,
    "UKRAINE STRIKE HITS FIVE JETS AT RUSSIAN BASE",
    "Kyiv says its forces hit Savasleyka airbase east of Moscow, knocking three MiG-31 jets and two Su-34 fighter-bombers out of action.",
  );
  vline(512, 646, 238, GREY, 1);
  drawStoryBox(
    528, 646, 468, "SPACE", NAVY, drawSatellite,
    "FCC CLEARS SPACEX TO FLY ONE MILLION SATELLITES",
    "The US regulator authorised SpaceX's Starmind network of data-centre satellites, a first of its kind. The full constellation must fly by 2040.",
  );
  hline(28, 894, 968, INK, 2);
}

function drawMarketStrip(): void {
  kicker(28, 906, "MARKETS", GREEN);
  headline(28, 934, "NASDAQ 100 BRIEFLY TOUCHES BEAR MARKET IN AI SELL-OFF", 3, 540);
  vline(584, 934, 62, GREY, 1);
  drawPara(
    600,
    934,
    "The tech index fell 20% from its peak, then recovered to close down 0.6%. Nvidia fell 3.9%.",
    2,
    INK,
    396,
  );
  drawTextCenter(512, 1006, "SOURCES: REUTERS, CNN, AP, NPR, FCC, UKRAINE GENERAL STAFF", 1, GREY);
}

function main(): void {
  fillAll(PAPER);
  drawMasthead();
  drawLead();
  drawRows();
  drawMarketStrip();
  const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
  mkdirSync(outDir, { recursive: true });
  const buf = encodePng();
  writeFileSync(join(outDir, "entry.png"), buf);
  console.log(`wrote ${join(outDir, "entry.png")} (${buf.length} bytes, ${W}x${H})`);
}

main();
