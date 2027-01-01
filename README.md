# @lstions/dsh-skill-mcp-panel

> **Name note:** this package is published under the scoped name
> `@lstions/dsh-skill-mcp-panel`. It is **not** the similarly named
> `dsh-skill-mcp-panel` published by another author — the scope keeps the two
> from being confused when both are installed.

A recursive, multi-root skill provider for the DeepSeek Harness (DSH), with
per-skill switches, duplicate-name reporting, MCP server management, and a
bilingual settings UI.

The package declares `dsh.bundle.patch`, so installing it also gives the
profile a composition layer: a bundle group with three components — the engine
(settings, HTTP channel, skill provider, MCP manager) plus a Skills page and an
MCP page. The page directory is dynamic: disabling a page component removes its
tab.

## The problem it solves

The built-in skill provider (`@deepseek-ai/dsh-skill-filesystem`) scans each
skill root **exactly one level deep**. In `discoverRoot()` a direct child
directory counts as a skill only when it contains `SKILL.md`; otherwise the file
is ignored and the directory is never opened. Its filesystem watcher is depth-1
for the same reason, so an edit below the first level never refreshes the catalog.

A categorised skill tree — the layout most skill collections actually use —
therefore contributes nothing at all:

```
~/.agents/skills/
├── creative/                  ← no SKILL.md, so the built-in provider stops here
│   ├── ascii-art/SKILL.md     ← never discovered
│   ├── pixel-art/SKILL.md     ← never discovered
│   └── ...
├── software-development/      ← never opened
│   └── ...
└── one-flat-skill/SKILL.md    ← the only kind the built-in provider can see
```

This plugin registers an **additional** provider on the same `skills` registry.
It walks each configured root to a configurable depth, so categorised trees are
discovered, and it registers from the host composition, which puts it in the
registry's global layer where every session (subagents and agent presets
included) can see what it finds.

It also de-duplicates by **file identity** rather than by path text. That
distinction is load-bearing on a real machine: `~/.agents/skills` is often a
symlink to `~/.hermes/skills`, and comparing paths would report every skill as a
duplicate of itself.

## Install

From the npm registry (the normal flow):

```sh
dsh plugin --profile web add @lstions/dsh-skill-mcp-panel@1.15.2
# then restart the profile
```

For development, a local checkout works the same way (the profile sees a
directory dependency):

```sh
dsh plugin --profile web add /absolute/path/to/dsh-plugins/skill-mcp-panel
```

That works because the launcher reconciles installed dependencies against
`dsh.profile.bundles`: **a dependency that declares a bundle is selected
automatically** (this is `reconcileProfilePlugins` in `dsh-app-boot`). A
dependency *without* a bundle patch is reported as a plain dependency and
contributes no rows — which is the trap this package used to fall into when its
manifest carried no `dsh.bundle`.

Verify what happened:

```sh
# the name should appear in dsh.profile.bundles, not only in dependencies
cat ~/.dsh/profiles/web/package.json
```

### Installing from a git URL

`dsh plugin add` forwards its arguments to pnpm, so any spec pnpm accepts works —
**except the ssh shorthand**, which the CLI misparses:

| Spec | Result |
|---|---|
| `@lstions/dsh-skill-mcp-panel@1.15.2` | from the registry — installs and auto-selects the bundle |
| `/abs/path` or `file:/abs/path` | local checkout, same behaviour |
| `https://github.com/<owner>/<repo>.git` | pnpm clones it; needs credentials/network |
| `git@github.com:<owner>/<repo>.git` | **broken in `dsh`** — see below |

With the ssh shorthand the argument is split on `@`, so the package is recorded
under a dependency literally named `git`, and the next boot fails with
`cannot resolve profile bundle "git"`. That is a `dsh` CLI bug, not a property of
this package — it reproduces with any repository. Use the HTTPS form or a local
path instead, and if you hit it, remove the bogus dependency:

```sh
dsh plugin --profile web remove git
```

### The default row carries neutral values

`cordis.patch.yml` inserts one row with **no roots configured**. Root paths are
site-specific, so they belong to the machine that mounts the plugin — set them
in the profile's own `cordis.patch.yml`, which is applied after every bundle
layer and therefore wins:

```yaml
# The bundle's row has id `skill-mcp-panel`. A patch REPLACES a row's whole
# config rather than merging, so restate every key.
- id: skill-mcp-panel
  config:
    providerName: nested-filesystem
    roots:
      - ~/.agents/skills   # or any categorised skill library
      - ~/.agents/skills                 # legacy root (symlink to ~/.hermes/skills)
      - ~/.dsh/skills
    maxDepth: 4
    rank: 300
    includeHidden: false
    includeFlatRootFiles: true
    watch: true
    watchDebounceMs: 250
    duplicatePolicy: first-wins
    writeAccess: same-origin
    skills: {}
    mcpServers: []
```

Runtime edits in **Settings → Plugins → Skills & MCP** need no restart and layer
over both.

### When a `lib/` change takes effect

Config and Settings-card changes are always live: they go through the settings
provider, not through module loading, so they need no restart.

Code is different. Node imports a module **once** and caches it for the life of
the process, so a plain re-mount would reuse the old module body. Whether new
code arrives without a restart depends on the profile's reload mode
(`dsh.profile.patchReload` in `package.json`, plus the `hmr` row):

- `patchReload: "live"` with the `hmr` row enabled — the default for the web
  profile, whose launcher supplies `profileContext`. Editing the profile patch, or
  a file below a linked package such as this one, triggers a recomposition that
  **re-imports** the plugin module: the fix is live without restarting the service.
  Verified on this machine by killing a mounted MCP child process and touching the
  profile patch — the plugin was re-instantiated and re-mounted the server.
- otherwise (headless/SDK/ACP bundles, or `hmr` disabled) — a composition edit
  reloads only the row's **config** and reuses the cached module callback. After
  changing `lib/`, restart the profile.

This is a deployment property, not a plugin one: there is no plugin-side way to
evict a module from Node's cache.

## Features

