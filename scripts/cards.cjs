// Optional offline renderer. The PNGs are committed, no runtime dependencies.
const { mkdirSync, writeFileSync } = require('node:fs');
const { createCanvas, loadImage, GlobalFonts } = require('@napi-rs/canvas');

const cards = {
  home: ['Lightweight game clipping', 'for Windows'],
  'medal-alternative': ['Switching from Medal', 'to ClipZero'],
  'compare-medal': ['ClipZero vs Medal', 'CPU, memory and sharing'],
  'compare-outplayed': ['ClipZero vs Outplayed', 'Hotkeys or highlights?'],
  'guides-how-to-clip-games': ['Clip the last 30 seconds', 'of your game'],
  'guides-low-end-pc': ['Recording settings', 'for a low-end PC'],
  'guides-discord': ['Compress game clips', 'for Discord'],
  faq: ['Frequently asked', 'questions'],
  about: ['About ClipZero', 'Free and open source'],
  privacy: ['Privacy at ClipZero', 'What stays on your PC?']
};

async function render() {
  const out = 'assets/social';
  mkdirSync(out, { recursive: true });
  const logo = await loadImage('assets/img/logo.webp');
  if (!GlobalFonts.registerFromPath('assets/fonts/plus-jakarta-sans-latin.woff2', 'Jakarta')) throw Error('Missing font');
  const amber = '#ffb900', white = '#f5f5f4';
  for (const [slug, lines] of Object.entries(cards)) {
    const canvas = createCanvas(1200, 630);
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#0b0b0b';
    ctx.fillRect(0, 0, 1200, 630);
    ctx.drawImage(logo, 74, 66, 70, 60);
    ctx.font = '800 44px Jakarta';
    ctx.fillStyle = white;
    ctx.fillText('ClipZero', 162, 113);
    ctx.font = '600 26px Jakarta';
    ctx.fillStyle = '#a8a8a3';
    ctx.textAlign = 'right';
    ctx.fillText('clipzero.app', 1124, 105);
    ctx.textAlign = 'left';
    let size = 87;
    do {
      ctx.font = '800 ' + size-- + 'px Jakarta';
    } while (lines.some(line => ctx.measureText(line).width > 1050));
    lines.forEach((line, i) => {
      ctx.fillStyle = i ? amber : white;
      ctx.fillText(line, 72, 264 + i * 105);
    });
    // The selected interval and playhead echo the trim control in the app.
    ctx.fillStyle = '#201b0d';
    ctx.fillRect(342, 450, 546, 124);
    for (let n = 0; n < 100; n++) {
      const x = 75 + 10.5 * n;
      const h = 9 + 82 * Math.abs(Math.sin(n * .16) * Math.cos(n * .37) * Math.sin(n * 2.1));
      ctx.fillStyle = x >= 342 && x < 888 ? amber : '#494949';
      ctx.beginPath();
      ctx.roundRect(x, 512 - h / 2, 5, h, 2.5);
      ctx.fill();
    }
    ctx.strokeStyle = amber;
    ctx.lineWidth = 3;
    ctx.strokeRect(342, 450, 546, 124);
    ctx.fillStyle = white;
    ctx.fillRect(743, 442, 4, 140);
    ctx.beginPath();
    ctx.moveTo(734, 434);
    ctx.lineTo(756, 434);
    ctx.lineTo(745, 450);
    ctx.fill();
    writeFileSync(out + '/' + slug + '.png', canvas.toBuffer('image/png'));
  }
}
render();
