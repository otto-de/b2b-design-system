import { createReadStream } from 'node:fs';
import { realpath, stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import path from 'node:path';

const documentRoot = await realpath('/tmp');
const contentTypes = new Map([
  ['.avif', 'image/avif'],
  ['.css', 'text/css; charset=utf-8'],
  ['.eot', 'application/vnd.ms-fontobject'],
  ['.gif', 'image/gif'],
  ['.html', 'text/html; charset=utf-8'],
  ['.ico', 'image/x-icon'],
  ['.jpeg', 'image/jpeg'],
  ['.jpg', 'image/jpeg'],
  ['.js', 'text/javascript; charset=utf-8'],
  ['.json', 'application/json; charset=utf-8'],
  ['.map', 'application/json; charset=utf-8'],
  ['.mjs', 'text/javascript; charset=utf-8'],
  ['.otf', 'font/otf'],
  ['.pdf', 'application/pdf'],
  ['.png', 'image/png'],
  ['.svg', 'image/svg+xml'],
  ['.ttf', 'font/ttf'],
  ['.txt', 'text/plain; charset=utf-8'],
  ['.wasm', 'application/wasm'],
  ['.webp', 'image/webp'],
  ['.woff', 'font/woff'],
  ['.woff2', 'font/woff2'],
  ['.xml', 'application/xml'],
]);

const server = createServer((request, response) => {
  response.setHeader('Access-Control-Allow-Origin', '*');
  response.setHeader('Access-Control-Allow-Methods', 'GET, HEAD, OPTIONS');
  response.setHeader('Access-Control-Allow-Headers', '*');

  if (request.method === 'OPTIONS') {
    response.writeHead(204).end();
    return;
  }

  if (!['GET', 'HEAD'].includes(request.method)) {
    response.writeHead(405, { Allow: 'GET, HEAD, OPTIONS' }).end();
    return;
  }

  let url;
  let pathname;
  try {
    url = new URL(request.url ?? '/', 'http://localhost');
    pathname = decodeURIComponent(url.pathname);
  } catch {
    response.writeHead(400).end();
    return;
  }

  const requestedPath = path.resolve(documentRoot, `.${pathname}`);
  if (!isWithinRoot(requestedPath)) {
    response.writeHead(403).end();
    return;
  }

  void serveFile(requestedPath, pathname, url, request, response);
});

async function serveFile(requestedPath, pathname, url, request, response) {
  try {
    let filePath = await realpath(requestedPath);
    if (!isWithinRoot(filePath)) {
      response.writeHead(403).end();
      return;
    }

    let fileInfo = await stat(filePath);
    if (fileInfo.isDirectory()) {
      if (!pathname.endsWith('/')) {
        response.writeHead(301, {
          Location: `${url.pathname}/${url.search}`,
        }).end();
        return;
      }

      filePath = await realpath(path.join(filePath, 'index.html'));
      if (!isWithinRoot(filePath)) {
        response.writeHead(403).end();
        return;
      }
      fileInfo = await stat(filePath);
    }

    if (!fileInfo.isFile()) {
      response.writeHead(404).end();
      return;
    }

    response.setHeader(
      'Content-Type',
      contentTypes.get(path.extname(filePath).toLowerCase()) ??
        'application/octet-stream',
    );
    response.setHeader('Content-Length', fileInfo.size);
    response.writeHead(200);

    if (request.method === 'HEAD') {
      response.end();
      return;
    }

    const stream = createReadStream(filePath);
    stream.on('error', error => {
      console.error(`Failed to read ${filePath}`, error);
      if (response.headersSent) {
        response.destroy(error);
      } else {
        response.writeHead(500).end();
      }
    });
    stream.pipe(response);
  } catch (error) {
    if (error.code === 'ENOENT' || error.code === 'ENOTDIR') {
      response.writeHead(404).end();
      return;
    }

    console.error(`Failed to serve ${requestedPath}`, error);
    response.writeHead(500).end();
  }
}

function isWithinRoot(filePath) {
  return (
    filePath === documentRoot ||
    filePath.startsWith(`${documentRoot}${path.sep}`)
  );
}

server.listen(80, '0.0.0.0', () => {
  console.log(`Serving static files from ${documentRoot}`);
});
