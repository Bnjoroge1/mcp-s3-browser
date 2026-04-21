# MCP S3 Browser for Zed

[![CI](https://github.com/Bnjoroge1/mcp-s3-browser/actions/workflows/ci.yml/badge.svg)](https://github.com/Bnjoroge1/mcp-s3-browser/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://github.com/Bnjoroge1/mcp-s3-browser/blob/main/LICENSE)

MCP S3 Browser is a Zed MCP extension for browsing S3 and S3-compatible object stores such as Garage and SeaweedFS.

## Features

- list configured connections
- list buckets
- list objects with pagination
- search object keys
- inspect object metadata
- preview text objects

## How It Works

Zed's current extension API supports MCP servers, but it does not yet let extensions add arbitrary custom panels or replace the built-in project tree. This extension integrates through the Agent Panel and MCP tools.

That still makes it useful for remote object storage workflows:

- if your Zed project is remote over SSH, the MCP server runs against that project configuration
- if Garage or SeaweedFS is reachable on the remote host, the extension can talk to it directly
- if you already mount object storage into the remote filesystem, you can open that mount in Zed's normal project browser and use this extension only for S3-native listing and search

## Configuration

Add configuration to your project's `.zed/settings.json` or your global Zed settings:

```json
{
  "context_servers": {
    "s3-browser": {
      "settings": {
        "defaultConnection": "garage-local",
        "maxKeys": 200,
        "previewBytes": 65536,
        "connections": {
          "garage-local": {
            "endpoint": "http://127.0.0.1:3900",
            "region": "garage",
            "bucket": "artifacts",
            "accessKeyId": "${GARAGE_ACCESS_KEY_ID}",
            "secretAccessKey": "${GARAGE_SECRET_ACCESS_KEY}",
            "forcePathStyle": true,
            "allowInsecure": true,
            "notes": "Garage running in docker-compose on the remote VM"
          },
          "seaweedfs": {
            "endpoint": "http://127.0.0.1:8333",
            "region": "us-east-1",
            "accessKeyId": "${SEAWEED_ACCESS_KEY_ID}",
            "secretAccessKey": "${SEAWEED_SECRET_ACCESS_KEY}",
            "forcePathStyle": true,
            "allowInsecure": true
          }
        }
      }
    }
  }
}
```

Notes:

- `${ENV_VAR}` placeholders are resolved at runtime from the host environment where Zed runs the MCP server.
- `allowInsecure: true` is required for `http://` endpoints.
- `forcePathStyle: true` is usually the right choice for Garage, SeaweedFS, MinIO, and local S3-compatible deployments.
- If a connection defines `bucket`, bucket arguments become optional for the tools.

## Tools

The extension exposes these MCP tools:

- `list_connections`
- `list_buckets`
- `list_objects`
- `search_objects`
- `head_object`
- `read_object_text`

## Remote Garage Example

For a Garage container running inside a remote VM:

1. Open the VM project in Zed Remote Development.
2. Ensure Garage is reachable from the remote host, for example on `127.0.0.1:3900`.
3. Add the `context_servers.s3-browser.settings` block to that remote project's `.zed/settings.json`.
4. Trust the worktree if Zed prompts you.
5. Open the Agent Panel and use the S3 Browser tools.

## Development

Install dependencies and build the bundled server:

```bash
npm install
npm run build
```

Run tests:

```bash
npm test
```

Run the full verification suite:

```bash
npm run check
cargo check --target wasm32-wasip2
```

Install as a dev extension in Zed:

1. Install the Rust target if needed: `rustup target add wasm32-wasip2`
2. In Zed, open `zed: extensions`
3. Click `Install Dev Extension`
4. Choose this directory

## Architecture

- `src/lib.rs`: Zed extension entrypoint that loads project settings and launches the bundled MCP server
- `server/src/index.js`: MCP tool registrations
- `server/src/config.js`: settings parsing and environment-variable interpolation
- `server/src/s3.js`: S3 client and object-store operations

## Roadmap

- object download to a temporary file and open in Zed
- richer prefix and pseudo-folder navigation
- binary previews for common asset types
- optional Docker-aware discovery helpers
- a custom browser panel if and when Zed exposes extension UI APIs

## Submission Notes

- Zed submission draft: `docs/zed-submission.md`
- Maintainer publishing checklist: `docs/publishing.md`
