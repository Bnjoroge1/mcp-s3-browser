import test from 'node:test';
import assert from 'node:assert/strict';

import { loadSettingsFromEnv, selectConnection, summarizeConnections } from '../server/src/config.js';
import { filterObjects } from '../server/src/s3.js';

test('loadSettingsFromEnv resolves environment placeholders', () => {
  process.env.GARAGE_KEY = 'garage-key';
  process.env.GARAGE_SECRET = 'garage-secret';
  process.env.ZED_S3_BROWSER_SETTINGS = JSON.stringify({
    defaultConnection: 'garage',
    connections: {
      garage: {
        endpoint: 'http://127.0.0.1:3900',
        region: 'garage',
        accessKeyId: '${GARAGE_KEY}',
        secretAccessKey: '${GARAGE_SECRET}',
        forcePathStyle: true,
        allowInsecure: true
      }
    }
  });

  const settings = loadSettingsFromEnv();
  assert.equal(settings.defaultConnection, 'garage');
  assert.equal(settings.connections.garage.accessKeyId, 'garage-key');
  assert.equal(settings.connections.garage.secretAccessKey, 'garage-secret');
});

test('selectConnection prefers explicit name and errors for missing connection', () => {
  const settings = {
    defaultConnection: 'garage',
    maxKeys: 200,
    previewBytes: 65536,
    connections: {
      garage: { endpoint: 'http://127.0.0.1:3900', region: 'garage', forcePathStyle: true, allowInsecure: true }
    }
  };

  assert.equal(selectConnection(settings).name, 'garage');
  assert.throws(() => selectConnection(settings, 'seaweed'), /Unknown connection/);
});

test('summarizeConnections produces stable display data', () => {
  const summary = summarizeConnections({
    defaultConnection: 'garage',
    maxKeys: 200,
    previewBytes: 65536,
    connections: {
      garage: {
        endpoint: 'http://127.0.0.1:3900',
        region: 'garage',
        bucket: 'artifacts',
        forcePathStyle: true,
        allowInsecure: true,
        notes: 'remote vm'
      }
    }
  });

  assert.deepEqual(summary, [
    {
      name: 'garage',
      endpoint: 'http://127.0.0.1:3900',
      region: 'garage',
      bucket: 'artifacts',
      forcePathStyle: true,
      dockerService: null,
      dockerComposeFile: null,
      notes: 'remote vm'
    }
  ]);
});

test('filterObjects supports substring and regex search', () => {
  const objects = [
    { key: 'logs/app-2026-04-21.txt' },
    { key: 'images/logo.png' },
    { key: 'logs/audit-2026-04-21.json' }
  ];

  assert.deepEqual(filterObjects(objects, 'logs').map(object => object.key), [
    'logs/app-2026-04-21.txt',
    'logs/audit-2026-04-21.json'
  ]);
  assert.deepEqual(filterObjects(objects, 'audit-\\d{4}-\\d{2}-\\d{2}', 'regex').map(object => object.key), [
    'logs/audit-2026-04-21.json'
  ]);
});