| Feature | What it does | Where |
|---|---|---|
| **Nested discovery** | Walks each root to `maxDepth`, so `<root>/<category>/<skill>/SKILL.md` is found | Provider |
| **Per-skill switches** | Turn a skill off so neither the model nor a user command can reach it | Management page |
| **Duplicate reporting** | Shows every contested name with its winner and all losers | Management page |
| **MCP management** | Lists servers from every layer; add, edit, remove, enable, disable | Management page |
| **Discovery settings** | Roots, depth, rank, duplicate policy, hidden/flat handling, watch | Management page |

## Settings UI

The plugin contributes its management page to the current Plugins page surfaces
and to the sidebar, while keeping the legacy settings slot for older hosts:

| Where the user goes | Slot | What it is |
|---|---|---|
| **Plugins → Skills & MCP tab** | `plugins.tab` | The same page as a tab in the Plugins page header. Since DSH 0.4.0 the host header names the tab, so the page renders a compact toolbar rather than repeating the title. |
| **Plugins → Installed → this plugin** | `plugins.detail.section` | The plugin's own detail section. Since DSH 0.4.0 the host no longer wraps this slot in a spacing container, so on the bundle page the section draws its own top divider and spacing. |
| **Sidebar → Skills & MCP** | `main` + `sidebar.panellist` | A full-width main panel with its own sidebar icon, controlled by `entryMode`. |
| **Settings → Plugins (legacy hosts)** | `settings.plugins.tab` | Kept for hosts up to 0.2.2-rc.2; DSH 0.3.0+ declares no such slot, so it stays dormant there. |

All surfaces render one component; it reads and writes through this plugin's **own HTTP
channel** (`/skill-mcp-panel/state`, `/skill-mcp-panel/apply`).

`plugins.detail.section` receives no `only` filter — it renders once on **every**
plugin's detail page — so the component checks the `subject` it is given and
returns nothing for anyone else's page:

| detail page | `subject` | rendered |
|---|---|---|
| a bundle (this plugin) | `{ kind: "bundle", pkg: { name } }` | yes |
| one of its rows | `{ kind: "row", pkg: { name }, row }` | yes |
| another bundle | `{ kind: "bundle", pkg: { name: other } }` | nothing |
| an official plugin | `{ kind: "item", id }` | nothing |

> **A note on where the ownership check lives.** It must be defined in the
> module's top-level scope, not inside `apply()`. The page component is declared
> at top level and closes over it; moving the helper inside `apply()` makes the
> reference resolve to nothing, and the failure is subtle: the module still
> activates, the Settings tab still works, and only the detail page goes blank —
> with `slot entry crashed in 'plugins.detail.section'` left in the browser
> console. `test/ui-page.mjs` renders the detail component directly so that class
> of failure is a red test rather than a blank page.

### What changed in DSH 0.1.7, and why the card is gone

An earlier version also shipped a settings card in `settings.plugin.item`, fed by
the `settingsScope` client service. **DSH 0.1.7 removed all three**: the slot, the
service, and the server-side `installSection` API the plugin registered with. The
consequences were not cosmetic and not loud:

- **The client half never activated.** `settingsScope` was listed in the bundle's
  `inject`, and a named service the host does not provide keeps the entry
  `pending` forever. The host reports only
  `1 entry did not activate — waiting for service: settingsScope`, and neither
  the card nor the page renders.
- **Every write was refused.** `installSection` no longer exists, so the
  registration threw inside `ctx.inject(['settings'], …)`. That kills only the
  child context, so the provider, the HTTP channel and the page all kept working
  while the settings path was dead — which looks exactly like "I can see the
  values but I cannot change any of them".
- **Fields were read-only by design.** The 0.1.7 service only edits fields whose
  schema declares `meta.volatile()`; without it a write fails with
  `Plugin entry "…" has no volatile fields`.

So this plugin now uses the 0.1.7 API throughout:

| Concern | 0.1.6 | 0.1.7 |
|---|---|---|
| Register for settings | `settings.installSection(ctx, ns, …)` | `settings.configure({ auto: false }, fiber)` |
| Editable fields | any schema field | each field needs `.volatile()` |
| Read a live value | `setSource` getter | `config.field.get()` (a volatile holder) |
| React to a write | `onChange` hook | `settings/document-updated` event |
| Client service | `settingsScope` | `remote.settings` |
| Per-plugin card slot | `settings.plugin.item` | **removed** — the tab is the surface |

The card's code has been deleted rather than left dormant: its slot does not
exist, so it could never render, and tested-but-unreachable code is how this
defect stayed hidden.

### The management page

The card's namespace-based data path is unavailable on a non-loopback page (see
below), so the page deliberately does not use it. It fetches
`GET /skill-mcp-panel/state` and posts `POST /skill-mcp-panel/apply`, which the
Host serves over whatever address the Web server is bound to. It has four
sections:

- **Skills** — a flat workbench (no category groups): health strip with status
  radiogroup (All / On / Off / Not applied) and alert chips, search across
  name/description/category/source/path with highlights, category and source
  filters, and a table of 50 rows by default with “Show more” for the rest.
  Rows carry a token-styled 18px selection checkbox (native input over the label
  hit target, with indeterminate select-all), an expandable detail row (path copy, root,
  category, provider/rank, invocation flags, conflict explanation), a status
  badge and one switch. Selection drives a bulk bar: “Turn off selected” asks
  for an accessible inline confirmation (never `window.confirm`), then sends one
  `skill.bulk` op; every single/bulk write leaves a notice with a one-level
  Undo.
- **Conflicts** (sub-view of Skills) — searchable cards with winner/loser paths,
  policy explanation, “Use this file” quick fix with a preview of the root move
  (confirmation, no silent reorder), and resolvable/unresolvable hints. The badge follows
  quick-fix eligibility: “Resolvable” only when “Use this file” is offered, “Policy change
  needed” when the duplicate policy is error, and “Cannot be changed here” otherwise.
- **Sources & settings** — a distinct settings mode opened from the header:
  health check (localized discovery errors, raw host message behind
  `<details>`, copy path), source directory draft editor (add/remove/reorder,
  inline validation, save failure keeps the draft, server-drift banner with
  Reload / Keep my changes, `beforeunload` guard), nine discovery fields
  (draft-then-commit inputs, immediate selects/checkboxes, Reset, advanced
  folded in `<details>`, no-op edits never write) and the page entry radiogroup.
