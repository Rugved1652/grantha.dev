# Working on these docs

Use Node.js 24 and run `npm ci` to install dependencies. Run `npm run dev` and open http://localhost:3000. Edit MDX in `content/docs/` and `content/home/`. Select one API document in `content/` or use `npm run import:spec -- path/to/openapi.yaml`.

For multiple releases, add `content/openapi/<version>.yaml` or use `npm run import:spec -- path/to/openapi.yaml --version v2`. Check [versions and languages](README.md#versions-and-languages) for per-version guides, translations and the fallback order. Review the generated spec, search and playground in each affected language.

Keep the [Vayu UI notice](ui/VAYU-LICENSE) with its components. The [integration notes](ui/VAYU.md) explain how to edit the theme, add components and register MDX blocks.

Before a pull request, run `npm run verify` and test the affected routes on desktop and mobile. See `SECURITY.md` for the public data checklist. The sample integration tests in `tests/static/` target the bundled Library API fixture only.
