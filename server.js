const express = require('express');
const path = require('path');
const app = express();
const PORT = process.env.PORT || 3000;

// Serve arquivos estáticos do build
app.use(express.static(path.join(__dirname, 'dist')));

// SPA fallback - redireciona todas as rotas para index.html
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'dist', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`Elo Nutri running on port ${PORT}`);
});
