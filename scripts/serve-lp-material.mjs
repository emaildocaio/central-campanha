// Servidor estático só para pré-visualização local (não subir para a hospedagem).
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = fileURLToPath(new URL('../lp-pedir-material/', import.meta.url));
const tipos = { '.html': 'text/html; charset=utf-8', '.jpg': 'image/jpeg', '.png': 'image/png', '.ttf': 'font/ttf', '.otf': 'font/otf', '.svg': 'image/svg+xml' };

createServer(async (req, res) => {
  const caminho = decodeURIComponent(req.url.split('?')[0]);
  const arquivo = join(raiz, caminho === '/' ? 'index.html' : caminho);
  try {
    const buf = await readFile(arquivo);
    res.writeHead(200, { 'Content-Type': tipos[extname(arquivo)] ?? 'application/octet-stream' });
    res.end(buf);
  } catch {
    res.writeHead(404).end('404');
  }
}).listen(4180, () => console.log('preview em http://localhost:4180'));
