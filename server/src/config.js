import { z } from 'zod';

const connectionSchema = z.object({
  endpoint: z.string().min(1).optional(),
  region: z.string().min(1).default('us-east-1'),
  bucket: z.string().min(1).optional(),
  accessKeyId: z.string().min(1).optional(),
  secretAccessKey: z.string().min(1).optional(),
  sessionToken: z.string().min(1).optional(),
  forcePathStyle: z.boolean().default(false),
  allowInsecure: z.boolean().default(false),
  dockerService: z.string().min(1).optional(),
  dockerComposeFile: z.string().min(1).optional(),
  notes: z.string().optional()
});

const settingsSchema = z.object({
  defaultConnection: z.string().min(1).optional(),
  maxKeys: z.number().int().positive().max(1000).default(200),
  previewBytes: z.number().int().positive().max(1024 * 1024).default(65536),
  connections: z.record(z.string(), connectionSchema).default({})
});

function resolveEnvPlaceholders(value) {
  if (typeof value === 'string') {
    return value.replace(/\$\{([A-Z0-9_]+)\}/gi, (_, name) => process.env[name] ?? '');
  }
  if (Array.isArray(value)) {
    return value.map(resolveEnvPlaceholders);
  }
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value).map(([key, nested]) => [key, resolveEnvPlaceholders(nested)])
    );
  }
  return value;
}

export function loadSettingsFromEnv() {
  const raw = process.env.ZED_S3_BROWSER_SETTINGS ?? '{}';
  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch (error) {
    throw new Error(`Invalid ZED_S3_BROWSER_SETTINGS JSON: ${error.message}`);
  }

  const resolved = resolveEnvPlaceholders(parsed);
  return settingsSchema.parse(resolved);
}

export function selectConnection(settings, requestedName) {
  const name = requestedName ?? settings.defaultConnection;
  if (!name) {
    throw new Error('No connection selected. Set defaultConnection in Zed settings or pass connection to the tool call.');
  }

  const connection = settings.connections[name];
  if (!connection) {
    const known = Object.keys(settings.connections);
    throw new Error(
      known.length === 0
        ? 'No S3 connections configured. Add context_servers.s3-browser.settings.connections in .zed/settings.json.'
        : `Unknown connection \"${name}\". Known connections: ${known.join(', ')}`
    );
  }

  return { name, connection };
}

export function summarizeConnections(settings) {
  return Object.entries(settings.connections).map(([name, connection]) => ({
    name,
    endpoint: connection.endpoint ?? null,
    region: connection.region,
    bucket: connection.bucket ?? null,
    forcePathStyle: connection.forcePathStyle,
    dockerService: connection.dockerService ?? null,
    dockerComposeFile: connection.dockerComposeFile ?? null,
    notes: connection.notes ?? null
  }));
}