- **MCP servers** — every server this **DSH composition** knows about: the ones
  this plugin declared, plus any `@deepseek-ai/dsh-mcp-client` row an outer
  Cordis layer inserted. Each row shows transport, target, the user's note, live
  phase, tool count and registered tool names (counted from the real tool
  registry, never inferred from configuration). Servers this plugin declared can be added, edited,
  removed and toggled; rows from an outer layer can be toggled, and a row
  the harness itself manages is shown read-only with the reason. Every enabled
  row — owned or outer — also gets **Re-register tools**, which reconnects it and
  republishes its tools without restarting the host.

  "Every layer" means **Cordis/DSH composition layers only** — bundle, profile,
  preset, session plugin. This section is deliberately scoped to the harness: it
  never reads another tool's MCP configuration, so servers defined for Codex
  (`~/.codex/config.toml`), Claude, or any other client do not appear here even
  when they run on the same machine. Add them here explicitly if DSH should use
  them; each product keeps its own MCP registry.

  **Add server** opens a connection form whose fields follow the transport:
  `stdio` asks for `command`, `args` (one per line), `env` (`KEY=VALUE` per line)
  and `cwd`; `streamable-http` asks for `url` and `headers` (`KEY: VALUE` per
  line). A declared server gets **Edit** (the same form, prefilled) and
  **Remove** in its expanded row. The name must be filled before the form is
  usable, because the host rejects a duplicate name and the name is what the
  operation addresses.

  **Import JSON** accepts the configuration document every other MCP client
  already uses, so an existing server can be pasted instead of retyped:

  ```json
  {
    "mcpServers": {
      "bing-search": { "command": "npx", "args": ["-y", "bing-cn-mcp"] }
    }
  }
  ```

  `mcpServers` (Claude Desktop, Claude Code, Cursor) and `servers` (VS Code
  `.vscode/mcp.json`) are both accepted, as is a bare name→server map. `stdio`
  (`command`, `args`, `env`, `cwd`) and `streamable-http` (`url`, `headers`) are
  supported, with `type: "http"` as an alias for `streamable-http`. **`sse` is
  refused**, because this host has no SSE transport and accepting it would only
  move the failure to connection time. `disabled: true` declares a server
  without connecting it.

  **One form, one server — no review step.** The document, the **name
  (required)** and the **note (optional)** sit in the same form. The name is
  what the `mcp__<name>__` tool prefix is built from, so it is mandatory and
  validated; a raw server object (`{ "command": "npx", "args": [...] }`) has no
  name at all, and one is never invented (`server-1`). The note is shown in the
  list and is how two similar servers stay distinguishable. Both live on the
  declaration and stay editable through **Edit**. Name and note describe ONE
  server: a document carrying several is refused with "import them one at a
  time" (the API's `entries` form still imports a reviewed list). The write is
  **one** settings write. A name this plugin already declares is never
  overwritten: it reports `unchanged`, and **Edit** is the way to change that
  server. A name owned by an outer layer is refused with the reason.

  **The command is checked before anything is saved.** A stdio server whose
  `command` is not on this host's PATH — or whose absolute path does not exist —
  is refused with the reason ("command \"npx\" was not found on PATH") instead of
  being persisted and failing later. That is the difference between "saved, no
  tools, no idea why" and a fixable error. A disabled declaration is exempt: it
  is not spawned now, so it may name a command installed later.

  **Credential templates.** A transport string may reference a host credential
  with ${credential:NAME} (stdio: command/args/env values/cwd; HTTP: url/headers
  values). The panel keeps the reference **verbatim** and turns the client's template
  expansion on by itself — asking for a second flag would be a trap, because the
  literal token would be sent to the server as the header value. Before anything is
  written, every reference is resolved against the host's credentials service, so
  an unconfigured ${credential:...} is refused with the name
  ("credential "X" is not configured") instead of leaving a server that can never
  connect; a host without a credentials provider is refused the same way. The
  reference is a pointer, not a secret, so it stays visible in the list; resolved
  values never enter the declaration or the state endpoint, and the client redacts
  them from diagnostics. A disabled declaration is exempt (it is not connected now).

  When a server does start but fails to connect, the result is
  `restart-required` and the detail carries the client's own `cause` chain
  (spawn failure, handshake error, closed connection), not just the wrapper
  sentence "initial connection or tool synchronization failed".

  Keys other clients add (`alwaysAllow`, `inputs`, …) are ignored, and a
  `${VAR}` placeholder is stored literally: this host expands only its own
  `${credential:NAME}` templates, and only for a row that enables template
  expansion. The fields that carry over are `command`, `args`, `env`, `cwd`,
  `url`, `headers`, `type`, `disabled`, plus `toolCallTimeoutMs`,
  `failOnStartupError` and `reconnect` when the document supplies them.

  Secrets are never round-tripped in the clear: the host masks a secret-looking
  value before sending it, and turns a submitted mask back into the stored value,
  so an untouched field keeps its secret.
- **Discovery settings** — roots, depth, rank, duplicate policy, hidden/flat
  handling, watch and debounce.

Two wording rules are load-bearing, and both are asserted by tests:

1. **`restart-required` is never worded as success.** A server that could not be
   mounted live says "saved — takes effect after the host restarts".
2. **A skill that could not actually be disabled is never shown as off.** When a
   nearer registry layer still serves the name, the row reads "hidden here, but
   still served by `<provider>`" with an explanation, rather than claiming the
   switch worked.

**Bilingual** throughout: `zh` and `en` dictionaries are merged into a single
registration per locale (the locale service rejects a second registration for a
locale a namespace already has), and every visible string — including
`aria-label`s and error copy — resolves through `t()`. The two dictionaries are
asserted to have identical key sets, and the page is asserted to render in
Chinese under the `zh` locale. The copy table lives in
[`docs/copy-zh-en.md`](docs/copy-zh-en.md).

### Editing configuration on the page

**Discovery settings** is editable, not a readout. Every field the `Config`
schema declares renders a real control — except `skills` and `mcpServers`, which
the per-skill switches and the MCP section own — and each carries a **Reset** that
writes `config.unset` so the composition row's value applies again:

