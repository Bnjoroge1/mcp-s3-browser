# MCP S3 Browser for Zed

MCP S3 Browser is a Zed MCP extension for browsing S3 and S3-compatible object stores such as Garage and SeaweedFS.

This first version is intentionally focused on the workflows you called out:

- list configured connections
- list buckets
- list objects with pagination
- search object keys
- inspect object metadata
- preview text objects

## What this can and cannot do today

Zed's current extension API supports MCP servers, but it does not yet let extensions add arbitrary custom panels or replace the built-in project tree. That means this extension integrates through the Agent Panel and MCP tools, not by adding a new left-hand file browser panel.

That still makes it useful for remote object storage workflows:

- if your Zed project is remote over SSH, the MCP server runs against that project configuration
- if Garage or SeaweedFS is reachable on the remote host, the extension can talk to it directly
- if you already mount object storage into the remote filesystem, you can open that mount in Zed's normal project browser and use this extension only for S3-native listing/search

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

## Remote Garage example

For a Garage container running inside a remote VM:

1. Open the VM project in Zed Remote Development.
2. Ensure Garage is reachable from the remote host, for example on `127.0.0.1:3900`.
3. Add the `context_servers.s3-browser.settings` block to that remote project's `.zed/settings.json`.
4. Trust the worktree if Zed prompts you.
5. Open the Agent Panel and use the S3 Browser tools.

## Local development

Install dependencies and build the bundled server:

```bash
npm install
npm run build
```

To run tests:

```bash
npm test
```

To verify everything before publishing:

```bash
npm run check
cargo check --target wasm32-wasip2
```

To install as a dev extension in Zed:

1. Install the Rust target if needed: `rustup target add wasm32-wasip2`
2. In Zed, open `zed: extensions`
3. Click `Install Dev Extension`
4. Choose this directory

## Architecture

- `src/lib.rs`: minimal Zed extension entrypoint that loads project settings and launches the bundled MCP server
- `server/src/index.js`: MCP tool registrations
- `server/src/config.js`: settings parsing and environment-variable interpolation
- `server/src/s3.js`: S3 client and object-store operations

## Publishing

Before submitting this extension to the Zed registry:

1. Make sure the public repository at `https://github.com/Bnjoroge1/mcp-s3-browser` is up to date.
2. Make sure `server/dist/index.mjs` is committed, since the extension launches that bundled file at runtime.
3. Test install it as a dev extension in Zed.
4. Follow Zed's publishing flow to submit the GitHub repository to the extension registry.

A fuller checklist is in `docs/publishing.md`.

## Future work

- object download to a temporary file and open in Zed
- richer prefix and pseudo-folder navigation
- binary previews for common asset types
- optional Docker-aware discovery helpers
- a custom browser panel if and when Zed exposes extension UI APIs
