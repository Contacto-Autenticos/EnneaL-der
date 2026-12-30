import sharp from 'sharp';
import fs from 'node:fs';

const isoBuf = await sharp('public/test-360/isotipo-test-360.webp')
  .resize(310, 310, { fit: 'inside' })
  .png()
  .toBuffer();

const svg = `
<svg width="1200" height="630" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#000d17" />
      <stop offset="55%" stop-color="#002d44" />
      <stop offset="100%" stop-color="#003f5e" />
    </linearGradient>
    <radialGradient id="glow" cx="24%" cy="50%" r="34%">
      <stop offset="0%" stop-color="#ddbe3d" stop-opacity="0.28" />
      <stop offset="100%" stop-color="#ddbe3d" stop-opacity="0" />
    </radialGradient>
  </defs>
  <rect width="1200" height="630" fill="url(#bg)" />
  <rect width="1200" height="630" fill="url(#glow)" />
  <rect x="0" y="0" width="1200" height="8" fill="#ddbe3d" />
  <rect x="0" y="622" width="1200" height="8" fill="#ddbe3d" />

  <text x="480" y="318" font-family="Segoe UI, Arial, sans-serif" font-size="112" font-weight="900" fill="#ffffff" letter-spacing="5">
    TEST <tspan fill="#ddbe3d">360</tspan>
  </text>
  <rect x="480" y="344" width="600" height="4" fill="#ddbe3d" />
  <text x="480" y="398" font-family="Segoe UI, Arial, sans-serif" font-size="30" font-weight="700" fill="#f1f5f9" letter-spacing="6">
    COMPETENCIAS DE LIDERAZGO
  </text>
</svg>
`;

await sharp(Buffer.from(svg))
  .composite([{ input: isoBuf, left: 115, top: 160 }])
  .jpeg({ quality: 92, mozjpeg: true })
  .toFile('public/test-360/og-test-360.jpg');

const sizeKB = (fs.statSync('public/test-360/og-test-360.jpg').size / 1024).toFixed(1);
console.log(`OG limpio generado: public/test-360/og-test-360.jpg (${sizeKB} KB)`);
