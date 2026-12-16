# create-grantha

Create an editable Next.js documentation site with [Grantha.dev](https://grantha.dev), MDX guides, an OpenAPI reference and a live request playground powered by Vayu UI. Use Node.js 22.19 or newer and npm. The recommended Node.js version is 24.

```sh
npx create-grantha@latest my-docs --example
cd my-docs
npm run dev
```

Run without a directory to get a prompt. Use a new folder or an empty one. The CLI installs locked dependencies with `npm ci`. Use `--no-install` to install them yourself.

```sh
npx create-grantha@latest my-docs --spec ./openapi.yaml
```

The optional import accepts OpenAPI 3.0–3.2 and Swagger 2.0 in JSON or YAML. It bundles references to JSON or YAML files under the spec directory. Remote references are disabled. The generated site publishes your complete bundled document. Check all examples and operations before deploying.

Explore every published field at `/specification`. Use `externalDocs` to link related documentation. Optional `x-sdks` and `x-codeSamples` render client setup and copyable examples at `/sdks`. Add `operationId` on a client to show its HTTP playground. Use `x-websockets` for channel pages with editable messages and an event log. An experimental `x-mcp` definition generates tools, resources and prompts with editable JSON-RPC previews. Live calls to imported MCP servers require an explicit `site.mcpPlaygroundServers` entry in `grantha.config.ts`. The generated README covers these extensions and browser limits. All dropdowns use Vayu Select.

`--example` is the default. Open `/reference` to try a local, database-free API. The English and Hindi examples include authorization, a webhook receiver, WebSockets, MCP tools and SDK setup. Use `npm run dev` or `npm run build` and `npm start` to run the example server.

Write guides in `content/docs/`. Customize `content/home/index.mdx` and `content/reference/index.mdx`. Change the docs header and mobile menu in `navigation.docs` inside `grantha.config.ts`. Supply your own `content/openapi.yaml` or `content/openapi.json` and restart Next.js.

Open `/guides/events` and switch between v1 and v2 to compare the MDX examples. With a single spec, create `content/docs/v1/` and `content/docs/v2/` and restart Next.js to version just the guides. To publish your own releases, put one file per version in `content/openapi/` or run `npm run import:spec -- ./openapi.yaml --version v2` inside a new project. Configure languages and release labels in `grantha.config.ts`. See the generated README for translated MDX, custom sidebar icons, OpenAPI text overlays and static hosting.

Use `<Note>`, `<Tabs>`, `<Badge>` and `<Details>` directly in MDX. The project includes editable [Vayu UI](https://github.com/Rugved1652/vayu-ui) components under `ui/` with their MIT notice in `ui/VAYU-LICENSE`.

[Documentation](https://grantha.dev/guides/introduction) · [Usage guide](https://grantha.dev/guides/quickstart) · [MDX examples](https://grantha.dev/guides/writing-mdx) · [API playground](https://grantha.dev/reference) · [GitHub](https://github.com/Rugved1652/grantha.dev) · [Report an issue](https://github.com/Rugved1652/grantha.dev/issues/new/choose)

MIT © 2026 emerald tech labs.
