import { resolve } from 'node:path';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import { describe, expect, it } from 'vitest';
import { createOpenAssets3DMcpServer } from '../src/mcp/server.js';

const rootDir = resolve(__dirname, '..');

describe('OpenAssets-3D MCP Server', () => {
  it('exposes search_assets, get_asset, fetch_asset, and list_taxonomy over MCP protocol', async () => {
    const server = createOpenAssets3DMcpServer(rootDir);
    const client = new Client({ name: 'test-agent', version: '1.0.0' }, { capabilities: {} });
    const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();

    await Promise.all([server.connect(serverTransport), client.connect(clientTransport)]);

    try {
      const toolsRes = await client.listTools();
      const toolNames = toolsRes.tools.map((t) => t.name);
      expect(toolNames).toEqual(
        expect.arrayContaining(['search_assets', 'get_asset', 'fetch_asset', 'list_taxonomy']),
      );

      const searchRes = await client.callTool({
        name: 'search_assets',
        arguments: { query: 'chip', tier: 'S' },
      });
      const searchPayload = JSON.parse((searchRes.content as Array<{ text: string }>)[0].text);
      expect(searchPayload.results[0].slug).toBe('ai-accelerator-chip');
      expect(searchPayload.results[0].tier).toBe('S');

      const getRes = await client.callTool({
        name: 'get_asset',
        arguments: { slug: 'flagship-phone' },
      });
      const getPayload = JSON.parse((getRes.content as Array<{ text: string }>)[0].text);
      expect(getPayload.entry.slug).toBe('flagship-phone');
      expect(getPayload.snippets.remotion).toContain('useCurrentFrame');
      expect(getPayload.snippets.hyperframes).toContain('asset.update');

      const fetchRes = await client.callTool({
        name: 'fetch_asset',
        arguments: { slug: 'glass-prism-monolith', includeCoreHelpers: true },
      });
      const fetchPayload = JSON.parse((fetchRes.content as Array<{ text: string }>)[0].text);
      expect(fetchPayload.fileCount).toBeGreaterThanOrEqual(6);
      expect(fetchPayload.files.some((f: { target: string }) => f.target === 'glass-prism-monolith.ts')).toBe(true);

      const taxRes = await client.callTool({
        name: 'list_taxonomy',
        arguments: {},
      });
      const taxPayload = JSON.parse((taxRes.content as Array<{ text: string }>)[0].text);
      expect(taxPayload.counts.total).toBeGreaterThanOrEqual(10);
    } finally {
      await client.close();
      await server.close();
    }
  });
});
