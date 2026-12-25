/** A picture of your best options, sized for a phone, to send on WhatsApp or keep. It's drawn here in the browser and nothing is uploaded. */
const W = 1080, H = 1350, INK = '#1c252c', LIME = '#aeea00', SOFT = '#eefbc8', EDGE = 80;
const face = (weight, size) => `${weight} ${size}px Bricolage, system-ui, sans-serif`;
/** Cuts text into lines that fit, and ends the last with a dot-dot-dot if there's more. */
export function wrap(fits, text, most) {
  const lines = []; let line = '';
  for (const word of text.split(' ')) { const next = line ? `${line} ${word}` : word; if (!line || fits(next)) line = next; else { lines.push(line); line = word; } }
  lines.push(line); if (lines.length <= most) return lines;
  let last = lines[most - 1]; while (last.includes(' ') && !fits(`${last}…`)) last = last.slice(0, last.lastIndexOf(' ')); return [...lines.slice(0, most - 1), `${last}…`];
}
/** picks: [{ college, course, chance }], five at most. */
export async function draw({ exam, rank, picks, more }) {
  await Promise.all([document.fonts.load(face(800, 80)), document.fonts.load(face(500, 34))]).catch(() => {});
  const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); g.textBaseline = 'alphabetic';
  const put = (text, x, y, font, colour, most = 1, width = W - EDGE * 2, step = 1.12) => { g.font = font; g.fillStyle = colour; const size = +font.match(/(\d+)px/)[1], lines = wrap((t) => g.measureText(t).width <= width, text, most); lines.forEach((l, i) => g.fillText(l, x, y + i * size * step)); return y + (lines.length - 1) * size * step; };
  g.fillStyle = LIME; g.fillRect(0, 0, W, H);
  const under = put(rank ? `My ${exam} rank ${rank} could get me` : `What my ${exam} rank could get me`, EDGE, 150, face(800, 78), INK, 3);
  const top = under + 60, foot = 190, room = H - foot - top, each = room / picks.length;
  g.fillStyle = '#fff'; g.beginPath(); g.roundRect(EDGE - 30, top, W - EDGE * 2 + 60, room, 36); g.fill();
  picks.forEach((p, i) => {
    const y = top + each * i, mid = y + each / 2; if (i) { g.fillStyle = '#d5dbdf'; g.fillRect(EDGE, y, W - EDGE * 2, 2); }
    g.font = face(700, 28); const wide = g.measureText(p.chance).width + 44; g.fillStyle = p.chance === 'Safe' ? LIME : SOFT; g.beginPath(); g.roundRect(W - EDGE - wide, mid - 27, wide, 54, 27); g.fill(); g.fillStyle = INK; g.fillText(p.chance, W - EDGE - wide + 22, mid + 10);
    put(p.college, EDGE, mid - 8, face(800, 40), INK, 1, W - EDGE * 2 - wide - 24); put(p.course, EDGE, mid + 38, face(500, 30), '#55626b', 1, W - EDGE * 2 - wide - 24);
  });
  put(more, EDGE, H - 118, face(700, 34), INK); put('From official closing ranks. A guide, not a promise.', EDGE, H - 72, face(500, 28), INK);
  g.font = face(800, 40); g.textAlign = 'right'; g.fillText('Collego', W - EDGE, H - 118); g.textAlign = 'left';
  return new Promise((go) => { c.toBlob((b) => go(new File([b], 'my-colleges.png', { type: 'image/png' })), 'image/png'); });
}
