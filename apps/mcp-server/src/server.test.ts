import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import { describe, expect, it } from 'vitest';
import { ServerConfigSchema } from './config.js';
import { createRuntime } from './runtime.js';
import { createMcpServer } from './server.js';

describe('MCP protocol surface', () => {
  it('lists tools, resources, and all engineering prompts through the official SDK', async () => {
    const runtime = createRuntime(ServerConfigSchema.parse({ mode: 'assisted' }));
    const server = await createMcpServer(runtime);
    const client = new Client({ name: 'phase-1-test', version: '1.0.0' });
    const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
    await Promise.all([server.connect(serverTransport), client.connect(clientTransport)]);
    try {
      const tools = await client.listTools();
      const resources = await client.listResources();
      const prompts = await client.listPrompts();
      expect(tools.tools.map((tool) => tool.name)).toContain('aec.geometry.create_line_plan');
      expect(resources.resources.map((resource) => resource.uri)).toContain('aec://capabilities');
      expect(prompts.prompts).toHaveLength(14);
      const result = await client.callTool({ name: 'aec.system.list_applications', arguments: {} });
      expect(result.isError).not.toBe(true);
      expect(result.structuredContent).toMatchObject({ applications: [{ adapter: 'fake', status: 'ready' }] });
      await client.callTool({ name: 'aec.system.list_capabilities', arguments: {} });
      await client.callTool({ name: 'aec.document.list', arguments: { limit: 10 } });
      await client.callTool({ name: 'aec.document.get_active', arguments: {} });
      await client.callTool({ name: 'aec.document.get_metadata', arguments: { documentId: 'fake-doc-1' } });
      const planResult = await client.callTool({ name: 'aec.geometry.create_line_plan', arguments: {
        start: { x: 0, y: 0, z: 0 }, end: { x: 5, y: 0, z: 0 }, units: 'm', layer: 'ROAD',
        dryRun: true, planOnly: true, requireApproval: true, transactionName: 'Protocol line', expectedDocumentId: 'fake-doc-1',
        expectedRevision: 0, idempotencyKey: 'protocol-test-line-0001', rollbackOnFailure: true
      } });
      const planId = (planResult.structuredContent as { planId: string }).planId;
      const approvalResult = await client.callTool({ name: 'aec.transaction.approve_change_plan', arguments: { planId, approvedBy: 'test-engineer' } });
      const approvalToken = (approvalResult.structuredContent as { approvalToken: string }).approvalToken;
      const execution = await client.callTool({ name: 'aec.transaction.execute_change_plan', arguments: { planId, approvalToken } });
      expect(execution.structuredContent).toMatchObject({ status: 'completed', revisionAfter: 1 });
      await client.callTool({ name: 'aec.validation.run', arguments: { documentId: 'fake-doc-1' } });

      for (const uri of ['aec://applications', 'aec://documents', 'aec://capabilities', 'aec://documents/fake-doc-1', 'aec://documents/fake-doc-1/validation/latest', 'aec://audit/history', 'aec://standards']) {
        const resource = await client.readResource({ uri });
        expect(resource.contents).toHaveLength(1);
      }
      const prompt = await client.getPrompt({ name: 'inspect-current-drawing', arguments: { documentId: 'fake-doc-1' } });
      expect(prompt.messages[0]?.content).toMatchObject({ type: 'text' });
    } finally {
      await client.close();
      await server.close();
    }
  });
});
