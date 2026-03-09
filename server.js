import { execSync } from 'child_process';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const distPath = path.join(__dirname, 'dist');

// Build if dist folder doesn't exist
if (!fs.existsSync(distPath)) {
  console.log('dist/ not found, running build...');
  try {
    // Try multiple build approaches
    const buildCommands = [
      'node ./node_modules/vite/bin/vite.js build',
      './node_modules/.bin/vite build',
      'npx vite build',
    ];
    
    let built = false;
    for (const cmd of buildCommands) {
      try {
        console.log(`Trying: ${cmd}`);
        execSync(cmd, { stdio: 'inherit', cwd: __dirname, env: { ...process.env, NODE_ENV: 'production' } });
        console.log('Build completed successfully!');
        built = true;
        break;
      } catch (e) {
        console.error(`Command "${cmd}" failed: ${e.message}`);
      }
    }
    
    if (!built) {
      console.error('All build commands failed. Please build locally and include dist/ in your deployment.');
      process.exit(1);
    }
  } catch (err) {
    console.error('Build failed:', err.message);
    process.exit(1);
  }
}

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.static(distPath));

app.get('*', (req, res) => {
  res.sendFile(path.join(distPath, 'index.html'));
});

app.listen(PORT, () => {
  console.log(`Elo Nutri running on port ${PORT}`);
});
