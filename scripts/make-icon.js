// NOTE: the shipped icon is now derived from assets-original/splashlogo.png (see THIRD_PARTY_NOTICES.txt).
// This script only renders the old placeholder icon and is no longer used by the build.
// Renders the app icon (src/icon.png, build/icon.ico). Dev-only; needs puppeteer-core + ImageMagick.
const puppeteer = require('puppeteer-core'), { execSync } = require('child_process'), path = require('path');
const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40" width="256" height="256"><defs><linearGradient id="lg1" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2a7bff"/><stop offset="1" stop-color="#0b46c8"/></linearGradient></defs><rect x="2" y="2" width="36" height="36" rx="8" fill="url(#lg1)"/><path d="M7 25c4-10 6-10 9-3s6 3 8-4" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M27 7l6 6-10 10-7 1 1-7z" fill="#f2f5fb"/><path d="M27 7l6 6-1.800 1.800-6-6z" fill="#222"/></svg>';
(async () => {
  const br = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox'], defaultViewport: { width: 256, height: 256 } });
  const pg = await br.newPage(); await pg.setContent('<body style="margin:0;background:transparent">' + svg + '</body>');
  const root = path.join(__dirname, '..'); await pg.screenshot({ path: path.join(root, 'src', 'icon.png'), omitBackground: true }); await br.close();
  execSync(`convert "${path.join(root, 'src', 'icon.png')}" -define icon:auto-resize=256,128,64,48,32,16 "${path.join(root, 'build', 'icon.ico')}"`);
})();
