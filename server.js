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
    execSync('./node_modules/.bin/vite build', { stdio: 'inherit', cwd: __dirname });
    console.log('Build completed successfully!');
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
