import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const HOST = process.env.HOST || '127.0.0.1';

app.use(express.static(path.join(__dirname, 'public')));

app.get('/config', (req, res) => {
  res.sendFile(path.join(__dirname, 'config.json'));
});

// SPA fallback to index for unexpected routes
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

function start(port) {
  const server = app
    .listen(port, HOST, () => {
      const actual = server.address().port;
      console.log(`Server running at http://${HOST}:${actual}`);
    })
    .on('error', (err) => {
      if (['EACCES', 'EADDRINUSE', 'EPERM'].includes(err.code)) {
        console.error(`Port ${port} unavailable (${err.code}). Trying random port...`);
        start(0);
      } else {
        console.error('Server start failed:', err);
        process.exit(1);
      }
    });
}

start(PORT);
