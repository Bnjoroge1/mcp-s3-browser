import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';

import { loadSettingsFromEnv, selectConnection, summarizeConnections } from './config.js';
import { createClient, headObject, listBuckets, listObjects, readObjectText, searchObjects } from './s3.js';

const settings = loadSettingsFromEnv();
const server = new McpServer(
  {
    name: 'zed-s3-browser',
    version: '0.1.0'
  },
  {
    capabilities: {
      logging: {}
    }
  }
);

function renderJson(value) {
  return JSON.stringify(value, null, 2);
}

async function withClient(connectionName, fn) {
  const { name, connection } = selectConnection(settings, connectionName);
  const client = createClient(connection);
  return await fn({ client, connectionName: name, connection });
}

server.registerTool(
  'list_connections',
  {
    title: 'List S3 Connections',
    description: 'Show the S3-compatible endpoints configured for this Zed project.',
    inputSchema: {}
  },
  async () => {
    const connections = summarizeConnections(settings);
    return {
      content: [
        {
          type: 'text',
          text: connections.length === 0
            ? 'No connections configured. Add context_servers.s3-browser.settings.connections in .zed/settings.json.'
            : renderJson({ defaultConnection: settings.defaultConnection ?? null, connections })
        }
      ],
      structuredContent: { defaultConnection: settings.defaultConnection ?? null, connections }
    };
  }
);

server.registerTool(
  'list_buckets',
  {
    title: 'List Buckets',
    description: 'List buckets available on the selected S3-compatible connection.',
    inputSchema: {
      connection: z.string().optional()
    }
  },
  async ({ connection }) => {
    return await withClient(connection, async ({ client, connectionName }) => {
      const buckets = await listBuckets(client);
      const payload = { connection: connectionName, buckets };
      return {
        content: [{ type: 'text', text: renderJson(payload) }],
        structuredContent: payload
      };
    });
  }
);

server.registerTool(
  'list_objects',
  {
    title: 'List Objects',
    description: 'List objects in a bucket, optionally restricted by prefix.',
    inputSchema: {
      connection: z.string().optional(),
      bucket: z.string().optional(),
      prefix: z.string().optional(),
      continuationToken: z.string().optional(),
      maxKeys: z.number().int().positive().max(1000).optional()
    }
  },
  async ({ connection, bucket, prefix, continuationToken, maxKeys }) => {
    return await withClient(connection, async ({ client, connectionName, connection }) => {
      const resolvedBucket = bucket ?? connection.bucket;
      if (!resolvedBucket) {
        throw new Error('No bucket provided. Set a default bucket in connection settings or pass bucket explicitly.');
      }

      const page = await listObjects(client, {
        bucket: resolvedBucket,
        prefix,
        continuationToken,
        maxKeys: maxKeys ?? settings.maxKeys
      });
      const payload = { connection: connectionName, ...page };
      return {
        content: [{ type: 'text', text: renderJson(payload) }],
        structuredContent: payload
      };
    });
  }
);

server.registerTool(
  'search_objects',
  {
    title: 'Search Objects',
    description: 'Search object keys within a bucket using substring or regex matching.',
    inputSchema: {
      connection: z.string().optional(),
      bucket: z.string().optional(),
      prefix: z.string().optional(),
      query: z.string().min(1),
      mode: z.enum(['substring', 'regex']).default('substring'),
      maxResults: z.number().int().positive().max(1000).default(100),
      pageSize: z.number().int().positive().max(1000).optional()
    }
  },
  async ({ connection, bucket, prefix, query, mode, maxResults, pageSize }) => {
    return await withClient(connection, async ({ client, connectionName, connection }) => {
      const resolvedBucket = bucket ?? connection.bucket;
      if (!resolvedBucket) {
        throw new Error('No bucket provided. Set a default bucket in connection settings or pass bucket explicitly.');
      }

      const result = await searchObjects(client, {
        bucket: resolvedBucket,
        prefix,
        query,
        mode,
        maxResults,
        pageSize: pageSize ?? settings.maxKeys
      });
      const payload = { connection: connectionName, ...result };
      return {
        content: [{ type: 'text', text: renderJson(payload) }],
        structuredContent: payload
      };
    });
  }
);

server.registerTool(
  'head_object',
  {
    title: 'Head Object',
    description: 'Fetch metadata for a single object.',
    inputSchema: {
      connection: z.string().optional(),
      bucket: z.string().optional(),
      key: z.string().min(1)
    }
  },
  async ({ connection, bucket, key }) => {
    return await withClient(connection, async ({ client, connectionName, connection }) => {
      const resolvedBucket = bucket ?? connection.bucket;
      if (!resolvedBucket) {
        throw new Error('No bucket provided. Set a default bucket in connection settings or pass bucket explicitly.');
      }

      const metadata = await headObject(client, { bucket: resolvedBucket, key });
      const payload = { connection: connectionName, ...metadata };
      return {
        content: [{ type: 'text', text: renderJson(payload) }],
        structuredContent: payload
      };
    });
  }
);

server.registerTool(
  'read_object_text',
  {
    title: 'Read Object Text',
    description: 'Read the first part of a text object for quick inspection.',
    inputSchema: {
      connection: z.string().optional(),
      bucket: z.string().optional(),
      key: z.string().min(1),
      maxBytes: z.number().int().positive().max(1024 * 1024).optional()
    }
  },
  async ({ connection, bucket, key, maxBytes }) => {
    return await withClient(connection, async ({ client, connectionName, connection }) => {
      const resolvedBucket = bucket ?? connection.bucket;
      if (!resolvedBucket) {
        throw new Error('No bucket provided. Set a default bucket in connection settings or pass bucket explicitly.');
      }

      const preview = await readObjectText(client, {
        bucket: resolvedBucket,
        key,
        maxBytes: maxBytes ?? settings.previewBytes
      });
      const payload = { connection: connectionName, ...preview };
      return {
        content: [{ type: 'text', text: renderJson(payload) }],
        structuredContent: payload
      };
    });
  }
);

const transport = new StdioServerTransport();
await server.connect(transport);
