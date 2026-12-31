/**
 * Generates every GritGrid brand asset from the shared vector geometry in
 * lib/brand/logo-art.ts: master SVGs, icon PNG set, maskable PWA icons,
 * Apple touch icon, multi-size favicon.ico and the Open Graph card.
 *
 * Usage: node scripts/generate-brand-assets.mjs
 */
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { BRAND, MARK_BOX, TILE, getMarkArt } from "../lib/brand/logo-art.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const BRAND_DIR = path.join(ROOT, "public", "brand");
const ICON_DIR = path.join(BRAND_DIR, "icons");
const PUBLIC_DIR = path.join(ROOT, "public");
const PREVIEW_DIR = process.env.BRAND_PREVIEW_DIR ?? "";

const f = (v) => Math.round(v * 1000) / 1000;

/* ------------------------------------------------------------------ SVG --- */

function strokeMarkup(s) {
  return `<path d="${s.d}" fill="none" stroke="${s.color}" stroke-width="${s.width}" stroke-linecap="${s.cap}" stroke-linejoin="${s.join}"/>`;
}

function dotMarkup(d) {
  return `<circle cx="${d.cx}" cy="${d.cy}" r="${d.r}" fill="${d.color}"/>`;
}

/** Inner markup of the mark (no <svg> wrapper), in the 256 box. */
function markBody(detail) {
  const art = getMarkArt(detail);
  return [
    ...art.mesh.map(strokeMarkup),
    ...art.dots.map(dotMarkup),
    ...art.ring.map(strokeMarkup),
    ...art.glyph.map(strokeMarkup),
  ].join("");
}

function markGroup(detail, scale, center = MARK_BOX / 2) {
  const t = `translate(${f(center)} ${f(center)}) scale(${f(scale)}) translate(${-MARK_BOX / 2} ${-MARK_BOX / 2})`;
  return `<g transform="${t}">${markBody(detail)}</g>`;
}

/** Standalone transparent mark SVG. */
function markSvg(detail, px = MARK_BOX) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${px}" height="${px}" viewBox="0 0 ${MARK_BOX} ${MARK_BOX}" role="img" aria-label="GritGrid">${markBody(detail)}</svg>`;
}

/** Definitions + body for the dark-purple rounded tile. `prefix` keeps gradient ids unique when embedded. */
function tileParts({ prefix = "gg", detail = "full", scale = TILE.markScale, rounded = true, glow = true, border = true }) {
  const r = rounded ? TILE.radius : 0;
  const innerR = rounded ? TILE.innerRadius : TILE.innerRadius * 0.4;
  const clipId = `${prefix}-clip`;

  let defs = `<clipPath id="${clipId}"><rect width="${MARK_BOX}" height="${MARK_BOX}" rx="${r}"/></clipPath>`;
  const layers = [
    `<rect width="${MARK_BOX}" height="${MARK_BOX}" rx="${r}" fill="${BRAND.tileBg}"/>`,
    `<rect x="${TILE.innerInset}" y="${TILE.innerInset}" width="${MARK_BOX - TILE.innerInset * 2}" height="${
      MARK_BOX - TILE.innerInset * 2
    }" rx="${innerR}" fill="${BRAND.tileInner}"/>`,
  ];

  if (glow) {
    defs +=
      `<radialGradient id="${prefix}-cool" cx="0.32" cy="0.6" r="0.56">` +
      `<stop offset="0" stop-color="${BRAND.navy}" stop-opacity="0.42"/>` +
      `<stop offset="1" stop-color="${BRAND.navy}" stop-opacity="0"/>` +
      `</radialGradient>` +
      `<radialGradient id="${prefix}-warm" cx="0.69" cy="0.55" r="0.54">` +
      `<stop offset="0" stop-color="${BRAND.orange}" stop-opacity="0.3"/>` +
      `<stop offset="1" stop-color="${BRAND.orange}" stop-opacity="0"/>` +
      `</radialGradient>`;
    layers.push(`<rect width="${MARK_BOX}" height="${MARK_BOX}" fill="url(#${prefix}-cool)"/>`);
    layers.push(`<rect width="${MARK_BOX}" height="${MARK_BOX}" fill="url(#${prefix}-warm)"/>`);
  }

  layers.push(markGroup(detail, scale));

  const body =
    `<g clip-path="url(#${clipId})">${layers.join("")}</g>` +
    (border && rounded
      ? `<rect x="${TILE.border / 2}" y="${TILE.border / 2}" width="${MARK_BOX - TILE.border}" height="${
          MARK_BOX - TILE.border
        }" rx="${r - TILE.border / 2}" fill="none" stroke="${BRAND.tileBorder}" stroke-width="${TILE.border}"/>`
      : "");

  return { defs, body };
}

