import { describe, expect, it, vi } from 'vitest';
import { MCP_TOOLS, callMcpTool, type McpHttp } from './mcp.js';

function fakeHttp(): McpHttp & {
  messages: unknown[];
  requestSchema: ReturnType<typeof vi.fn>;
} {
  const messages: unknown[] = [];
  return {
    messages,
    broadcast: (msg) => {
      messages.push(msg);
    },
    requestSchema: vi.fn(async () => ({ name: 'live', tables: [] })),
  };
}

describe('MCP tools', () => {
  it('lists load, preview, highlight, and get_schema', () => {
    expect(MCP_TOOLS.map((tool) => tool.name)).toEqual([
      'load_schema',
      'preview_schema_proposal',
      'highlight_query',
      'get_schema',
    ]);
  });

  it('broadcasts a schema load without reading the viewer', async () => {
    const http = fakeHttp();
    const result = await callMcpTool(http, 'load_schema', {
      schema_text: 'CREATE TABLE users (id integer PRIMARY KEY);',
    });
    expect(result.isError).toBeUndefined();
    expect(http.messages).toEqual([
      {
        type: 'load_schema',
        payload: 'CREATE TABLE users (id integer PRIMARY KEY);',
      },
    ]);
    expect(http.requestSchema).not.toHaveBeenCalled();
  });

  it('broadcasts a proposal preview and does not replace the schema itself', async () => {
    const http = fakeHttp();
    const result = await callMcpTool(http, 'preview_schema_proposal', {
      schema_text: '{"tables":[]}',
    });
    expect(result.content[0]?.text).toContain('Accept or Dismiss');
    expect(http.messages).toEqual([
      { type: 'preview_proposal', payload: '{"tables":[]}' },
    ]);
  });

  it('broadcasts the SQL to highlight', async () => {
    const http = fakeHttp();
    await callMcpTool(http, 'highlight_query', { sql: 'SELECT 1' });
    expect(http.messages).toEqual([
      { type: 'highlight_query', payload: { sql: 'SELECT 1' } },
    ]);
  });

  it('returns the schema JSON from the connected viewer', async () => {
    const http = fakeHttp();
    const result = await callMcpTool(http, 'get_schema', {});
    expect(result.isError).toBeUndefined();
    expect(JSON.parse(result.content[0]!.text)).toEqual({ name: 'live', tables: [] });
  });

  it('returns an error when no viewer answers get_schema', async () => {
    const http = fakeHttp();
    http.requestSchema.mockRejectedValue(new Error('No browser tab connected. Open the visualizer first.'));
    const result = await callMcpTool(http, 'get_schema', {});
    expect(result.isError).toBe(true);
    expect(result.content[0]?.text).toContain('No browser tab connected');
  });

  it('rejects an unknown tool', async () => {
    const result = await callMcpTool(fakeHttp(), 'drop_database', {});
    expect(result.isError).toBe(true);
    expect(result.content[0]?.text).toBe('Unknown tool: drop_database');
  });
});
