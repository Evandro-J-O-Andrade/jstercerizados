import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve } from 'path';
import { spawn } from 'child_process';
import { readFileSync } from 'fs';

const PORT = 9001;

function devApiServer(): Plugin {
  let apiProcess: ReturnType<typeof spawn> | null = null;

  const stopApiServer = () => {
    if (!apiProcess) return;
    const processToStop = apiProcess;
    apiProcess = null;
    if (!processToStop.killed) processToStop.kill();
  };

  return {
    name: 'dev-api-server',
    apply: 'serve',
    configureServer(server) {
      server.httpServer?.on('listening', () => {
        if (!apiProcess) {
          apiProcess = spawn('node', [resolve(__dirname, 'server.js')], {
            stdio: 'inherit',
            env: {
              ...process.env,
            },
          });
          const childProcess = apiProcess;
          childProcess.once('error', (error) => {
            server.config.logger.error(
              `[dev-api-server] Não foi possível iniciar o backend na porta 9001: ${error.message}`,
            );
            apiProcess = null;
          });
          childProcess.once('exit', (code, signal) => {
            if (apiProcess === childProcess) apiProcess = null;
            if (code !== 0 && signal !== 'SIGTERM') {
              server.config.logger.error(
                `[dev-api-server] Backend encerrado (code=${String(code)}, signal=${String(signal)}). Verifique a porta 9001 e encerre somente a instância antiga da J&S Empregos.`,
              );
            }
          });
        }
      });
      server.httpServer?.once('close', stopApiServer);
      // Ensure charset=utf-8 is sent for HTML responses
      server.middlewares.use((req, res, next) => {
        const requestUrl = new URL(req.url ?? '/', 'http://localhost');
        const acceptsMarkdown = String(req.headers.accept ?? '')
          .toLowerCase()
          .includes('text/markdown');
        if (requestUrl.pathname === '/' && acceptsMarkdown) {
          res.statusCode = 200;
          res.setHeader('Content-Type', 'text/markdown; charset=utf-8');
          res.setHeader(
            'Link',
            '<https://jsempregos.com.br/llms.txt>; rel="alternate"; type="text/plain", <https://jsempregos.com.br/index.md>; rel="alternate"; type="text/markdown"',
          );
          res.end(readFileSync(resolve(__dirname, 'public/index.md')));
          return;
        }
        next();
      });
      server.middlewares.use((req, res, next) => {
        const originalEnd = res.end;
        res.end = function (chunk?: any, encoding?: any) {
          if (
            res.getHeader('Content-Type')?.toString().startsWith('text/html') &&
            !res.getHeader('Content-Type')?.toString().includes('charset')
          ) {
            res.setHeader('Content-Type', 'text/html; charset=utf-8');
          }
          if (
            res
              .getHeader('Content-Type')
              ?.toString()
              .startsWith('text/javascript') &&
            !res.getHeader('Content-Type')?.toString().includes('charset')
          ) {
            res.setHeader('Content-Type', 'text/javascript; charset=utf-8');
          }
          if (
            res.getHeader('Content-Type')?.toString().startsWith('text/css') &&
            !res.getHeader('Content-Type')?.toString().includes('charset')
          ) {
            res.setHeader('Content-Type', 'text/css; charset=utf-8');
          }
          return originalEnd.call(this, chunk, encoding);
        };
        next();
      });
      server.middlewares.use(async (req, res, next) => {
        const url = new URL(
          req.url ?? '',
          `http://localhost:${server.config.server?.port ?? 3000}`,
        );
        if (url.pathname.startsWith('/api/')) {
          const target = `http://localhost:${PORT}${url.pathname}${url.search}`;
          const rawBody = await new Promise<string>((resolve, reject) => {
            let data = '';
            req.on('data', (chunk) => (data += chunk));
            req.on('end', () => resolve(data));
            req.on('error', reject);
          });
          const response = await fetch(target, {
            method: req.method,
            headers: { 'Content-Type': 'application/json' },
            body: rawBody,
          });
          const data = await response.json();
          res.statusCode = response.status;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify(data));
        } else {
          next();
        }
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), devApiServer()],
  base: '/',
  server: {
    port: 3000,
    strictPort: true,
    open: false,
    watch: {
      ignored: ['**/_work/**'],
    },
  },
  build: {
    outDir: 'dist',
    sourcemap: true,
    minify: 'esbuild',
  },
  resolve: {
    alias: {
      '@': resolve(__dirname, 'src'),
    },
  },
});
