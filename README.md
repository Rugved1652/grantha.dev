# Grantha.dev

Create API docs with a live playground. Grantha.dev is an independent, open-source documentation framework for Next.js, powered by [Vayu UI](ui/VAYU.md). Write guides in MDX and generate a reference from OpenAPI. Readers can edit a payload, send requests, compare timings and copy cURL without leaving the page.

[Website](https://grantha.dev) · [Introduction](https://grantha.dev/guides/introduction) · [Usage guide](https://grantha.dev/guides/quickstart) · [API playground](https://grantha.dev/reference) · [Starter guide](starter/README.md) · [GitHub issues](https://github.com/Rugved1652/grantha.dev/issues) · [Feedback](https://grantha.dev/feedback) · [MIT License](LICENSE)

![The Grantha.dev homepage with animated lettering and a live API example](examples/website.png)

## Create your own site

Use Node.js 22.19 or newer and npm. Node.js 24 is the development version. After the first npm release, run these commands from the parent directory for your new project.

```sh
npx create-grantha@latest my-docs --example
cd my-docs
npm run dev
```

Open [localhost:3000](http://localhost:3000). Choose a sample in the [playground](http://localhost:3000/reference), then send the request and inspect its JSON, time and size. Omitting `--example` creates the same starter. The CLI creates the starter locally and installs its locked dependencies.

**Working from a checkout before release?** Use the [local CLI instructions](#try-the-local-cli) until you have verified the official npm package.

### Bring your API

```sh
npx create-grantha@latest my-docs --spec ./openapi.yaml
```

The CLI accepts local OpenAPI 3.0, 3.1, 3.2 and Swagger 2.0 documents in JSON or YAML. It validates the spec and bundles local references under the input directory into `content/openapi.json`. Without a spec it sets up the runnable demo. Use a new or empty directory. The CLI installs the locked dependencies unless you pass `--no-install`.

| Change                           | Where to edit in your generated site                                           |
| -------------------------------- | ------------------------------------------------------------------------------ |
| Homepage                         | `content/home/index.mdx`                                                       |
| Playground introduction          | `content/reference/index.mdx`                                                  |
| Docs header and mobile menu      | `navigation.docs` in `grantha.config.ts`                                       |
| Guides                           | `content/docs/*.mdx`                                                           |
| Notes on a generated endpoint    | `content/docs/operations/<slug>.mdx`                                           |
| API reference                    | One of `content/openapi.yaml`, `content/openapi.yml` or `content/openapi.json` |
| Name, public URL and guide order | `grantha.config.ts`                                                            |
| Colors and logo                  | `app/globals.css` and `app/icon.svg`                                           |
| Vayu UI components and theme     | `ui/components/`, `ui/hooks/` and `app/vayu.css`                               |

To add a guide, save the following as `content/docs/first-call.mdx`. Replace `listUsers` with an operation ID in your spec.

```mdx
---
title: Your first call
description: Try a request and inspect its response.
---

## Find a user

<Note title="First request">Set a page size, send the request and open the Timing tab.</Note>

<Playground id="listUsers" />
```

Run `npm run check:spec` to see the generated URLs. Switching to a custom spec disables the example API. The docs publish the selected spec at `/openapi.json` and send requests from the reader’s browser. Review [public data and authentication](SECURITY.md) before deploying. See the [starter manual](starter/README.md) for server configuration, supported payloads, MDX components and static export.

### Try the complete example

The [stable](examples/grantha.yaml) and [preview](examples/grantha-v2.yaml) specs each include English and Hindi guides. The mock API runs inside the project. It needs no database, service keys or AI account. Writes return sample data without saving changes.

| Try                                                              | What to do                                                                                                      |
| ---------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| [Authentication](http://localhost:3000/reference/list-webhooks)  | Use `grantha_demo` as a bearer token or `X-API-Key`.                                                            |
| [Webhook delivery](http://localhost:3000/reference/test-webhook) | Edit a `user.created` payload and send it to the local receiver. Inspect the `202` receipt.                     |
| [WebSockets](http://localhost:3000/websockets)                   | Connect, subscribe, publish an event and ping. Only that connection receives your frames.                       |
| [MCP](http://localhost:3000/mcp)                                 | Run `tools/call`, read the directory or get a prompt. A Streamable HTTP client can use the displayed URL.       |
| [SDK examples](http://localhost:3000/sdks)                       | Generate types from the downloaded spec and call the sandbox with TypeScript, or try the browser Fetch example. |
| [Versioned MDX](http://localhost:3000/guides/events)             | Compare the event guide in v1 with [v2 in Hindi](http://localhost:3000/hi/v2/guides/events).                    |

### Explore the spec, SDKs and MCP

The **Example API** sidebar groups the HTTP, WebSocket, MCP and SDK references under one version. Select a heading to open its overview or expand a topic to find an operation, channel, tool, prompt, resource or client. The live pages all use the same [v1](examples/grantha.yaml) or [v2](examples/grantha-v2.yaml) document.

The public site's **OpenAPI explorer** shows how a spec changes the UI. Use the document picker to switch from the workspace demo to [Orders](http://localhost:3000/specification/orders) or [Weather alerts](http://localhost:3000/specification/weather). Orders shows HTTP, API key authentication and a code sample. Weather alerts shows MCP, WebSockets and an incoming webhook. These two previews stay outside the playground and generated starters. The website lists their YAML files in `site.explorerExamples`.

Use [the OpenAPI explorer](http://localhost:3000/specification) to compare a definition with the UI it generates. For example, open [the MCP tool preview](http://localhost:3000/specification#preview/x-mcp/tools/0) and select **Input schema** to highlight the matching JSON. Select an underlined key to find the corresponding part of the preview. **Copy link** keeps the field, response status or WebSocket message you selected. Incoming webhooks and callbacks have read-only payload and response views. Grantha also reads OpenAPI 3.2 methods, media types and examples. The playground still follows browser and deployment limits.

Use standard `externalDocs` for links. To display setup and language examples, add Grantha's `x-sdks` list or operation-level `x-codeSamples`. The experimental `x-mcp` extension describes tools, resources and prompts. See the [starter instructions](starter/README.md#sdks-mcp-and-the-openapi-explorer), [sample spec](examples/grantha.yaml) and [author guide](content/docs/integrations.mdx). Grantha uses `x-websockets` for WebSocket channels. These fields are optional extensions. The sidebar, search results and explorer link to individual channels, MCP entries, clients and examples. Run `npm run check:spec` to print each generated route. Replacing a spec removes entries it no longer declares. The example server is local to the demo.

| Open the demo                                                            | Spec field      | What to try                                                                                            |
| ------------------------------------------------------------------------ | --------------- | ------------------------------------------------------------------------------------------------------ |
| [Workspace events](http://localhost:3000/reference/websockets/workspace) | `x-websockets`  | Connect, send **Subscribe**, inspect the received event and switch to **Ping** on the same connection. |
| [Look up a user](http://localhost:3000/reference/mcp/tools/get-user)     | `x-mcp.tools`   | Edit the user ID, preview JSON-RPC, then compare the result and the raw server response.               |
| [TypeScript client](http://localhost:3000/reference/sdks/openapi-fetch)  | `x-sdks`        | Copy the setup instructions. Set `operationId` on a client to show the linked HTTP playground.         |
| [List users](http://localhost:3000/reference/sdks/samples/list-users)    | `x-codeSamples` | Copy the authored code or send the operation with your own inputs.                                     |

Imported MCP servers default to preview and copy. See [the starter settings](starter/README.md#enabling-live-mcp-requests) to opt a server in. Authored code is displayed as text.

### Publish multiple versions and languages

Use the version and language menus on any guide or endpoint. Try the [Hindi v2 playground](http://localhost:3000/hi/v2/reference/list-users) or the [English migration guide](http://localhost:3000/en/v2/guides/changelog) in the demo. v1 is stable and v2 is a preview. Both use the same MDX and OpenAPI pipeline as a generated site.

- With a single spec, put `setup.mdx` inside `content/docs/v1/` and `content/docs/v2/` to version the guide. Restart `npm run dev` to pick up new version folders.
- Drop `v1.yaml` and `v2.yaml` under `content/openapi/` or run `npm run import:spec -- ./openapi.yaml --version v2`. If you started with a single imported file, move it to `content/openapi/v1.json` first.
- Choose the default version and languages in `grantha.config.ts`. Keep shared guides in `content/docs/` and override one with `content/docs/v2/hi/setup.mdx`. An MDX `icon` or OpenAPI tag `x-icon` sets a sidebar icon.
- Localize interface text in `content/i18n/hi.json` and API descriptions in `content/translations/hi.yaml`. Set `site.origin` for canonical URLs, language alternates and a sitemap. Run `npm run check:spec` and restart the dev server when the set of versions changes.

Versions and languages are part of the MIT-licensed project. There is no account requirement or fixed count limit. The [starter manual](starter/README.md#versions-and-languages) includes configuration, fallback order and the supported Overlay syntax.

## What comes with the starter

- Editable Vayu UI components for the playground, search and navigation. All dropdowns use Vayu Select, including the version and language menus. Use [tabs, callouts, badges and expandable details](https://grantha.dev/guides/writing-mdx#add-interactive-examples) directly in MDX.
- A customizable homepage, searchable guides, deep links to operations, mobile navigation and light and dark themes.
- Generated request and response schemas, example selection, highlighted JSON, field copying, tree and raw views.
- An editable playground with server selection, path, query and header fields, JSON and form bodies, and uploads.
- In-memory auth scoped to each server. Snippets use placeholders for credentials. Copy cURL, JavaScript or Python from the current request.
- Live status, decoded response size, time to headers, body read time and a history of up to 20 requests per playground.
- A working local API with 12 stable operations and a five-operation preview. Demo writes are temporary. For the webhook example, use `grantha_demo` as a bearer token or API key.

[Homepage](examples/home.png) · [Dark theme](examples/home-dark.png) · [WebSocket playground](examples/websockets.png) · [Hindi v2 playground](examples/versions.png) · [Reference](examples/reference.png) · [Payload](examples/payload.png) · [Preview](examples/preview.png) · [Timing](examples/timing.png)

## Self-hosting, Cloud and services

The entire framework, CLI and generated source are free under the MIT license, including commercial use. Your docs, API playground, search, authentication and timing tools work without a Grantha account. Self-hosting costs depend on your provider.

[Grantha Cloud](https://grantha.dev/pricing) is planned. Join the waitlist to hear about early access. The proposed monthly prices are $19 for Cloud and $49 for Pro. No hosted subscriptions are on sale. For hands-on implementation or migration help, [request a quote from emerald tech labs](https://grantha.dev/pricing#services).

Found a problem or have an idea? [Open a GitHub issue](https://github.com/Rugved1652/grantha.dev/issues/new/choose) using fictional data or [send private feedback](https://grantha.dev/feedback). Read [SECURITY.md](SECURITY.md) before reporting a security concern.

## Run the public Grantha.dev website

The website at [grantha.dev](https://grantha.dev) uses the same content engine, Next.js routes, OpenAPI loader, Vayu UI components and playground as a generated project. Its homepage and framework guides live in this checkout. Use a separate generated directory for your own documentation.

| Public site             | Edit                                                                                              |
| ----------------------- | ------------------------------------------------------------------------------------------------- |
| Homepage                | [content/home/index.mdx](content/home/index.mdx)                                                  |
| How it works            | [content/pages/how-it-works.mdx](content/pages/how-it-works.mdx)                                  |
| Documentation           | [Introduction](content/docs/introduction.mdx) and [Usage guide](content/docs/quickstart.mdx)      |
| API playground          | [content/reference/index.mdx](content/reference/index.mdx)                                        |
| Pricing                 | [content/pages/pricing.mdx](content/pages/pricing.mdx) and [website/offers.ts](website/offers.ts) |
| Public and docs headers | `navigation.website` and `navigation.docs` in [grantha.config.ts](grantha.config.ts)              |

Grantha discovers local MDX through [the content loader](lib/content/loader.mjs). The `@next/mdx` integration compiles each file with its public metadata, headings and search text. Shiki highlights code at build time. Grantha builds navigation, search and endpoint notes from these modules. The [Vayu UI sources and MIT notice](ui/VAYU.md) ship with each site. No sibling repository or UI service is required.

The header, Open Source badge, closing section, footer and feedback page use `site.repository` in [grantha.config.ts](grantha.config.ts). If you fork the website, update that URL and the repository and issue links in both package manifests. The MIT License dialog reads the root `LICENSE` file.

```sh
git clone https://github.com/Rugved1652/grantha.dev.git
cd grantha.dev
npm ci
npm run dev
```

Use `npm run dev` or `npm run build` followed by `npm start`. The Node entry point in [scripts/serve.mjs](scripts/serve.mjs) handles the example WebSocket upgrades on the same port as Next.js. When using a reverse proxy, forward upgrades for `/sandbox/v1/socket` and `/sandbox/v2/socket`. If your host runs Next.js routes directly, check its WebSocket support. The included Vercel adapter delegates upgrades to `@vercel/functions`.

Visit [the product page](http://localhost:3000), [the usage guide](http://localhost:3000/guides/quickstart) or [the API playground](http://localhost:3000/reference). To preview the starter homepage, [create a local project](#try-the-local-cli) and open its root URL.

Try [pricing and services](http://localhost:3000/pricing), [feedback](http://localhost:3000/feedback) and [privacy](http://localhost:3000/privacy) locally. The development server stores submissions in an ignored SQLite database. Run `npm run inbox` for counts. The production website requires PostgreSQL for these forms. Generated sites include none of the inbox code or storage. See [contributor instructions](CONTRIBUTING.md#test-the-website-forms).

### Try the local CLI

From this checkout, build and invoke the exact tarball without publishing it. This uses npm for dependencies.

```sh
npm ci
npm run pack:cli
npx --yes --package=./dist/create-grantha-0.1.0.tgz create-grantha ../my-docs --example
cd ../my-docs
npm run dev
```

A faster source-only shortcut is `npm run create -- ../my-docs [path/to/openapi.yaml]`. Run `npm ci` in that project before starting it.

## Maintain and release Grantha.dev

| Directory                                              | Purpose                                                  |
| ------------------------------------------------------ | -------------------------------------------------------- |
| `website/` and `content/home/`                         | Product homepage, live demo and setup examples           |
| `app/`, `api/`, `containers/`, `lib/`, `ui/`, `Types/` | Shared Next.js app, OpenAPI processing and playground    |
| `starter/`                                             | Starter-specific files and the list of shared files      |
| `packages/create-grantha/`                             | Publishable npm CLI                                      |
| `scripts/`                                             | Validation, import, export, packaging and release checks |
| `tests/`                                               | Unit tests, API fixtures and Playwright suites           |

```sh
npm ci
npx playwright install chromium
npm run release:check
```

This checks the website and generated package and builds local release artifacts. See [CONTRIBUTING.md](CONTRIBUTING.md) for the fixture export test.

[MIT](LICENSE) © 2026 emerald tech labs. The included Vayu UI sources are [MIT licensed](ui/VAYU-LICENSE) © 2026 Rugved1652.
