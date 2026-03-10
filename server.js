import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const distPath = path.join(__dirname, 'dist');

if (!fs.existsSync(distPath)) {
  console.error('ERROR: dist/ folder not found. The build is done automatically via GitHub Actions.');
  console.error('Please check that the GitHub Actions workflow ran successfully.');
  process.exit(1);
}

const app = express();
const PORT = process.env.PORT || 3000;

// CRITICAL: index.html must NEVER be cached by the browser.
// This prevents the #1 cause of white screens: stale HTML referencing deleted JS bundles.
app.get('/', sendIndex);
app.get('/index.html', sendIndex);

function sendIndex(req, res) {
  res.set({
    'Cache-Control': 'no-cache, no-store, must-revalidate',
    'Pragma': 'no-cache',
    'Expires': '0',
  });
  res.sendFile(path.join(distPath, 'index.html'));
}

// Static assets (JS/CSS with content hashes) can be cached long-term
app.use(express.static(distPath, {
  maxAge: '1y',
  immutable: true,
  setHeaders(res, filePath) {
    // But service worker and manifest must not be cached
    const basename = path.basename(filePath);
    if (basename === 'sw.js' || basename === 'registerSW.js' || basename === 'manifest.webmanifest') {
      res.set('Cache-Control', 'no-cache, no-store, must-revalidate');
    }
  },
}));

// SPA fallback: all other routes serve index.html (also uncached)
app.get('*', sendIndex);

app.listen(PORT, () => {
  console.log(`Elo Nutri running on port ${PORT}`);
});
