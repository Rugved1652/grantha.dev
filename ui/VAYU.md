# Vayu UI in Grantha

Grantha includes editable components from [Vayu UI](https://github.com/Rugved1652/vayu-ui) under its [MIT license](VAYU-LICENSE). The source snapshot comes from [packages/ui at 8164aa1](https://github.com/Rugved1652/vayu-ui/tree/8164aa163185135f8bb9f1a873c98f80fe013759/packages/ui). The code runs in this project. Building or starting a site needs no registry connection.

| Source                                        | Use in Grantha                                           |
| --------------------------------------------- | -------------------------------------------------------- |
| `components/Button`, `components/Spinner`     | Send, copy, form actions and loading states              |
| `components/Select`, `components/Choice.tsx`  | Versions, languages, filters, playground, auth and forms |
| `components/Tab`                              | Request and response views and MDX language tabs         |
| `components/TextInput`, `components/TextArea` | Search, parameter fields, credentials and JSON editing   |
| `components/Alert`, `components/Badge`        | MDX notes, inline labels and HTTP methods                |
| `components/Collapsible`                      | Navigation groups and MDX details                        |
| `components/Modal`                            | Authorization, search and the website license dialog     |
| `hooks/useCopyToClipboard.ts`, `utils/`       | Clipboard access, input styles and class merging         |

Grantha adapts these files for its compact playground, theme, accessibility and Next.js server rendering. For example, each tab set has its own IDs, and clipboard fallback works inside a native modal. The MDX adapters in `components/GuideBlocks.tsx` and `components/GuideInteractions.tsx` turn the Vayu components into author-facing blocks.

Grantha's Vayu Select uses a single-choice trigger and listbox. The selected label renders on the server. The menu supports arrow keys, Home, End, type-ahead, Enter and Escape. It opens inside the nearest modal so focus and keyboard access stay within the dialog. `Choice` adapts a list of string or number values to `Select.Root`, `Select.Trigger`, `Select.Content` and `Select.Item`.

## Customize a site

1. Edit the light and dark palettes in [app/globals.css](../app/globals.css). [app/vayu.css](../app/vayu.css) maps them to Tailwind CSS v4 theme tokens. The app supplies its own element styles.
2. Edit a component under `ui/components/`, or register a new MDX component in [mdx-components.tsx](../mdx-components.tsx). Preview it in a guide with `npm run dev`.
3. Run `npm run verify`. When updating an existing component from upstream, review the local adaptations before replacing it.

[vayu-ui.config.json](../vayu-ui.config.json) lists the installed sources and theme paths. Keep the Vayu UI copyright and permission notice with the source when redistributing it.

## Add another component

The project is already configured. For example, preview the optional Tooltip files, then add them and format the new source. This component uses the starter's existing dependencies.

```sh
npx vayu-ui-cli@1.0.9 add tooltip --dry-run
npx vayu-ui-cli@1.0.9 add tooltip --skip-install
npx prettier --write ui/components/Tooltip
```

See the [MDX examples](https://grantha.dev/guides/writing-mdx#add-interactive-examples) for built-in components. Check the dependency list for other components before using `--skip-install`.
