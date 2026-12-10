const fs = require('node:fs');
const path = require('node:path');

const appRoot = path.resolve(__dirname, '..');
const source = path.join(appRoot, 'dist');
const destination = path.resolve(appRoot, '..', 'ios', 'OctopusMobile', 'Sources', 'OctopusMobile', 'Resources', 'Web');

if (!fs.existsSync(path.join(source, 'index.html'))) {
  throw new Error('The Vite production bundle is missing. Run `npm run build` first.');
}
fs.rmSync(destination, { recursive: true, force: true });
fs.mkdirSync(destination, { recursive: true });
fs.cpSync(source, destination, { recursive: true });
console.log(`Embedded ${fs.readdirSync(destination).length} top-level web assets into ${destination}`);
