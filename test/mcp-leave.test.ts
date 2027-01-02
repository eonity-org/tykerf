// The MCP server ends by itself when its client closes the connection, also after a screenshot, which keeps a Chromium open.
import { mkdtempSync, rmSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { expect, test } from 'vitest';

test('the server ends when its client leaves, after a screenshot too', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'tykerf-leave-'));
  const server = spawn(process.execPath, ['--import', 'tsx', resolve('src/mcp/server.ts'), '--lazy', '--dir', dir], { stdio: ['pipe', 'pipe', 'ignore'] });
  const ended = once(server, 'exit');
  try {
    const replies = new Map<number, (reply: any) => void>();
    let buffer = '';
    server.stdout.on('data', (data) => {
      const lines = (buffer += data).split('\n');
      buffer = lines.pop()!;
      for (const line of lines) {
        const reply = JSON.parse(line);
        replies.get(reply.id)?.(reply);
      }
    });
    let id = 0;
    const ask = (method: string, params: object) =>
      new Promise<any>((done) => {
        replies.set(++id, done);
        server.stdin.write(`${JSON.stringify({ jsonrpc: '2.0', id, method, params })}\n`);
      });
    await ask('initialize', { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'test', version: '1' } });
    server.stdin.write('{"jsonrpc":"2.0","method":"notifications/initialized"}\n');
    await ask('tools/call', { name: 'open_folder', arguments: {} });
    await ask('tools/call', { name: 'use_layout', arguments: { name: 'blank' } });
    const shot = await ask('tools/call', { name: 'screenshot', arguments: {} });
    expect(shot.result.content[0].type).toBe('image');

    server.stdin.end();
    const code = await Promise.race([ended.then(([c]) => c), new Promise((r) => setTimeout(r, 8000, 'still running'))]);
    expect(code).toBe(0);
  } finally {
    server.kill('SIGKILL');
    rmSync(dir, { recursive: true, force: true });
  }
}, 40_000);
