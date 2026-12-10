const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const home = (process.env.OCTOPUS_HOME ?? '').trim() || path.join(os.homedir(), '.octopus');
const file = path.join(home, 'client', 'mobile', 'pairing-token');
try {
  const token = fs.readFileSync(file, 'utf8').trim();
  if (!/^[A-Za-z0-9_-]{40,}$/.test(token)) throw new Error('Pairing token file is malformed.');
  process.stdout.write(`${token}\n`);
} catch (error) {
  process.stderr.write(`Mobile pairing token is not available at ${file}. Start the Octopus mobile host first.\n`);
  process.exitCode = 1;
}
