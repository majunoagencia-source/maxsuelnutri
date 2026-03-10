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

app.use(express.static(distPath));

app.get('*', (req, res) => {
  res.sendFile(path.join(distPath, 'index.html'));
});

app.listen(PORT, () => {
  console.log(`Elo Nutri running on port ${PORT}`);
});
