import { success } from '../utils/helpers.js';

// 多巴胺渐变色板
const PALETTES = [
  ['#6366f1', '#8b5cf6', '#ec4899'],
  ['#f59e0b', '#ef4444', '#ec4899'],
  ['#10b981', '#06b6d4', '#3b82f6'],
  ['#8b5cf6', '#d946ef', '#f43f5e'],
  ['#3b82f6', '#6366f1', '#8b5cf6'],
  ['#f97316', '#f59e0b', '#eab308'],
  ['#06b6d4', '#3b82f6', '#8b5cf6'],
  ['#ec4899', '#f43f5e', '#f97316'],
  ['#14b8a6', '#10b981', '#84cc16'],
  ['#a855f7', '#6366f1', '#3b82f6'],
];

// 根据字符串生成稳定 hash
function hashStr(str) {
  let h = 0;
  for (let i = 0; i < str.length; i++) {
    h = ((h << 5) - h + str.charCodeAt(i)) | 0;
  }
  return Math.abs(h);
}

const EMOJIS = ['📚', '💻', '🚀', '✨', '🎨', '📖', '🛠️', '🧠', '🌟', '⚡', '🎯', '🗺️', '📝', '🔧', '💡'];

function makeSvg({ w, h, seed, label, emoji }) {
  const idx = hashStr(seed) % PALETTES.length;
  const [c1, c2, c3] = PALETTES[idx];
  const eid = `g${hashStr(seed) % 100000}`;
  const em = emoji || EMOJIS[hashStr(seed + 'emoji') % EMOJIS.length];
  const fontSize = Math.round(Math.min(w, h) * 0.25);
  const labelSize = Math.round(Math.min(w, h) * 0.08);
  const text = label ? label.slice(0, 20) : '';

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
  <defs>
    <linearGradient id="${eid}" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${c1}"/>
      <stop offset="50%" stop-color="${c2}"/>
      <stop offset="100%" stop-color="${c3}"/>
    </linearGradient>
    <radialGradient id="r${eid}" cx="30%" cy="30%">
      <stop offset="0%" stop-color="#ffffff" stop-opacity="0.25"/>
      <stop offset="100%" stop-color="#ffffff" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="${w}" height="${h}" fill="url(#${eid})"/>
  <rect width="${w}" height="${h}" fill="url(#r${eid})"/>
  <circle cx="${w * 0.85}" cy="${h * 0.2}" r="${Math.min(w, h) * 0.15}" fill="#ffffff" opacity="0.1"/>
  <circle cx="${w * 0.15}" cy="${h * 0.8}" r="${Math.min(w, h) * 0.2}" fill="#ffffff" opacity="0.08"/>
  <text x="${w / 2}" y="${h / 2}" font-size="${fontSize}" text-anchor="middle" dominant-baseline="central">${em}</text>
  ${text ? `<text x="${w / 2}" y="${h * 0.82}" font-size="${labelSize}" font-family="sans-serif" font-weight="bold" text-anchor="middle" fill="#ffffff" opacity="0.9">${text}</text>` : ''}
</svg>`;
}

export function placeholder(req, res) {
  const w = Math.min(1600, Math.max(100, parseInt(req.query.w) || 800));
  const h = Math.min(1600, Math.max(100, parseInt(req.query.h) || 450));
  const seed = req.query.seed || 'xingtu';
  const label = req.query.label || '';
  const emoji = req.query.emoji || '';
  const svg = makeSvg({ w, h, seed, label, emoji });
  res.set('Content-Type', 'image/svg+xml');
  res.set('Cache-Control', 'public, max-age=86400');
  res.send(svg);
}