| Field | Control | Writes |
|---|---|---|
| `roots` | textarea, one absolute path per line | `config.set` on blur |
| `maxDepth`, `rank`, `watchDebounceMs` | number input | `config.set` on blur/Enter |
| `duplicatePolicy`, `writeAccess` | select | `config.set` on change |
| `watch`, `includeHidden`, `includeFlatRootFiles` | checkbox | `config.set` on change |
| `providerName` | text input | `config.set` on blur/Enter |

Text and number fields hold a draft and commit on blur or Enter, so a
half-typed path is never persisted; a checkbox and a select commit immediately
because there is no partial value to protect. Reset per field writes
`config.unset`, and clearing `roots` entirely also unsets rather than pinning an
empty list.

The page states whether the host is writable. When `writable` is false every
control is **disabled with an explanation** rather than silently discarding an
edit.

### Why the card can appear empty over a non-loopback address

Reading the settings document is gated by DSH itself, not by this plugin:

```js
const persistence = ctx.remote.$host.isLoopback ? "host" : "memory";
```

`isLoopbackHostname` accepts only `localhost`, `[::1]` and `127/8`. Open the
harness at a LAN address such as `http://100.64.0.10:3080` and the client's
settings scope starts `unavailable`, so a namespace-backed card renders nothing
(`dsh-client-ui-settings/README.md` states this as intended: *"Non-loopback pages
get no durable settings"*).

That is why the **management page** exists and why it uses this plugin's own HTTP
routes: it works over any address the Web server is bound to. The
`--trusted-host` flag does not change this; it governs the `/api` browser-trust
fence, not the settings persistence gate.

## Skill enable/disable

Turning a skill off makes it invisible to both the model catalog and user
commands, **without touching any file**. Tests assert the `SKILL.md` md5, mtime
and size are unchanged.

### Why "off" means "win the name", not "stop publishing it"

A skill provider may only **add** candidates. It cannot withdraw a candidate
another provider published, and it cannot remove a file from a user's tree. The
registry merges layers as `[global, ...scope chain]` — a **nearer** layer wins a
duplicate name outright — and within one layer candidates sort by
`rank -> providerOrder -> localOrder`, first one wins.

So "off" publishes a candidate for the **same name** at rank 0 carrying
`invocation = { modelInvocable: false, userInvocable: false }`, and answers
`get()` with `undefined`. The name **stays in `ctx.skills.list()`** — that is the
correct shape, not a defect.

The obvious alternative — simply not publishing our candidate — was **measured
and rejected**. It *yields* the name: if another provider in the same layer also
offers it, that provider takes the slot and serves the skill the user just
switched off. `tests/verify/cases/f3competitor.mjs` pins this, and goes red if
anyone "simplifies" it back.

### What cannot be disabled

A nearer layer beats our rank outright, so a skill owned by a provider mounted in
an agent preset's **scope** cannot be suppressed from here. On a real machine the
presets mount `skill-filesystem` into their own scope and it scans depth 1, so
**the skills sitting directly under a root (10 of 135 here) are owned by that
nearer layer**, while the categorised ones (125) are ours to switch off.

Every outcome is therefore **read back** from the merged catalog rather than
assumed. A skill that is still served elsewhere is reported `effective: false`
with `shadowedBy` naming that provider, and the page says so.

### The invalidate is mandatory

`registerProvider` hands back a control handle. Its `invalidate()` **must** be
called after every toggle, or the registry serves its cached collection and the
switch appears to do nothing. A test drives consecutive reads and asserts the
verdict actually flips.

## MCP management

Each MCP server is one `@deepseek-ai/dsh-mcp-client` row. The plugin reports
servers from **every** layer — the ones it declares itself, and rows an outer
patch inserted — because a list that showed only its own would hide exactly the
servers a user most likely added by hand.

Live mounting was **measured**, not assumed: the module is obtained through
`ctx.loader.import('@deepseek-ai/dsh-mcp-client')` (the plugin cannot import that
package itself — pnpm only links declared dependencies, so a bare import fails
with `ERR_MODULE_NOT_FOUND`) and mounted with `ctx.plugin(module, config)`. Note
that `mcp-client` is a **namespace plugin with no default export**, so the module
object itself is passed.

Two honesty requirements, both tested:

- **`applied` is only reported after the mount settles *and* the expected tools
  are observed in the registry.** Anything less is `restart-required`. The client
  defaults `failOnStartupError` to `false`, under which a *failed* connection
  settles successfully with zero tools — so awaiting the fiber alone would report
  success for a server that never ran. Live mounts force that flag on (affecting
  only the in-memory instance; the persisted config keeps the user's value).
- **A tool-less server is not a failed server.** A server that legitimately
  exposes no tools is reported as connected, not as broken.
- **Re-registration is a reconnect, not a host restart.** `mcp.reregister` is
  the recovery action for a row that is present but shows zero tools: a
  connection that died, a client that exhausted its retry budget, or a
  generation swap that rolled back. A server this plugin owns is unmounted and
  mounted again; an outer row is restarted through **its own fiber**
  (`fiber.restart()`), which disposes and re-applies the plugin in memory with
  the same config — no composition file is rewritten. A row with no live fiber
  is refused with "restart the host instead", and a disabled row is never
  connected behind the user's back.

## Management HTTP channel

| Method | Path | Purpose |
|---|---|---|
| `GET` | `/skill-mcp-panel/state` | The whole state document, secrets masked. |
| `POST` | `/skill-mcp-panel/apply` | A batch of operations; returns per-op results **and** the new state. |

The paths sit **outside `/api`** deliberately: `/api` is the Typert gateway's RPC
surface, and claiming a path inside it would collide with that multiplexer.

Every write is fenced:

- **Revision fence.** The client echoes the revision it last read; a stale write
  is refused with **409** and the current state, and the page rebases and retries
  once. A stale revision is a concurrency guard, not a user error.
- **Same-origin + JSON.** A write must carry a matching `Origin` and an
  `application/json` content type. A cross-origin form post cannot set that
  content type without a preflight it will not pass.
- **`writeAccess`** may be tightened to `loopback` in configuration.

The MCP operations are `mcp.toggle`, `mcp.reregister`, `mcp.add`,
`mcp.configure`, `mcp.preview`, `mcp.import` and `mcp.remove`. `mcp.preview` (inspect without
writing) and `mcp.import` answer with **one result per server** in document
order; every other kind answers with one result.

The page sends a single operation per import — the document plus the name and
note:

```json
{
  "ops": [
    {
      "kind": "mcp.import",
      "json": "{ \"mcpServers\": { \"playwright\": { \"command\": \"npx\", \"args\": [\"@playwright/mcp@latest\", \"--headless\"] } } }",
      "name": "playwright",
      "note": "headless browser"
    }
  ]
}
```

`mcp.preview` and the document form of `mcp.import` take the raw text under
`json` or an already-parsed map under `servers`. A script that already holds a
reviewed list can still send `entries`
(`[{ serverName, note, config, enabled }]`). A name is required in that form and
a nameless entry is refused rather than given a generated name; `note` is
optional and bounded to 200 characters. The stdio `command` is resolved against
the host PATH before anything is written.

### Security — stated plainly

These endpoints are **not authenticated**. They are served to anything that can
reach the port, exactly like the rest of the Web surface. The fence stops
cross-site browser writes; it does not stop a direct network client. Treat the
bind address as the security boundary: keep the harness on loopback unless you
trust every host that can reach it.

Secrets are **never** returned in the clear. The contract's `maskDict` is
**shallow**, which left tokens nested inside a server's `env`/`headers` visible
over the wire, so `lib/state.js` walks the whole structure with `maskSecret`'s
lexicon. Submitting a mask back **preserves the stored value** rather than
overwriting a live secret with the mask.

## Configuration

All fields are optional. Any invalid value throws at mount, naming the field.

| Field | Default | Meaning |
|---|---|---|
| `providerName` | `nested-filesystem` | Name this provider registers in the `skills` registry. |
| `roots` | `[]` | Absolute skill roots. A string is accepted as a one-item list. |
| `maxDepth` | `4` | Category levels to descend below each root. |
| `rank` | `300` | Precedence **within its layer**; lower wins. The built-in roots use 400/500. |
| `includeHidden` | `false` | Descend into dot-directories such as `.archive`. |
| `includeFlatRootFiles` | `true` | Also read skills written as `<root>/*.md`. |
| `watch` | `true` | Watch each root and refresh the catalog on edits. |
| `watchDebounceMs` | `250` | Debounce before a change refreshes the catalog. |
| `duplicatePolicy` | `first-wins` | `first-wins` keeps the first root's file; `error` withholds the name entirely. |
| `skills` | `{}` | Per-skill switches, written by the management page. |
| `mcpServers` | `[]` | MCP servers this plugin declares and owns; each entry is `{ serverName, config, enabled, note? }`, where `note` is the user's own list remark and never reaches the MCP client. |
| `writeAccess` | `same-origin` | `same-origin` or the stricter `loopback`. |

## Where this row belongs

Keep this row in the **host composition** (the profile patch layer). `skills` is
a host + per-scope layered registry: registering from the host puts the provider
in the **global** layer, visible to every session. Registering it inside an agent
preset would make it visible only to sessions on that preset.

## Behaviour notes

- With **no roots**, the row mounts and contributes nothing. It logs one warning
  rather than failing, so a freshly installed bundle is inert but not broken.
- **A directory containing `SKILL.md` is a skill and is not descended into**, so
  a skill's own `references/` or `scripts/` subdirectories never become skills.
- **Duplicate resolution is per layer.** Within the layer this provider registers
  in, `rank -> providerOrder -> localOrder` decides; across layers the nearer one
  wins, whatever the ranks say.
- **The `error` policy withholds a name**, so a caller never acts on the wrong
  instructions — at the cost of the skill being unavailable rather than
  arbitrary.
- **Roots that do not exist** are reported per-root (`exists: false`) instead of
  failing the whole scan.

## Layout

Inside the plugin package (this folder):

```
package.json        the package MANIFEST: dsh.bundle.patch + dsh.client + scripts
cordis.patch.yml    the BUNDLE LAYER: inserts this plugin's row (neutral defaults)
src/client/         modular browser source: index/runtime, api/, store/, i18n/,
                    components/, styles/ (bundled into lib/client.js)
lib/index.js        host entry: wiring only (config, discovery, watch, state, apply split below)
lib/config.js       config schema, volatile-holder unwrapping, live ConfigStore
lib/provider.js     recursive multi-root discovery snapshot + registry projection
lib/watcher.js      root watcher: bounded debounce, missing-root retry, re-watch
lib/toggle.js       suppression mechanics + read-back verdicts
lib/state.js        the state document: skills, conflicts, roots, masking
lib/http.js         the two management endpoints and their write gate
lib/operations.js   apply-op handlers (skill toggle/bulk, config) + dispatch
lib/mcp-manager.js  MCP declarations, live mounts, tool snapshots, apply handlers
lib/mcp.js          MCP public facade (re-exports manager/format/import)
lib/mcp-format.js   pure MCP validation, URL redaction, masking helpers
lib/mcp-import.js   pasted MCP document parsing
lib/mask.js         shared deep secret masking
lib/concurrency.js  shared serial queue / timeout primitives
lib/contract.js     frozen wire contract shared by host, browser build and tests
lib/pages.js        page directory registry (skills/mcp + future pages)
lib/bundle.js       bundle group wrapper (engine + page components)
lib/pages/          page component rows (skills.js, mcp.js)
lib/client.js       BUILT browser bundle (generated from src/client/**; committed)
locale/*.json       display title/description for the Plugins list (en + zh)
icon.svg            the plugin icon shown in the Plugins list
docs/               requirements, UX notes, zh/en copy table, design docs, acceptance
scripts/            build-client.mjs (esbuild -> lib/client.js) + freshness check
tests/verify/       the independent adversarial acceptance suite
```

The parent folder is a **development** container, not part of the published package:

```
dsh-plugins/
├── skill-mcp-panel/     this plugin  (own repository)
├── loop-guard/          another plugin project (own repository, own package)
├── web-password-auth/   another plugin project (own repository, own package)
└── skills/              the local SKILL LIBRARY (see docs/skills-layout.md)
```

Only this folder is installed into a profile, and only the paths in `files` are
published. Sibling projects and `skills/` are separate content with separate
versioning; the plugin never reads them as code. Pointing a profile at
`../skills` is a machine-local configuration choice
(`~/.dsh/profiles/web/cordis.patch.yml`).

`lib/client.js` is a **built artifact**: the browser source lives under
`src/client/**` and `scripts/build-client.mjs` bundles it with esbuild (a
devDependency, `esbuild@0.28.2`; the script locks that exact version — when
`node_modules` is absent it looks for `esbuild@0.28.2` in a DSH checkout's
`.pnpm` store (a sibling/workspace-parent `deepseek-harness`, or `DSH_CHECKOUT`
when set; an explicit `DSH_ESBUILD` path also works) and rejects a different
esbuild version) into the same self-contained CJS factory format,
`window.__ModuleLoader__.load({ id, factory })`. The generated file is committed,
so CI, publishing and consumers need no build tool; after editing
`src/client/**` run `npm run build:client`, and `npm run check:client` rebuilds
in memory and fails if `lib/client.js` is stale. **Its `id` must equal the package
name** — the browser module table keys on it. The factory requires only `react`
from the platform seed, has no static import or relative `require`, and injects
one `<style>` tag (updated in place on hot reload) built from
`src/client/styles/client.css` using host tokens only. UI text comes from the
locale dictionaries.

At build time `src/client/**` may import relative modules and `lib/contract.js`;
esbuild inlines both into the bundle, so the runtime format stays self-contained
(the browser module system resolves package specifiers, not relative paths).
Copy lives in `src/client/i18n/page.en.js` / `page.zh.js` plus the legacy card
dictionaries, mirrored in `docs/copy-zh-en.md`; `test/i18n-keys.mjs`,
`test/ui-page.mjs` and `test/build-check.mjs` keep them and the built artifact in
sync. Do not hand-edit `lib/client.js`.

`dsh.client.inject` lists the client packages that must be registered **before**
this bundle (the module graph loads a row's declared inject entries first), hence
`@deepseek-ai/dsh-client-locale` alongside `@deepseek-ai/dsh-client-ui-settings`:
the page renders every string through `ctx.locale`. The client entry still
injects only `['slots', 'locale']` and registers five slots: `plugins.tab`,
`settings.plugins.tab` (legacy hosts), `plugins.detail.section` (ownership-checked
for bundle/row subjects), keyed `main` (`skill-mcp-panel`), and the dynamic
`sidebar.panellist` row toggled by the configured entry location.

### Browser UI structure

- **Workbench chrome (two-row toolbar)**: `<header data-skn-chrome>` replaces
  the five stacked bands. **Row 1 (44px, `data-skn-nav-band`)**: `h1` (visible on
  the panel surface, 17px, never truncated; sr-only on tab/detail/settings and
  hidden below an 860px container), 1px dividers, host page-directory tabs
  (`role=tab`, roving arrow/Home/End, `aria-controls`/`aria-labelledby`,
  `tabIndex=0` panels), the Skills sub-nav (`<nav aria-label="技能子视图 / Skills
  views">`, skill list + conflicts with count badge, `aria-current`), the
  compact status radiogroup (all/enabled/disabled/ineffective with scope
  counts, single Tab stop, arrow/Home/End; visible “Not applied” with
  aria-label “Off — not applied”; Row 1 on wide containers, Row 3 below 640px),
  and the actions (`#skn-settings-trigger` with unsaved dot + `Refresh`; labels
  collapse to icon buttons below 700px, 44×44 on coarse pointers).
  The subtitle is removed visually but kept for screen readers
  (`#skn-page-subtitle` + `aria-describedby`).
- **Tool band (Row 2, `data-skn-tool-band`)**: context driven. Skills list:
  one attention button (`data-skn-alert-button`, hidden at zero; `aria-haspopup=
  "menu"`, opens the non-modal `#skn-alerts-popover` menu listing unreadable
  skill files, other discovery errors, missing roots and ineffective rows —
  conflicts are not duplicated, MCP inventory errors are excluded; Esc/outside
  click closes and returns focus), clear-filters (before search), search
  (`#skn-skills-search`, flex), category/source selects, compact select-all and
  the narrow-screen filter button; below 640px a 3-row grid keeps attention +
  search + filter button on Row 2 and the horizontally scrollable status group +
  compact select-all + filter button on Row 3, with the category/source/clear
  inline non-modal panel (`#skn-filters-panel`, Esc closes and restores focus;
  clear buttons carry an explicit `aria-label`).
  Conflicts: search (`#skn-conflicts-search`) + filtered total. MCP: search
  (`#skn-mcp-search`) + MCP status radiogroup + server count. Settings mode
  renders only Row 1 (back + `h2 来源与设置` + Refresh).
  Rows are separated by 8px, tool band to table by 12px, and the chrome is
  theme-token only (light/dark).
- **Skills**: flat table with 50-row pagination, search with multi-term AND
  scoring and `<mark>` highlights on both the skill name and description,
  category/source filters, select-all across the whole filtered scope
  (including unrendered rows), per-row detail expansion, bulk confirm + undo,
  and notices (`role=status/alert`, technical detail in `<details>` only for
  failures/warnings, Undo). Row/header/compact checkboxes are custom 18×18 token
  boxes (5px radius, brand fill, currentColor tick/bar) drawn over the native
  input, which covers the full 28px/44px hit label; bulk partial failures omit
  the generic “Not saved” sentence and keep the raw host detail in Technical details.
- **Conflicts**: searchable cards with winner/loser paths, root order, policy
  explanation, resolvable/unresolvable / cross-provider hints, copy actions,
  “Use this file” preview (move to top + affected names + confirm/cancel, Esc
  restores focus), undoable root move, and “Open Sources & settings” deep link.
- **MCP**: server search/status filter, per-row derived state (connected,
  connecting, failed, disconnected/not-connected, disabled, connected-with-no-
  tools), localized phase labels, `lastError` diagnostic rendering, two-step inline
  delete confirmation (no `window.confirm`), and one-step add/edit/import forms
  that stay open with an inline error and focus on refusal/HTTP errors while
  preserving typed input. Editing preserves `toolCallTimeoutMs`,
  `failOnStartupError`, `reconnect` and `expandTemplates`; imports forward the raw
  JSON verbatim. Tool lists keep a 300px scroll container, show a filter above 10
  tools, and render progressively (20 initial, +40 per show-more) above 20 while
  keeping `mcp.tools.count` as the main label and appending `mcp.tools.showing`.
- **Sources & settings**: health check, source-directory draft editor (save
  failure keeps the draft; external root changes show a Reload / Keep banner),
  nine discovery fields — `roots` moved out into the source editor — with
  draft-then-commit text/number inputs (client validation, Enter/blur commit,
  Escape revert), immediate selects/checkboxes, per-field Restore default,
  advanced fields folded in `<details>`, and read-only disabling of every write
  control (including source editing and conflict quick fix).
- **Data layer**: same-origin `GET /skill-mcp-panel/state` and
  `POST /skill-mcp-panel/apply`; revision fence with exactly one 409 retry,
  serialized write queue per-target pending states, stale-read protection with
  request sequence + `AbortController`, no optimistic writes, and no polling —
  manual Refresh plus quiet focus/visibility refresh only after 10s with no write
  or open form. UI preferences persist in sessionStorage and degrade silently
  when unavailable. Optional host fields (`lastError`, `detailCode`,
  `detailParams`) are read defensively; hyphenated `detailCode` values are mapped
  to camelCase locale keys with raw `detail` always kept as the fallback.
- **Accessibility/robustness**: host-token styling with light/dark support,
  container-query breakpoints (≥721 / ≤720 / ≤500 / ≤480 and coarse pointer), one
  inline live feedback region, checkbox `role=switch` controls with a host-style
  visual wrapper, focus-visible rings, reduced-motion handling, class error
  boundaries at page and content level, unknown-page/empty/read-only/skeleton
  states, and a single injected style tag.

## Tests

```sh
npm test                              # all suites, non-zero on any failure
npm run build:client                  # rebuild lib/client.js from src/client/** (esbuild)
npm run check:client                  # fail when committed lib/client.js is stale
node test/run.js                      # provider: discovery, dedupe, policy, config
node test/watch.mjs                   # watcher invalidation and re-watch
node test/client.mjs                  # client bundle contract: inject, 5 slots, single style, format
node test/build-check.mjs             # src/client/** and lib/client.js are in sync
node test/ui-page.mjs                 # management page: skills workbench, bulk/undo, conflicts, settings, MCP regression, i18n
node test/selectors.mjs               # pure helpers: skills/conflict/settings/health selectors, MCP status, detailCode mapping
node test/panel-api.mjs               # revision fence, single 409 retry, error envelope
node test/i18n-keys.mjs               # zh/en parity, placeholders, referenced keys, copy-doc count
node test/namespace-check.mjs         # namespace against the REAL settings provider
node test/realtree.mjs [root ...]     # report what the real tree yields

# Host half (real `SkillRegistry`, real HTTP server, real skill tree)
node test/host-toggle.mjs             # suppression mechanics, read-back verdicts
node test/host-state.mjs              # skills, conflicts, roots, masking, cache
node test/host-http.mjs               # the wire contract: origin gate, status codes
node test/host-live.mjs               # toggle end to end + real-tree scale and P95

# MCP (real Cordis tree, real MCP stdio server)
node test/mcp-inventory.mjs           # discovery, masking, validation, status mapping, JSON import
node test/mcp-live.mjs                # mount, tool registration, dispose, dead servers, JSON import

# Browser E2E against a sandbox instance (when .sandbox is available)
node test/e2e/run.mjs --mode sandbox --case smoke --out .sandbox/reports/e2e/smoke
```

`npm test` also runs the independent adversarial suite in `tests/verify`, which
carries its own mutation proofs. It reports `BLOCKED` separately from `FAIL` and
names any `SKIPPED` suite loudly, because a suite that self-skips has verified
nothing and must never read as green.

The `host-*` suites boot the **real** `@deepseek-ai/dsh-skill` registry rather
than a stub, because the behaviours under test — layer priority, the
`rank -> providerOrder -> localOrder` tie-break, the collect cache — are the
registry's, not this plugin's beliefs about them. They include the decisive
"same-layer competitor" case that distinguishes winning the name from yielding
it, and an end-to-end suite that drives a toggle through the real HTTP endpoint
and reads the result back out of the live catalog.

`test/mcp-live.mjs` mounts `@deepseek-ai/dsh-mcp-client` for real against a real
MCP stdio server process, and asserts the tool appears in the registry and
disappears on dispose. It also pins the honesty requirement: a server whose
command does not exist must report `restart-required`, never `applied`. The JSON
import is exercised on the same real path: a pasted document mounts a real child
process, registers its tool, and leaves a `disabled: true` sibling unstarted.

`test/namespace-check.mjs` boots the deployment's actual
`@deepseek-ai/dsh-settings-file` provider, so it proves `installSection`
succeeds for real rather than against a stub. Point `DSH_PROFILE_DIR` at another
profile if needed. It locates the package through the profile and then the pnpm
content store, so it does not silently self-skip when a profile symlink dangles —
a skip there once made "9/9 passed" a green that never executed.

`test/ui-page.mjs` loads the real browser bundle under a minimal React harness
(deps-aware effects with cleanup, class error boundaries, `useSyncExternalStore`),
a fetch double, fake document/window focus tracking and a locale double. It
drives the new workbench as a user would — health counts and status radios
(arrow keys, aria-labels), multi-term search with highlights, filters, 50-row
pagination, selection and select-all beyond rendered rows, bulk confirm / Esc /
undo and result variants (partial, ineffective, refused, unknown), single-toggle
notices and undo, 409 retry, conflict preview / move / undo / policy-error /
unresolvable, settings mode, health-panel raw details, the source draft
editor (validation, save, failure retry, drift banner, beforeunload guard), the
nine config fields (no-op blur, invalid values, Enter/Escape, Reset, entry mode),
read-only disabling, MCP add/import/edit/remove/re-register/tool progressive
rendering/detailCode, detail surfaces, load/refresh failure and retry, and both
dictionaries under a locale switch. It also keeps the load-bearing N3 check: the
page renders and still writes with **no usable settings scope**, which is what a
non-loopback page gets.

`test/client.mjs` asserts the bundle **contract** that decides whether the client
half activates at all: the `inject` list names no service the host lacks (a
pending inject silently unactivates the whole entry), the five expected slots are
claimed (`plugins.tab`, `plugins.detail.section`, legacy `settings.plugins.tab`,
keyed `main` and `sidebar.panellist`), the bundle id equals the package name, the
bundle stays a self-contained CJS factory requiring only `react` with no static
import or relative `require`, and exactly one scoped style tag carrying the
required theme tokens is injected.

`test/namespace-check.mjs` asserts the settings **integration** against the real
`@deepseek-ai/dsh-settings`: that the API this plugin calls still exists, and that
**every** `Config` field declares `meta.volatile` — the property whose absence
makes every write fail with `has no volatile fields`. It is mutation-checked:
removing one `.volatile()` turns it red.

## Requirements

Node.js ≥ 20.13 for `fs.watch(..., { recursive: true })`, plus
`@deepseek-ai/schemastery` for the settings schema.

## Versioning

Releases are semver and every released version has a `vX.Y.Z` git tag pointing at
the exact commit; [CHANGELOG.md](CHANGELOG.md) records what changed.

**Referenceable versions start at `1.4.0`; the current version is `1.15.2`.**
Before `1.4.0`, this repository published some version numbers twice with
different content:

| version | commits | what differed |
|---|---|---|
| `1.3.0` | `2aa18f3`, `48cc721` | 426 lines, and the plugin-detail registration went from 0 to 4 — the second commit is what fixed the blank detail page |
| `1.2.0` | `8078ad3`, `1735ed1` | `49ded37` renamed the package and moved it to the repo root without a major bump |

So `1.3.0` could not identify its content: the version that showed a blank page
and the version that fixed it carried the same number. That history is kept
as-is rather than retagged — tagging an ambiguous version would turn the
ambiguity into an "official release".

`test/version-check.mjs` keeps this from recurring:

- the `package.json` version is valid semver and appears as a `## [X.Y.Z]`
  section in the CHANGELOG, newest first;
- **no version appears as a release section twice** — the direct regression test;
- the README and `lib/` carry no hard-coded package version, so the number has
  exactly one source;
- the history table above still shows *both* rows for the duplicated versions.
  That duplication is deliberate forensic evidence, so the check distinguishes
  it from a real double release: duplicates are allowed in the history table and
  forbidden in the release sections.

When bumping: pick the level by what the change does to an installer — breaking
install path or package name is major, a new surface or behaviour is minor, a fix
is patch — then add the CHANGELOG section and tag the commit.

## DSH version compatibility

DSH refuses to **install or enable** a plugin whose declared DSH requirements
reject the running version. The Plugin Manager lists it as 异常 / *incompatible*
and says running it "may cause crashes or data loss" — which reads like a code
break but is often only how the range was written.

The check is `evaluatePluginCompatibility` in `@deepseek-ai/dsh-app-boot`. A
plugin's own `engines.dsh` range decides alone; otherwise every peer named
`@deepseek-ai/dsh` or `@deepseek-ai/dsh-*` is tested. Ranges are evaluated with
`semver.satisfies(runtime, range, { includePrerelease: true })`.

### Why `^0.1.7-alpha.1` broke on DSH 0.2.0

A caret range on a `0.x` version pins the **minor** version — `^0.1.7-alpha.1`
means `>=0.1.7-alpha.1 <0.2.0`. So it can never accept `0.2.0-rc.1`, and the
plugin was flagged incompatible on an upgrade where **every API it uses was
still present and unchanged**.

This plugin therefore declares an explicit `engines.dsh`:

```json
"engines.dsh": ">=0.1.7-alpha.1 <0.3.0-0 || >=0.3.0-alpha.1 <0.3.1-0 || >=0.4.0-alpha.1 <0.5.0-0"
```

`0.1.7` is the floor because 0.1.6 and earlier use the removed `installSection`
API. The ceilings are the **verified** 0.3.0 and 0.4.0 lines, not every
0.3.x or 0.5.x release: 0.3.1 (the gap between the 0.3.0 and 0.4.0 lines) and
0.5.0 and later stay refused until they are checked. Both ends are deliberate —
a range wider than what was actually tested is worse than no range, because it
converts a clear refusal into a crash.

The optional `@deepseek-ai/dsh-settings` peer is documented separately for pnpm
(`>=0.1.7-alpha.1 <0.5.0-0`); the compatibility verdict uses `engines.dsh`.

| DSH | accepted | why |
|---|---|---|
| ≤ 0.1.6 | no | `installSection` was the only registration path there; removed in 0.1.7 |
| 0.1.7 (alpha / rc) | yes | verified against the real packages |
| 0.2.0-rc.1 | yes | every API re-checked against the 0.2.0 sources |
| 0.2.2-rc.1 / 0.2.2 | yes | settings, skills, and web-server routes re-checked |
| 0.3.0-alpha.1 | yes | install, skill switches, a live MCP mount, and both page surfaces verified on a deployment |
| 0.3.0-rc.1 / 0.3.0 | yes | same 0.3.0 range; accepted without a separate deployment run |
| 0.3.1 | no | gap between the 0.3.0 and 0.4.0 lines; not verified |
| 0.4.0-alpha.1 | yes | plugin page UI re-checked: tab, detail section, sidebar panel, MCP inventory and HTTP routes verified on the source checkout |
| 0.4.1-alpha.2 | yes | Cordis 4.3.1-alpha.3 function-plugin return semantics re-checked: `apply()` returns nothing; other APIs unchanged |
| ≥ 0.5.0 | no | not yet verified |

### Verifying on a new DSH

`test/compat-check.mjs` calls the deployment's **own**
`evaluatePluginCompatibility` — not a reimplementation — so it follows the real
rule if that rule changes. It asserts the accepted and rejected version lists
above, and separately rejects a caret range on a `0.x` peer, which is the exact
mistake that caused this outage.

```sh
node test/compat-check.mjs
```

Adding support for a new DSH means verifying the APIs actually work there and
then adding the version to `SUPPORTED`; the test fails if the range and the
verified list disagree.

## License

[MIT + NO CLAUDE](./LICENSE) — standard MIT with an additional clause prohibiting use by or for Claude or Anthropic. See [LICENSE](./LICENSE).