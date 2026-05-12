const { spawn } = require('child_process');
const https = require('https');
const fs = require('fs');
const path = require('path');

const BINARY_DIR = path.join(__dirname, '..', 'bin');
const BINARY_PATH = path.join(BINARY_DIR, 'cloudflared.exe');

// Download URL for cloudflared Windows amd64
const DOWNLOAD_URL = 'https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-windows-amd64.exe';

let tunnelProcess = null;
let tunnelUrl = null;
let tunnelStatus = 'idle'; // idle | downloading | starting | running | error

function downloadCloudflared() {
  return new Promise((resolve, reject) => {
    if (!fs.existsSync(BINARY_DIR)) fs.mkdirSync(BINARY_DIR, { recursive: true });
    if (fs.existsSync(BINARY_PATH)) return resolve();

    console.log('[tunnel] Downloading cloudflared...');
    const file = fs.createWriteStream(BINARY_PATH);

    const follow = (url) => {
      https.get(url, (res) => {
        if (res.statusCode === 301 || res.statusCode === 302) {
          return follow(res.headers.location);
        }
        if (res.statusCode !== 200) {
          return reject(new Error(`Download failed: HTTP ${res.statusCode}`));
        }
        res.pipe(file);
        file.on('finish', () => { file.close(); console.log('[tunnel] cloudflared downloaded.'); resolve(); });
      }).on('error', reject);
    };

    follow(DOWNLOAD_URL);
  });
}

function startTunnel(port, onUrl, onStop) {
  if (tunnelProcess) return; // already running

  tunnelStatus = 'downloading';
  onUrl(null, 'downloading');

  downloadCloudflared()
    .then(() => {
      tunnelStatus = 'starting';
      onUrl(null, 'starting');

      tunnelProcess = spawn(BINARY_PATH, [
        'tunnel', '--url', `http://localhost:${port}`,
        '--no-autoupdate',
      ], { stdio: ['ignore', 'pipe', 'pipe'] });

      const parse = (data) => {
        const text = data.toString();
        // cloudflared prints the URL in both stdout and stderr
        const match = text.match(/https:\/\/[a-z0-9-]+\.trycloudflare\.com/);
        if (match && !tunnelUrl) {
          tunnelUrl = match[0];
          tunnelStatus = 'running';
          console.log(`[tunnel] Public URL: ${tunnelUrl}`);
          onUrl(tunnelUrl, 'running');
        }
      };

      tunnelProcess.stdout.on('data', parse);
      tunnelProcess.stderr.on('data', parse);

      tunnelProcess.on('exit', (code) => {
        console.log(`[tunnel] cloudflared exited (code ${code})`);
        tunnelProcess = null;
        tunnelUrl = null;
        tunnelStatus = 'idle';
        onStop();
      });
    })
    .catch((err) => {
      tunnelStatus = 'error';
      console.error('[tunnel] Error:', err.message);
      onUrl(null, 'error');
    });
}

function stopTunnel() {
  if (tunnelProcess) {
    tunnelProcess.kill();
    tunnelProcess = null;
    tunnelUrl = null;
    tunnelStatus = 'idle';
  }
}

function getState() {
  return { url: tunnelUrl, status: tunnelStatus };
}

module.exports = { startTunnel, stopTunnel, getState };
