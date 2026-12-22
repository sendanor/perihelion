import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname } from 'node:path';

const mime = { '.xml':'application/xml; charset=utf-8', '.txt':'text/plain; charset=utf-8', '.css':'text/css', '.js':'text/javascript', '.html':'text/html', '.wasm':'application/wasm', '.png':'image/png' };
const port = Number(process.env.PORT ?? 4173);
createServer(async (req, res) => {
  const name = req.url.split('?')[0].slice(1) || 'index.html';
  try {
    if (!/^[\w.-]+$/.test(name) || !mime[extname(name)]) throw Error();
    const bytes = await readFile('dist/' + name);
    res.writeHead(200, { 'content-type': mime[extname(name)], 'cache-control':'no-cache' });
    res.end(bytes);
  } catch {
    res.writeHead(404).end();
  }
}).listen(port, '127.0.0.1', () => console.log('http://127.0.0.1:' + port));
