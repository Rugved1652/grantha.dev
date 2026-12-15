# Contributing to Grantha.dev

Use Node.js 24 and npm for development. The Next.js lint preset still uses plugins whose peer ranges stop at ESLint 9, so npm may print a deprecation warning for the development linter. Review the peer ranges of `eslint-plugin-import`, `eslint-plugin-react` and `eslint-plugin-jsx-a11y` together before upgrading. Keep optional platform dependencies enabled. The npm install policy uses the locked platform package for esbuild and skips its fallback install script. Start with `npm ci` and `npm run dev`. The built-in API uses temporary sample data, so you can exercise writes locally.

## Where to work

| Area                               | Files                                                                                               |
| ---------------------------------- | --------------------------------------------------------------------------------------------------- |
| Product site and guides            | `content/home/`, `content/docs/` and `website/`                                                     |
| MDX compiler, discovery and search | `lib/content/`, `lib/docs.ts` and `app/search.json/`                                                |
| Vayu UI and MDX blocks             | `ui/`, `app/vayu.css` and `mdx-components.tsx`                                                      |
| Starter homepage and configuration | `starter/` and `containers/Sections/Landing.tsx`                                                    |
| CLI and release files              | `packages/create-grantha/` and `scripts/`                                                           |
| Versioned and localized pages      | `lib/editions.ts`, `lib/content/variants.ts`, `lib/language-files.ts` and `app/[locale]/[version]/` |
| OpenAPI validation and examples    | `lib/openapi/` and `examples/grantha.yaml`                                                          |
| Request assembly and snippets      | `lib/request.ts`, `lib/body.ts` and `lib/snippets.ts`                                               |
| Browser requests, auth and timing  | `api/`, `lib/authorization.ts` and `containers/Sections/`                                           |
| Interaction tests                  | `tests/e2e/` and `tests/static/`                                                                    |

Include a regression test with a bug fix and a minimal fictional spec for new OpenAPI behavior. Keep operation definitions in the contract. Check keyboard navigation, narrow screens and both themes when changing the UI.

The [Vayu UI sources](ui/VAYU.md) are editable. Keep their MIT notice and update `vayu-ui.config.json` when adding components. Review local changes before upgrading an existing component. Use `/guides/writing-mdx#add-interactive-examples` to exercise the MDX blocks. Restart the development server after changing compiler plugins in `lib/content/`. Editing guide files does not require a restart.

## Verify the demo

Start with the built-in sample selected and the default live playground mode. The Playwright tests run against a production server on port 3141. Stop any other server on that port before starting.

```sh
npm ci
npx playwright install chromium
npm run verify
npm run test:e2e
npm audit
```

`npm run verify` checks the spec, formatting, lint, TypeScript and unit tests, then builds Next.js. Use `npm run format` to format source files. Review any new screenshots and test fixtures for accidental credentials.

For a manual check, open `/guides/events`. Send the webhook, connect to `/websockets`, subscribe and ping. Run `tools/call` on `/mcp`. Repeat on the Hindi v2 edition and confirm the URLs keep the selected language and version. Use `npm run dev` or `npm start` for the local WebSocket server.

## Test the website forms

With `npm run dev`, visit `/pricing`, `/feedback` and `/privacy`. Use fictional addresses under `example.com`. Submissions stay in `.grantha/inbox.sqlite` in development. This folder also holds private exports. Keep it out of commits, screenshots and shared logs. The CLI starter has no database requirement.

```sh
npm run inbox
npm run inbox -- list
npm run inbox -- read REQUEST_ID
```

Product copy and pricing live in `website/offers.ts`. Update the pricing page, README and browser tests together when changing plans. The form schema in `utils/validations/interestSchema.ts` runs in the browser and in `POST /api/requests`. The route only accepts submissions. Please keep operator access outside the public web app.

The browser suite uses an isolated PostgreSQL service in CI. To reproduce the full flow locally, set `GRANTHA_TEST_DATABASE_URL` in your shell to a disposable PostgreSQL database. Then run the commands below. Browser tests insert synthetic requests. Never point them at a production database.

```sh
GRANTHA_DATABASE_URL="$GRANTHA_TEST_DATABASE_URL" npm run inbox -- --postgres init
npm run build
npx playwright test tests/e2e/launch.spec.ts
```

Without a test database, Playwright checks that the production API returns 503 when storage is unavailable and intercepts successful submissions for UI testing. The unit tests exercise the handler and SQLite separately.

## Verify a release

Run `npm run release:check` from the root to test the packed CLI. The check runs the npm package in a temporary directory, compares every generated file to the starter source and validates an imported OpenAPI document. It also starts a development server on a temporary loopback port, changes MDX content and checks routes, search, Vayu tabs and endpoint notes without restarting.

The release check also imports two versions, runs a multilingual static export and checks a translated homepage, a version-specific guide, a deprecation notice, right-to-left markup, search results, the sitemap and public documents. Add tests in `tests/editions.test.ts`, `tests/translations.test.ts` and `tests/e2e/editions.spec.ts` when changing routing or localization. Keep the English and Hindi demos in step. Each interface key uses its English copy and named placeholders.

The temporary server polls Watchpack every 500 ms to reduce file watcher use alongside a running preview. This setting only applies to the CLI test. After packing, run `WATCHPACK_POLLING=false npm run test:cli` on Linux or macOS to also check native file watching.

Add shared UTF-8 files to `starter/shared-files.txt`. The starter-specific homepage, config and contribution guide live under `starter/`. Keep website-only files, private examples, keys and local configuration out of the starter. Run `npm run pack:cli` to refresh the npm package after changing shared files.

## Verify a generated static site

This check needs Python 3 to serve the exported folder on port 3142. Choose an unused sibling folder and run the commands in a separate shell.

```sh
npm run create -- ../library-docs tests/fixtures/books/openapi.yaml
cd ../library-docs
npm ci
export GRANTHA_PLAYGROUND_MODE=read-only
npm run export
npm run test:static
```

The static test expects the Library API fixture. It checks navigation and MDX, the published contract, absence of demo handlers, and credential isolation between server regions. It does not call the example domains.

## Pull requests

Describe the problem, the change, and the checks you ran. For a visual change, include screenshots of the affected desktop and mobile layouts. For a security issue, follow [SECURITY.md](SECURITY.md) first.

The repository's CI runs the demo and static checks with read-only repository permissions. When updating its pinned dependencies, check the upstream [checkout releases](https://github.com/actions/checkout/releases) and [setup-node releases](https://github.com/actions/setup-node/releases).
