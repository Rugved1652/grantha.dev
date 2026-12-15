# Security

## Reporting a problem

Please report security issues privately to the maintainers. On a repository with private vulnerability reporting enabled, use **Security → Report a vulnerability**. If the repository has no private reporting option, open an issue asking for a private contact. Keep reproduction details out of public issues.

Include the version or commit, deployment mode, expected behavior, and a minimal example using fictional data. Remove real hosts, keys, cookies, request bodies and personal information from logs, screenshots, traces and examples.

## Deployment checklist

- Treat MDX as application code. Review changes before building, especially imports and custom components.
- Review every version, translation, overlay and local reference. Pinned links remain available for deprecated versions. The site publishes the bundled document, including descriptions, schemas, examples and server URLs. Avoid placing credentials or internal-only data in those files.
- Serve documentation and APIs over HTTPS. Choose a dedicated sandbox server for live testing. `GRANTHA_PLAYGROUND_MODE=preview` disables submissions in the interface. Your API must enforce its own authentication, authorization, rate limits and data validation.
- The browser sends requests to the selected server. A query key becomes part of the URL. Prefer header-based authentication where the API permits it. Browser tools, site scripts, and the receiving API can see the request. Use short-lived test credentials.
- Shared keys live in the page's React state and are scoped to the resolved server and declared scheme. Reloading clears them. Resetting an individual request removes its local overrides. API responses may echo sensitive data. Review copied requests, downloaded responses and browser traces before sharing.
- The included demo accepts public test credentials only. Keep real customer data out of the sandbox. The example webhook receiver returns a receipt without forwarding the payload. Custom MCP definitions display public metadata. For channels under `x-websockets`, publish only trusted URLs. Use `wss://` in production and enforce authorization, origin checks and message limits on the WebSocket server.
- Keep dependencies and the lockfile up to date. Run `npm audit` and the verification steps in [CONTRIBUTING.md](CONTRIBUTING.md) before a release.
