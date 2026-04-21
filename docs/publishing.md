# Publishing MCP S3 Browser

This extension follows Zed's Rust extension model:

- the extension metadata lives in `extension.toml`
- the Rust entrypoint lives in `src/lib.rs`
- the bundled MCP server lives at `server/dist/index.mjs`

## Current Zed docs this is based on

- Developing extensions: https://zed.dev/docs/extensions
- MCP extensions: https://zed.dev/docs/extensions/mcp-extensions
- Installing/dev testing: https://zed.dev/docs/extensions/installing-extensions

## Publish-ready checklist

1. Confirm the public GitHub repository exists at `https://github.com/Bnjoroge1/mcp-s3-browser`.
2. Keep `extension.toml` aligned with the published identity:
   - `id = "mcp-s3-browser"`
   - `name = "MCP S3 Browser"`
   - `repository = "https://github.com/Bnjoroge1/mcp-s3-browser"`
   - `authors = ["Bill"]`
3. Keep the `LICENSE` file present.
4. Commit the built MCP bundle:
   - run `npm install`
   - run `npm run build`
   - ensure `server/dist/index.mjs` is present and committed
5. Verify the extension locally:
   - `npm run check`
   - `cargo check --target wasm32-wasip2`
   - install it in Zed with `zed: extensions` -> `Install Dev Extension`
6. Smoke test in Zed:
   - confirm the extension appears as `MCP S3 Browser`
   - confirm the `S3 Browser` context server becomes available
   - confirm `.zed/settings.json` using `context_servers.s3-browser.settings` works
   - test against at least one AWS S3 target and one S3-compatible target like Garage or SeaweedFS
7. Submit it to the Zed extension registry using the publishing flow linked from the Zed extension docs.

## Naming choices used here

- Extension id: `mcp-s3-browser`
- Extension display name: `MCP S3 Browser`
- Context server id inside Zed settings: `s3-browser`
- Context server display name inside Zed: `S3 Browser`

This split keeps the public extension name aligned with your requested MCP prefix while keeping the settings key short and readable.

## Important note about packaging

This project depends on the prebuilt `server/dist/index.mjs` bundle at runtime. Zed launches that file directly from the extension directory. That means the published repository should include the generated bundle unless you later switch to a release-download pattern inside the Rust extension.

## Nice-to-have before submission

- add a 16x16 SVG icon if you want a stronger extension listing presence
- add screenshots or a short demo in the repository README
- add CI that runs `npm run check` and `cargo check --target wasm32-wasip2`