function tileSvg(opts = {}, px = MARK_BOX) {
  const { defs, body } = tileParts(opts);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${px}" height="${px}" viewBox="0 0 ${MARK_BOX} ${MARK_BOX}" role="img" aria-label="GritGrid"><defs>${defs}</defs>${body}</svg>`;
}

function ogSvg() {
  const W = 1200;
  const H = 630;
  const tile = tileParts({ prefix: "ogt", detail: "full", scale: TILE.markScale, rounded: true, glow: true, border: true });
  const tileSize = 172;
  const tileX = 92;
  const tileY = 212;
  const art = getMarkArt("full");
  const ghost = 2.15;
  const ghostBody = [
    ...art.mesh.map(strokeMarkup),
    ...art.dots.map(dotMarkup),
    ...art.ring.map(strokeMarkup),
    ...art.glyph.map(strokeMarkup),
  ].join("");

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="GritGrid Company Dashboard">
<defs>
  <radialGradient id="og-plum" cx="0.12" cy="0" r="0.9">
    <stop offset="0" stop-color="#9565F5" stop-opacity="0.26"/>
    <stop offset="0.55" stop-color="#9565F5" stop-opacity="0"/>
  </radialGradient>
  <radialGradient id="og-vignette" cx="0.5" cy="0.5" r="0.75">
    <stop offset="0.55" stop-color="#0B0814" stop-opacity="0"/>
    <stop offset="1" stop-color="#0B0814" stop-opacity="0.55"/>
  </radialGradient>
  <linearGradient id="og-accent" x1="0" y1="0" x2="1" y2="0">
    <stop offset="0" stop-color="${BRAND.orange}"/>
    <stop offset="1" stop-color="${BRAND.navy}"/>
  </linearGradient>
  <pattern id="og-grid" width="24" height="24" patternUnits="userSpaceOnUse">
    <circle cx="1.3" cy="1.3" r="1.3" fill="#D2C1FF" fill-opacity="0.11"/>
  </pattern>
  ${tile.defs}
</defs>
<rect width="${W}" height="${H}" fill="${BRAND.canvas}"/>
<rect width="${W}" height="${H}" fill="url(#og-grid)"/>
<rect width="${W}" height="${H}" fill="url(#og-plum)"/>
<g transform="translate(1010 330) scale(${ghost}) translate(-128 -128)" opacity="0.085">${ghostBody}</g>
<rect width="${W}" height="${H}" fill="url(#og-vignette)"/>
<g transform="translate(${tileX} ${tileY}) scale(${tileSize / MARK_BOX})">${tile.body}</g>
<text x="304" y="296" font-family="Geist, 'Noto Sans', 'DejaVu Sans', sans-serif" font-size="96" font-weight="600" letter-spacing="-2" fill="${BRAND.ink}">GritGrid</text>
<text x="307" y="350" font-family="Geist, 'Noto Sans', 'DejaVu Sans', sans-serif" font-size="25" font-weight="500" letter-spacing="7.6" fill="${BRAND.muted}">COMPANY DASHBOARD</text>
<rect x="307" y="380" width="96" height="7" rx="3.5" fill="url(#og-accent)"/>
<text x="307" y="446" font-family="Geist, 'Noto Sans', 'DejaVu Sans', sans-serif" font-size="24" font-weight="400" fill="#8C82A0">Workforce · Attendance · Customers · Delivery · Automation · Governance</text>
</svg>`;
}

/* ------------------------------------------------------------------ PNG --- */

async function renderPng(svg, size) {
  const hi = Math.max(size * 4, 256);
  const buffer = await sharp(Buffer.from(svg), { density: 96 })
    .resize(hi, hi, { fit: "fill" })
    .png()
    .toBuffer();
  return sharp(buffer).resize(size, size, { kernel: "lanczos3" }).png({ compressionLevel: 9 }).toBuffer();
}

/** Multi-size ICO container with PNG-compressed entries. */
function buildIco(entries) {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(entries.length, 4);
  let offset = 6 + 16 * entries.length;
  const dir = [];
  for (const { size, data } of entries) {
    const e = Buffer.alloc(16);
    e.writeUInt8(size >= 256 ? 0 : size, 0);
    e.writeUInt8(size >= 256 ? 0 : size, 1);
    e.writeUInt8(0, 2);
    e.writeUInt8(0, 3);
    e.writeUInt16LE(1, 4);
    e.writeUInt16LE(32, 6);
    e.writeUInt32LE(data.length, 8);
    e.writeUInt32LE(offset, 12);
    offset += data.length;
    dir.push(e);
  }
  return Buffer.concat([header, ...dir, ...entries.map((e) => e.data)]);
}

/* --------------------------------------------------------------- outputs --- */

async function main() {
  await mkdir(ICON_DIR, { recursive: true });
  if (PREVIEW_DIR) await mkdir(PREVIEW_DIR, { recursive: true });

  const written = [];

  const write = async (file, data) => {
    await writeFile(file, data);
    written.push(`${path.relative(ROOT, file)} (${Buffer.isBuffer(data) ? data.length : Buffer.byteLength(data)} bytes)`);
  };

  // Vector masters
  await write(path.join(BRAND_DIR, "gritgrid-logo.svg"), markSvg("full"));
  await write(path.join(BRAND_DIR, "gritgrid-logo-simple.svg"), markSvg("simple"));
  await write(
    path.join(BRAND_DIR, "gritgrid-logo-tile.svg"),
    tileSvg({ detail: "full", scale: TILE.markScale, rounded: true, glow: true, border: true }),
  );
  await write(
    path.join(ICON_DIR, "icon.svg"),
    tileSvg({ prefix: "ggi", detail: "full", scale: TILE.markScale, rounded: true, glow: true, border: true }),
  );

  // Icon PNG set — compact icons use the simplified mark so 16/32px stay legible.
  const small = (size) =>
    tileSvg({
      prefix: `ggs${size}`,
      detail: "simple",
      scale: size <= 16 ? 0.92 : TILE.markScaleCompact,
      rounded: true,
      glow: size > 16,
      border: true,
    });
  const regular = (size, detail = "full", scale = TILE.markScale) =>
    tileSvg({ prefix: `ggr${size}`, detail, scale, rounded: true, glow: true, border: true });

  for (const size of [16, 32, 48]) {
    await write(path.join(ICON_DIR, `icon-${size}.png`), await renderPng(small(size), size));
  }
  for (const size of [64, 96]) {
    await write(
      path.join(ICON_DIR, `icon-${size}.png`),
      await renderPng(regular(size, "simple", 0.78), size),
    );
  }
  for (const size of [128, 192, 256, 384, 512]) {
    await write(path.join(ICON_DIR, `icon-${size}.png`), await renderPng(regular(size, "full"), size));
  }

  // Maskable PWA icons: full-bleed square, mark kept inside the 80% safe zone.
  const maskable = (size) =>
    tileSvg({ prefix: `ggm${size}`, detail: "full", scale: TILE.maskableScale, rounded: false, glow: true, border: false });
  await write(path.join(ICON_DIR, "icon-maskable-192.png"), await renderPng(maskable(192), 192));
  await write(path.join(ICON_DIR, "icon-maskable-512.png"), await renderPng(maskable(512), 512));

  // Apple touch icon: full-bleed square (iOS applies its own mask).
  const apple = tileSvg({
    prefix: "gga",
    detail: "full",
    scale: TILE.appleScale,
    rounded: false,
    glow: true,
    border: false,
  });
  await write(path.join(ICON_DIR, "apple-touch-icon-180.png"), await renderPng(apple, 180));

  // Social card
  const ogBuffer = await sharp(Buffer.from(ogSvg()), { density: 96 }).png({ compressionLevel: 9 }).toBuffer();
  await write(path.join(BRAND_DIR, "og-image.png"), ogBuffer);

  // Multi-size favicon at the site root
  const icoEntries = [];
  for (const size of [16, 32, 48]) {
    icoEntries.push({ size, data: await renderPng(small(size), size) });
  }
  await write(path.join(PUBLIC_DIR, "favicon.ico"), buildIco(icoEntries));

  // Optional contact sheet for visual review (never committed)
  if (PREVIEW_DIR) {
    const sheetSvg = (sizes) =>
      `<svg xmlns="http://www.w3.org/2000/svg" width="${sizes.reduce((a, s) => a + s + 16, 24)}" height="560">` +
      `<rect width="100%" height="100%" fill="#ffffff"/>` +
      sizes
        .map((s, i) => {
          const x = 12 + sizes.slice(0, i).reduce((a, v) => a + v + 16, 0);
          return `<image x="${x}" y="12" width="${s}" height="${s}" href="data:image/png;base64,__PNG${s}__"/>`;
        })
        .join("") +
      `</svg>`;
    for (const [name, sizes] of [
      ["small", [16, 32, 48, 64]],
      ["large", [96, 128, 192]],
    ]) {
      let svg = sheetSvg(sizes);
      for (const s of sizes) {
        const buf = await renderPng(name === "small" ? small(s) : regular(s, s <= 96 ? "simple" : "full", s <= 96 ? 0.78 : TILE.markScale), s);
        svg = svg.replace(`__PNG${s}__`, buf.toString("base64"));
      }
      const out = await sharp(Buffer.from(svg)).png().toBuffer();
      await writeFile(path.join(PREVIEW_DIR, `sheet-${name}.png`), out);
    }
  }

  console.log(`Generated ${written.length} brand assets:`);
  for (const line of written) console.log("  " + line);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
