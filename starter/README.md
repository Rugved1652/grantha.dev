# My API documentation

Turn an OpenAPI 3.0–3.2 or Swagger 2.0 document into a developer portal. Customize the homepage and tutorials in MDX, embed live requests in your guides, and publish with Next.js or as static HTML.

[Grantha.dev](https://grantha.dev) is an independent Next.js documentation framework powered by [Vayu UI](ui/VAYU.md). Your project includes the full source. The OpenAPI document drives operation pages, groups, forms, authentication options, example responses and code snippets.

[Use your API](#use-your-api) · [Customize the homepage](#customize-the-homepage) · [Write MDX guides](#write-mdx-guides) · [Publish](#publish) · [Contribute](CONTRIBUTING.md) · [Grantha on GitHub](https://github.com/Rugved1652/grantha.dev)

## Try it locally

Use Node.js 22.19 or newer and npm.

```sh
npm ci
npm run dev
```

Open [the homepage](http://localhost:3000) and choose **API reference** in the hero to try the first operation. The [endpoint index](http://localhost:3000/reference) filters the full list by method, name, path, or operation ID. On [List users](http://localhost:3000/reference/list-users), set `limit` to `2`, click **Send request**, then open **Timing**. Copy `next_cursor` from the response into `cursor` and send again. The timing chart compares the two calls. In development, the first request may include the time Next.js takes to compile the route.

When no custom spec is selected, this project serves a stateless v1 sandbox from `examples/grantha.yaml` and a v2 preview from `examples/grantha-v2.yaml`. Try [v2 in Hindi](http://localhost:3000/hi/v2/reference/list-users) or the [English migration guide](http://localhost:3000/en/v2/guides/changelog). Writes return previews. On [List webhooks](http://localhost:3000/reference/list-webhooks), try the public value `grantha_demo` as a bearer token or `X-API-Key`. To reuse it, open **Authorize**, enter the value in one field, and click **Apply**.

Start at the [playground](http://localhost:3000/reference) for request and response JSON, cURL, duration and response size. The [event guide](http://localhost:3000/guides/events) walks through three independent exercises that use only mock data.

| Exercise                                                | How to run it                                                                                                                                                                                      |
| ------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [Webhook](http://localhost:3000/reference/test-webhook) | Edit the `user.created` example. The test receiver at `POST /sandbox/v1/webhooks/test` validates it and returns `202 Accepted` without forwarding or storing it.                                   |
| [WebSockets](http://localhost:3000/websockets)          | Connect to `/sandbox/v1/socket`. Send **Subscribe**, **Publish an event**, **Ping** and **Unsubscribe**. Events stay within the connection. The server closes idle connections after 90 seconds.   |
| [MCP](http://localhost:3000/mcp)                        | Run `tools/call` with `usr_01HQ8X`, read `workspace://users` or request the `summarize-profile` prompt. For an external client, copy the Streamable HTTP URL from the page. No AI model is called. |

Use the version menu to repeat these exercises against `/sandbox/v2/`. The [SDK page](http://localhost:3000/sdks) has working TypeScript and JavaScript examples. Start the site with `npm run dev` or `npm start` after building so the local WebSocket upgrade handler runs too.

On [Update a user](http://localhost:3000/reference/update-user), switch **Fields** to **JSON** in **Request body**, then choose **Deactivate account**. The example fills the playground. Click **Copy JSON** or switch to **cURL** to inspect the complete request. You can also copy the command beside the endpoint path. Open any response status to inspect its documented example without sending a request.

On [Create a user](http://localhost:3000/reference/create-user), edit the JSON, choose **Format**, and inspect the highlighted payload in **Preview**. **Copy cURL** uses the latest form values. After sending, compare the live body to the documented examples or expand a nested field in the tree view.

## Use your API

For a single document, put one of `openapi.yaml`, `openapi.yml`, or `openapi.json` in `content/`. Restart the dev server after changing the source.

For a split document, run the importer from the project root.

```sh
npm run import:spec -- ../my-api/openapi.yaml
npm run check:spec
npm run dev
```

The importer validates the source and bundles local JSON and YAML references under the input directory into `content/openapi.json`. Use `--force` to explicitly replace a previous import. Remote references are disabled. For a quick trial with a different API, use `tests/fixtures/books/openapi.yaml` as input. That fixture uses example server addresses.

Alternatively, set `GRANTHA_SPEC` to a local, self-contained file path when running the CLI or building. It takes precedence over file discovery. Use the same setting for each command. The CLI reads the shell environment.

Use the `GRANTHA_` prefix for new builds. For existing deployments, the build also reads the older `LIPI_` and `ATLAS_` prefixes for `SPEC`, `PLAYGROUND_MODE` and `STATIC`, in that order of precedence.

```sh
GRANTHA_SPEC=../my-api/bundled.json npm run check:spec
GRANTHA_SPEC=../my-api/bundled.json npm run build
```

Selecting your own spec removes the sample API handlers and demo hints from the build. Your API must already be reachable by the reader's browser. Publishing the documentation does not deploy a backend for your operations.

### How the reference is generated

- The homepage links to the first operation in the spec. The **All endpoints** card and the top navigation open the full index at `/reference`. Each operation has a permanent page under `/reference/`. Set a unique `operationId` for stable links. For example, `listUsers` produces `/reference/list-users`. Missing IDs fall back to method and path. The spec check prints all page URLs.
- The first tag determines the navigation group. Top-level `tags` control group order. A summary supplies the page title. Descriptions support Markdown.
- Request and response examples come from `example`, named `examples`, or a sample generated from the schema. Supply explicit examples for business-specific rules and complex schemas.
- Set `servers` to your API base URL. Relative server URLs resolve against the documentation origin. Operation and path overrides take priority over the document default. Server variables use declared defaults and offer a selector for multiple enum values.
- To shorten the sidebar, set `guideSections` in `grantha.config.ts`. For example, `{ introduction: ['authentication', 'errors'] }` keeps **Introduction** in the sidebar. Link to the two guides from that page. Readers can also find them in search. Without a section, each guide gets its own sidebar link.
- Set `brand` and `guideOrder` in [grantha.config.ts](grantha.config.ts). By default the brand comes from `info.title`. Set `site.origin` to your full public URL for canonical links, language alternates and a sitemap. Set `site.shareImage` to a public image URL or path for share cards. Change `app/icon.svg` and the color variables in `app/globals.css` to customize the orange theme. Use `--accent` for highlights, `--accent-ink` for small text, `--action` for primary buttons, and `--panel-accent` for the playground. The matching homepage illustration lives in `ui/components/Stack.tsx`.

## SDKs, MCP and the OpenAPI explorer

The sidebar groups each version's reference pages under the API title. Expand an HTTP tag, WebSocket channel list, MCP topic or SDK topic to browse its entries. Select a reference heading to open the overview. Grantha omits topics and protocols your spec doesn't declare.

Choose **OpenAPI explorer** in the header or open `/specification` to compare the JSON for a definition with a preview of the documentation it generates. The available categories follow the current spec. Choose an operation, client, tool or channel, then select a heading in the preview or an underlined key in the source to highlight both. **Copy link** preserves the highlighted field. **Copy JSON** includes folded sections. Published HTTP operations open with the full reference and playground. Choose **Compare fields** to inspect their JSON. Requests run only when you send them.

Use the feature tabs to compare each supported fragment with its rendered preview. Grantha builds this page for every version and language.

Use the standard [`externalDocs`](https://spec.openapis.org/oas/v3.2.1.html#external-documentation-object) field on the document, a tag, an operation or a schema. HTTP(S) and local guide URLs are supported. SDK packaging and MCP definitions use optional extensions.

| Field                                                                                                   | Where to add it | What readers get                                                                                                                                                  |
| ------------------------------------------------------------------------------------------------------- | --------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `x-websockets`                                                                                          | Document        | A Grantha list of WebSocket channels with JSON examples and an opt-in client at `/websockets`                                                                     |
| `x-sdks`                                                                                                | Document        | A Grantha-specific list of clients with setup, usage and links at `/sdks`                                                                                         |
| [`x-codeSamples`](https://redocly.com/docs/platform/content/api-docs/openapi-extensions/x-code-samples) | Operation       | Copyable examples at `/sdks` and in the playground's Code tab. `x-code-samples` is also accepted.                                                                 |
| [`x-mcp`](https://redocly.com/docs/platform/content/api-docs/openapi-extensions/x-mcp)                  | Document        | An experimental [MCP](https://modelcontextprotocol.io/specification/latest) reference at `/mcp` with servers, capabilities, tools, schemas, prompts and resources |

Add the following at the top level of your spec. Replace the package, protocol version, address and tool with your own values.

```yaml
externalDocs:
  url: /guides/introduction
  description: Get started
x-sdks:
  - name: openapi-fetch
    operationId: listUsers
    language: TypeScript
    package: openapi-fetch
    install: npm install openapi-fetch
    documentation: https://openapi-ts.dev/openapi-fetch/
x-mcp:
  protocolVersion: '2025-06-18'
  servers:
    - url: https://mcp.example.com/workspace
  capabilities:
    tools: {}
  tools:
    - name: getUser
      description: Look up a workspace profile.
      inputSchema:
        type: object
        properties:
          user_id: { type: string }
        required: [user_id]
```

To show code in a particular operation, add the following under that operation alongside `summary`.

```yaml
x-codeSamples:
  - lang: JavaScript
    label: Browser
    source: |-
      const response = await fetch('/sandbox/v1/users?limit=2');
      console.table((await response.json()).data);
```

Each client gets its own page, such as `/reference/sdks/openapi-fetch`. Set `operationId` to an existing operation to display its HTTP playground alongside the instructions. If the operation is missing, readers can still copy setup and usage. Grantha never evaluates authored SDK code. Operations with `x-codeSamples` also appear under `/reference/sdks/samples/<operation>`.

You can also provide `version`, `description`, `usage` and `repository` on a client. See [the bundled spec](examples/grantha.yaml) for a typed browser client, prompts, tool output and resources. Grantha links tools to operations with the same `operationId` unless the operation or path sets `x-mcp.docs.hide`. Only versions with relevant content get SDK and MCP pages.

Use standard OpenAPI 3.1+ `webhooks` to describe deliveries and add a receiver under `paths` to test one. For a socket, add this Grantha extension to the root of your document and replace the example address with your server.

```yaml
x-websockets:
  - name: activity
    title: Account activity
    url: wss://api.example.com/events
    messages:
      - title: Subscribe
        description: Receive new accounts on this connection.
        schema:
          type: object
          required: [type, topic]
          properties:
            type: { type: string, const: subscribe }
            topic: { type: string, const: user.created }
        example: { type: subscribe, topic: user.created }
      - title: Ping
        example: { type: ping }
    incoming: { type: user.created, user_id: usr_01HQ8X }
    incomingSchema:
      type: object
      properties:
        type: { type: string }
        user_id: { type: string }
```

Use an absolute WebSocket URL or a path on the same origin. The client connects only after **Connect**. The playground accepts outgoing JSON messages up to 8 KiB and incoming text up to 64 KiB, retaining the last 20 entries. Preview and read-only modes disable connections. For the bundled demonstration the server accepts at most 8 KiB per message.

The example above generates `/reference/websockets/activity`. Each outgoing message has a title and an `example` or `schema`. Grantha can generate example JSON from a schema, including local references. Add `incomingSchema` to display fields next to the incoming JSON. Choose a message in the reference or editor, then use **Preview** or **Code** to copy the current payload or a browser WebSocket example. **Copy link** includes the selected example and keeps edits out of the URL. The elapsed time measures the interval from the most recent send to the next incoming message. A push event can arrive first.

### Enabling live MCP requests

Grantha builds `/reference/mcp/tools/<name>`, `/reference/mcp/resources/<name>` and `/reference/mcp/prompts/<name>` from `x-mcp`. Tools use `inputSchema` and `outputSchema`. Resources use `uri` and prompts use `arguments`. Add a string `example` on a prompt argument or a property of the tool input to prefill a form. The **Code** view assumes an already connected TypeScript MCP client.

Imported servers default to preview and copy. To enable live requests, set `x-mcp.protocolVersion` to the version your server supports and include its URL in `x-mcp.servers`. In `grantha.config.ts`, edit the corresponding property of `site` and rebuild.

```ts
mcpPlaygroundServers: ['https://mcp.example.com/workspace'],
```

The URL must match a declared server exactly. Use HTTPS or a same-origin path. Confirm that the server accepts browser POST requests and the configured protocol version. Cross-origin servers need CORS for the request headers and must expose `Mcp-Session-Id` if used. **Run request** initializes a session and posts the selected method. The browser accepts JSON or a matching event-stream reply, omits credentials and rejects redirects. The playground does not implement OAuth, stdio, server-initiated requests or persistent subscriptions. Preview and read-only modes disable live MCP requests.

The sample MCP server and test receiver are disabled when you import your own specification. All values in your spec are public, even hidden metadata. Keep credentials out of examples, server URLs, extensions and translations.

### Coverage and request limits

Grantha checks the document structure against the supported version's OpenAPI schema, validates local references and renders HTTP operations. It preserves the bundled JSON at `/openapi.json`. Schema keywords and extension values without a dedicated control remain searchable in the explorer. Custom JSON Schema dialects, server behavior and authored code need separate testing.

- OpenAPI 3.2 supports `query`, `additionalOperations`, `querystring`, `itemSchema`, reusable media types, `dataValue` and `serializedValue`. Grantha shows incoming webhooks and callbacks with their expected responses. It never sends them as outbound sandbox requests.
- OpenAPI 3.2 `$self` sets the base for documentation links and external example files. A relative server URL continues to target the site serving the spec. Use an absolute HTTPS server URL to call a different origin.
- Swagger 2.0 keeps its original document. Grantha derives operation previews from `host`, `basePath`, `schemes`, `consumes`, `produces`, `securityDefinitions` and body or form parameters. Supply explicit media types when an API uses a format other than JSON.
- Grantha previews declared examples and links external examples without downloading them. Browser requests remain subject to CORS, forbidden methods and headers, credential handling and the configured playground mode. Streaming example support is separate from the bounded response reader.

## Versions and languages

Both features are included under the MIT license. Configure either one on its own or use both. A project with one custom spec defaults to English and hides unnecessary selectors.

### Version MDX with a single specification

Keep your imported `content/openapi.json` or a single `content/openapi.yaml`. Create numbered folders under `content/docs/`. A server restart picks up new releases without any configuration.

```text
content/
  docs/
    setup.mdx
    v1/setup.mdx
    v2/setup.mdx
    v2/hi/setup.mdx
    v2/operations/list-users.mdx
  reference/
    index.mdx
    v2/index.mdx
```

`/en/v1/guides/setup` and `/en/v2/guides/setup` show different instructions for the same API. A guide outside the version folders is shared. Version-specific content wins for that release. Keep `v1`, `v2` and similar folder names for versions. Other folders such as `setup/` still make nested guides. The highest numbered release is the default. Use `documentation.versions` to set another order or use names such as `beta`.

For an example, compare [v1](examples/docs/v1/events.mdx), [v2](examples/docs/v2/events.mdx) and [Hindi v2](examples/docs/v2/hi/events.mdx). Keep your own guides under `content/docs/` so they remain after connecting your API.

### Add versions

Use a full OpenAPI document per release. Drop `v1.yaml` and `v2.yaml` in `content/openapi/`. Grantha also accepts `.yml` and `.json`. If you imported a single file with `--spec`, move `content/openapi.json` to `content/openapi/v1.json` first. For split files, run these commands instead from a fresh starter.

```sh
npm run import:spec -- ../v1/openapi.yaml --version v1
npm run import:spec -- ../v2/openapi.yaml --version v2
npm run check:spec
```

Use `--force` only to replace an existing JSON import. Do not mix a single `content/openapi.*` file with automatic version discovery. Unset `GRANTHA_SPEC` to publish multiple versions. Files are sorted by name in descending numeric order, so `v10` precedes `v2`. The first version is the default unless you configure one.

### Configure releases and languages

Replace the `documentation` export in [grantha.config.ts](grantha.config.ts) after adding both specs. Remove the `versions` block for automatic discovery or a single document. Remove `i18n` for English only with a custom API. Restart the development server after changing this configuration or adding versions.

```ts
export const documentation: DocumentationConfig = {
  versions: {
    default: 'v2',
    items: [
      { id: 'v2', label: 'v2.0', latest: true },
      { id: 'v1', label: 'v1.8', deprecated: true },
    ],
  },
  i18n: {
    defaultLocale: 'en',
    fallbackLocale: 'en',
    locales: ['en', 'hi', { code: 'ar', label: 'العربية', dir: 'rtl' }],
  },
};
```

- Each item uses `content/openapi/<id>.yaml`, `.yml` or `.json`. Set `spec: 'specs/billing.yaml'` for another local path. List every version you want to publish. Choose short IDs such as `v2-beta`, distinct from language codes.
- Mark one stable release `latest: true`. Use `preview: true` for work in progress and `deprecated: true` on retiring releases. Keep `info.version`, `servers` and `paths` accurate in each document. Grantha uses the URL declared by the API.
- Unprefixed pages serve the defaults. Use `/hi/v1/reference` or `/en/v2/guides` for pinned links. With a single unversioned document, use `latest` in the path. Each combination publishes its own `openapi.json` and `search.json`. Check all of them before deployment.
- Switches preserve endpoints by `operationId` and guides by slug. When a page is absent, readers reach the matching index. Switching opens a fresh page and clears in-memory credentials, edits and results.
- Language tags such as `fr`, `hi` and `pt-BR` use their native names and writing direction. Override them with `label` and `dir`. The fallback locale defaults to `defaultLocale`.

### Localize content

| Purpose                   | File                                                                |
| ------------------------- | ------------------------------------------------------------------- |
| Shared guide              | `content/docs/setup.mdx`                                            |
| French guide              | `content/docs/fr/setup.mdx`                                         |
| v2 release notes          | `content/docs/v2/changelog.mdx`                                     |
| French v2 guide           | `content/docs/v2/fr/setup.mdx`                                      |
| French v2 operation notes | `content/docs/v2/fr/operations/list-users.mdx`                      |
| French homepage           | `content/home/fr.mdx` or `content/home/v2/fr.mdx`                   |
| Interface labels          | `content/i18n/fr.json`                                              |
| API text                  | `content/translations/fr.yaml` or `content/translations/v2/fr.yaml` |

Add `fr` to `locales` to use these French examples. Match the case of configured languages and version IDs. These directory names at the top of `content/docs/` are reserved for variants. A guide uses the selected version first, then shared files. In each location it prefers the requested language, then the fallback language, then the unqualified file. Treat shared MDX as written in the fallback language. Write root-relative Markdown links such as `[Guide](/guides/setup)`. The page keeps the current language and release. Use a pinned URL for cross-version links.

Copy [the Hindi dictionary](content/i18n/hi.json) and replace the values with your own translations. Keep the English keys and the same placeholders, for example `{"Switch to {version}": "Passer à {version}"}`. Untranslated labels use the fallback dictionary, then the English key.

Translate API text by tag and operation ID. The optional file `content/translations/fr.yaml` can contain the following.

```yaml
info:
  description: Gérez votre équipe.
tags:
  Users: Utilisateurs
operations:
  listUsers:
    summary: Lister les utilisateurs
    description: Afficher une page de résultats.
```

Override individual fields with `content/translations/v2/fr.yaml`. To target parameters, responses and schemas, use `content/translations/fr.overlay.yaml` or `content/translations/v2/fr.overlay.yaml`. For example, the v2 sandbox has this first query parameter.

```yaml
overlay: 1.1.0
info: { title: French labels, version: '1' }
actions:
  - target: "$.paths['/v2/users'].get.parameters[0]"
    update:
      description: Nombre de résultats par page.
```

Grantha supports a text-only subset of OpenAPI Overlay 1.0 and 1.1. Targets support child names, quoted keys, indexes and wildcards. Use `update` with string values for `summary`, `description`, `title` or `x-displayName` on documentation objects. Filters, scripts, `remove` and `copy` are unsupported. Target a shared schema at its definition. Absent targets are skipped. For each language Grantha applies shared files before version-specific files and overlays after shorthand files in the same folder. The requested language takes precedence over the fallback. Run `npm run check:spec` and review the downloaded documents. All translations are maintained locally.

### Choose sidebar icons

Use `icon: Rocket` in MDX frontmatter or `x-icon: Layers` on an OpenAPI top-level tag. Otherwise Grantha chooses a Lucide icon from the guide slug, original title or tag name. A translated guide inherits the original icon. See [TopicIcon.tsx](ui/components/TopicIcon.tsx) for supported names or register another Lucide component there.

## Edit the docs header and playground

In [grantha.config.ts](grantha.config.ts), edit `navigation.docs`. The same links appear in the mobile drawer. Guide and reference paths follow the selected language and release. A resource tab disappears automatically when a release has no data for it.

```ts
export const navigation = {
  docs: [
    { label: 'Manual', href: '/guides' },
    { label: 'API Reference', href: '/reference' },
    { label: 'OpenAPI explorer', href: '/specification' },
    { label: 'SDKs', href: '/sdks' },
    { label: 'Help', href: 'https://example.com/support' },
  ],
};
```

Edit [content/reference/index.mdx](content/reference/index.mdx) for the page title, introduction and examples above the generated endpoint list. `<ApiIntro />` inserts the spec description. `<QuickTry />` shows the bundled demo picker. Use `<Playground id="findBook" />` with one of your operation IDs to embed an editor for your own API. Override the intro for one locale or release with `content/reference/v2/hi/index.mdx`.

## Customize the homepage

Edit [content/home/index.mdx](content/home/index.mdx) to customize `/`. The defaults use the spec title, version, description, tags, and operation links. Guide cards use the available MDX titles and descriptions. Reorder or remove sections, add ordinary Markdown, or embed the same components you use in guides.

```mdx
---
title: Developer hub
description: Learn the API and try a request in your browser.
---

<Hero
  title="Build your integration"
  description="Set up access, explore the API, and test your first call."
  eyebrow="Developer hub"
  primary="Quickstart"
  secondary="Browse endpoints"
/>

<Resources title="API resources" limit={6} />

<GuideLinks title="Learn the basics" limit={4} />
```

`<DemoLinks />` links to the bundled examples and hides automatically when you import your own spec.

Omit the title and description props on `Hero` to restore the spec-driven defaults. Set `primaryHref` and `secondaryHref` to override the destinations. By default they open the first guide and first operation. Use `illustration={false}` to hide the artwork. The frontmatter controls browser metadata. To add custom landing components, edit `containers/Sections/Landing.tsx`.

## Write MDX guides

Create `content/docs/first-request.mdx`. This example uses the sample API. Replace `listUsers` with an operation ID from your spec.

```mdx
---
title: First request
description: Find workspace members.
---

## Choose a page size

<Note>Start with a small page so you can inspect every record.</Note>

<Playground id="listUsers" />

## Look up a user

<Endpoint id="getUser" />
```

Open `/guides/first-request`. Grantha discovers guides in `content/docs` and uses `@next/mdx` to compile each page, its headings and search text. Every file needs a non-empty YAML `title`. The `description` is optional. Nested files such as `content/docs/setup/index.mdx` appear at `/guides/setup`. Add `content/docs/index.mdx` to replace the overview.

| MDX component                                              | Output                                                 |
| ---------------------------------------------------------- | ------------------------------------------------------ |
| `<ApiIntro />`                                             | OpenAPI overview from `info.description`               |
| `<Endpoint id="listUsers" />`                              | Method, path, and link to the generated page           |
| `<Playground id="listUsers" />`                            | Editable request, snippets, live response and timing   |
| `<Note type="warning" title="Before you start">…</Note>`   | Callout with an optional heading and icon              |
| `<Tabs label="Languages"><Tab title="cURL">…</Tab></Tabs>` | Switch between examples with the mouse or arrow keys   |
| `<Badge variant="muted">Beta</Badge>`                      | Short inline label                                     |
| `<Details title="Limits">…</Details>`                      | Expandable section, optionally open with `defaultOpen` |

Omit `id` for the first operation or the current operation inside an endpoint page. To add custom prose below an operation description, create `content/docs/operations/<slug>.mdx` with a frontmatter title. For example, use `content/docs/operations/list-users.mdx`. These files extend the reference and stay out of the guides list. Use trusted MDX files because MDX can execute code during the build.

### Customize Vayu UI

These components work in guides, the homepage and endpoint notes without imports. See the [live examples](https://grantha.dev/guides/writing-mdx#add-interactive-examples). To add a custom block, register it in `mdx-components.tsx`. Edit `app/globals.css` for colors and `app/vayu.css` for Tailwind CSS v4 theme mappings. The [Vayu UI integration notes](ui/VAYU.md) cover the component source, configuration and license.

## Publish

Review the public files first. The complete selected contract is downloadable at `/openapi.json`. Searchable text is in `/search.json`. Remove private endpoints, credentials and confidential examples from the input before building.

### Select a playground mode

Set `GRANTHA_PLAYGROUND_MODE` in the build environment. Restart development or rebuild after changing the mode.

| Mode             | In-browser requests                                                            |
| ---------------- | ------------------------------------------------------------------------------ |
| `live` (default) | Send supported methods to the selected server.                                 |
| `read-only`      | Send GET, HEAD and OPTIONS. Other methods keep editable examples and snippets. |
| `preview`        | Keep previews and code generation. Hide submission controls and shared auth.   |

This setting controls the documentation interface. The API must enforce its own access rules. See the deployment checklist in `SECURITY.md`.

### Next.js hosting

Deploy this folder as a Next.js project with the selected spec and MDX content included. Use `npm ci` to install dependencies and `npm run build` to generate the site. To serve it on a Node.js host, run `npm start` after building. The demo API requires server routes. If using a proxy, forward WebSocket upgrades for both `/sandbox/v1/socket` and `/sandbox/v2/socket` and preserve the public Host and Origin. Hosting platforms that run Next.js directly need a compatible upgrade adapter. The example includes a Vercel handler. Check both WebSocket versions on your host before release.

### Static hosting

After selecting your own OpenAPI document, run the static build and serve the resulting `out/` directory at the domain root. The host should support directory index files and serve the `_next` folder. The browser sends requests directly to the API.

```sh
npm run export
python3 -m http.server 8080 --directory out
```

The second command is an optional local preview. Configure response headers on your static host. The Next.js server settings in `next.config.mjs` apply only to the server build.

## Playground behavior

- **Fields** show types, formats, constraints, required or optional labels and expandable nested properties. Click a name, example, default or allowed value to copy it. **Copy JSON** works from either view. Parameter groups show current nonempty inputs in JSON form. The request body follows playground edits. Response examples come from the selected OpenAPI status and media type, with samples generated from the schema when needed.
- **Requests** support path, query, and header parameters, JSON, text, URL-encoded bodies, flat multipart forms, and single binary uploads. Supply arrays as comma-separated values or JSON and object queries as JSON. Common form, simple, and deep-object patterns are supported. Complex serialization styles, nested multipart encoding, and arbitrary JSON Schema validation are outside this starter's coverage.
- **Auth** accepts HTTP Bearer, HTTP Basic, header or query API keys, and existing bearer tokens for OAuth2 or OpenID Connect. Supply your own tokens. OAuth sign-in and cookie injection are outside the playground. Enter a one-off credential in the request form or use **Authorize** to reuse credentials during client-side navigation. Keys are scoped to the resolved server URL, scheme and destination. Optional auth starts anonymous. **Clear all keys** removes shared credentials, **Reset request** clears local edits, and reloading clears both.
- **Copy cURL** creates a shell-quoted request from the selected server, fields and payload. **Code** also offers JavaScript and Python. Snippets replace authentication fields and uploads with placeholders. Replace these in your own environment. Check ordinary headers, parameters, bodies and responses for sensitive data before sharing.
- **Previews** show the composed request, editable JSON, syntax errors and named examples. Responses include formatted, raw and collapsible views for JSON, search, line wrapping, copy and download. Large or deeply nested documents use a raw view. Text downloads and response copies contain the original text within the size cap. The viewer supports downloads for files such as PDFs and images up to 1 MiB. For ZIP responses, it shows the status, headers, size and timings with downloads disabled.
- **Network** calls run only when submitted. A production server can change real data. Use a sandbox server and test credentials when possible. Cross-origin APIs must allow the documentation origin, request methods and headers through CORS. Explicitly expose any response headers readers need. Ambient credentials are omitted, redirects are rejected, and browser restrictions apply to cookies, TRACE and forbidden headers.
- **Metrics** include HTTP status, time to headers, elapsed time through reading the body, and decoded byte count. These browser measurements include network latency. Results are capped at 1 MiB and requests time out after 30 seconds. Truncated results show bytes and time through the cutoff. Up to 20 completed calls stay in memory in that playground. Reset or change servers to clear measurements and local auth edits.
- **Keyboard** opens search with Ctrl/⌘ K and submits the active playground with Ctrl/⌘ Enter. Escape closes a dialog.

## Verify

Run `npm run verify` to check your OpenAPI document, formatting, lint, types, unit tests and production build. The unit tests use local fixtures. Check your own guides and any live integrations before publishing.

## License

MIT (`LICENSE`) © 2026 emerald tech labs. The included Vayu UI sources are [MIT licensed](ui/VAYU-LICENSE) © 2026 Rugved1652.
