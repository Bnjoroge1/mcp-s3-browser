# Zed Submission Draft

Use this as the basis for the Zed extension registry submission for `mcp-s3-browser`.

## Extension Name

MCP S3 Browser

## Repository

https://github.com/Bnjoroge1/mcp-s3-browser

## Short Description

Browse S3 and S3-compatible object stores from Zed through MCP tools.

## Longer Description

MCP S3 Browser adds S3-aware browsing and inspection workflows to Zed for both AWS S3 and S3-compatible object stores such as Garage and SeaweedFS. It is designed for local and remote Zed projects, with project-scoped configuration through `.zed/settings.json`.

The extension currently supports:

- listing configured connections
- listing buckets
- listing objects with pagination
- searching object keys
- inspecting object metadata
- previewing text objects

It is especially useful when object storage is part of a remote dev environment, such as Garage running in Docker on a VM opened through Zed Remote Development.

## Why it exists

Zed does not currently ship an S3 browser, and many teams use object storage as part of their development workflow. This extension fills that gap with a focused MCP-based workflow that works with both AWS S3 and common self-hosted S3-compatible deployments.

## Configuration Summary

Users configure the extension with `context_servers.s3-browser.settings` in either global settings or a project's `.zed/settings.json`.

Supported options include:

- `defaultConnection`
- `maxKeys`
- `previewBytes`
- named `connections`
- per-connection endpoint, region, bucket, credentials, path-style mode, and insecure-local mode

## Validation Completed

- `npm run check`
- `cargo check --target wasm32-wasip2`
- local install path via `zed: extensions` -> `Install Dev Extension`

## Notes for review

- The extension includes a checked-in bundled runtime file at `server/dist/index.mjs` because the Zed extension launches that file directly.
- The public extension name is `MCP S3 Browser`, while the project settings key remains `s3-browser` for readability.
