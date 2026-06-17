import { createHash, timingSafeEqual } from 'node:crypto';
import type { Server as HttpServer } from 'node:http';
import { createMcpExpressApp } from '@modelcontextprotocol/sdk/server/express.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import type { NextFunction, Request, Response } from 'express';
import type { OpenAecRuntime } from './runtime.js';
import { createMcpServer } from './server.js';

export async function runStdio(runtime: OpenAecRuntime): Promise<void> {
  const server = await createMcpServer(runtime);
  await server.connect(new StdioServerTransport());
}

function tokenDigest(value: string): Buffer {
  return createHash('sha256').update(value).digest();
}

export async function startHttp(runtime: OpenAecRuntime): Promise<HttpServer> {
  const expectedToken = runtime.config.httpToken;
  if (expectedToken === undefined) throw new Error('HTTP token must be validated before startup.');
  const app = createMcpExpressApp({ host: runtime.config.host });

  app.get('/health', (_request, response) => response.status(200).json({ status: 'ok' }));
  app.get('/ready', async (_request, response) => {
    try {
      await runtime.adapter.listCapabilities();
      response.status(200).json({ status: 'ready', adapter: runtime.adapter.id });
    } catch {
      response.status(503).json({ status: 'not_ready' });
    }
  });

  app.use('/mcp', (request: Request, response: Response, next: NextFunction) => {
    const authorization = request.header('authorization');
    const supplied = authorization?.startsWith('Bearer ') === true ? authorization.slice(7) : '';
    const actualDigest = tokenDigest(supplied);
    const expectedDigest = tokenDigest(expectedToken);
    if (actualDigest.length !== expectedDigest.length || !timingSafeEqual(actualDigest, expectedDigest)) {
      response.status(401).json({ jsonrpc: '2.0', error: { code: -32001, message: 'Unauthorized' }, id: null });
      return;
    }
    next();
  });

  app.post('/mcp', async (request, response) => {
    const server = await createMcpServer(runtime);
    const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined });
    try {
      await server.connect(transport);
      await transport.handleRequest(request, response, request.body);
      response.on('close', () => { void transport.close(); void server.close(); });
    } catch {
      if (!response.headersSent) response.status(500).json({ jsonrpc: '2.0', error: { code: -32603, message: 'Internal server error' }, id: null });
      await transport.close();
      await server.close();
    }
  });
  const methodNotAllowed = (_request: Request, response: Response) => response.status(405).json({ jsonrpc: '2.0', error: { code: -32000, message: 'Method not allowed' }, id: null });
  app.get('/mcp', methodNotAllowed);
  app.delete('/mcp', methodNotAllowed);

  return new Promise((resolve, reject) => {
    const listener = app.listen(runtime.config.port, runtime.config.host, () => resolve(listener));
    listener.once('error', reject);
  });
}

