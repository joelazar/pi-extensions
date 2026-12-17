# pi-extensions

My personal collection of extensions for the [pi coding agent](https://pi.dev). This is not a curated product, it is the pile of things I actually use every day, kept in one repo so `pi install` needs a single entry in my settings.

Extensions that turned out to be generally useful get their own repo and go up on [pi.dev/packages](https://pi.dev/packages) instead:

- [pi-tuicr](https://github.com/joelazar/pi-tuicr)
- [pi-lazygit](https://github.com/joelazar/pi-lazygit)
- [pi-copy-block](https://github.com/joelazar/pi-copy-block)

## Install

```bash
git clone https://github.com/joelazar/pi-extensions.git
cd pi-extensions
npm install
pi install "$PWD"
```

`npm install` matters: `web-tools` and `editor-enhancements` have real runtime dependencies, and pi does not install them for you when a package comes from a local path.

## What's in here

| Extension               | Trigger                                         | What it does                                                                                             |
| ----------------------- | ----------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| `anthropic-extra`       | provider `anthropic-extra`                      | A second Anthropic OAuth provider, so two Claude subscriptions can coexist                               |
| `ask-user`              | `ask_user` tool                                 | Lets the model ask a multiple-choice question and waits for the answer                                   |
| `commit`                | `/commit`, `/atomic-commit`, `ctrl+shift+c`/`a` | Writes commit messages that match the repo's existing style                                              |
| `editor-enhancements`   | editor, `@`, `alt+v`                            | Custom editor: `@` file picker, raw paste, cwd prompt history                                            |
| `export-md`             | `/export-md [path]`, `ctrl+shift+m`             | Renders the session to Markdown and opens it, or writes it to `path`                                     |
| `footer`                | TUI footer                                      | Two-line footer: cwd, model, context/cost, branch and diffstat incl. untracked files                     |
| `guardrails-classifier` | guardrails delegate                             | Lets `baseten/bison-1` via OpenRouter approve or block guardrails prompts; anything unsure still prompts |
| `pr-create`             | `/pr-create`                                    | Auto-fills title, body and Linear, then a review menu before `git pr`                                    |
| `redact`                | tool output, `!` output, requests               | Masks likely secrets before they reach the model context or session file; `/redact-stats` shows counts     |
| `rtk`                   | bash rewriting                                  | Rewrites bash calls through `rtk`, leaving piped commands as typed                                       |
| `scoped-skills`         | session start                                   | Loads skill dirs only for sessions under given dirs, set in `~/.pi/agent/scoped-skills.json`             |
| `session-recall`        | `session_search`, `session_query`               | Searches past sessions with `rg` and has the `fast` model answer questions about one                     |
| `session-name`          | auto, `/rename`                                 | Names the session after the first exchange; `/rename` redoes it                                          |
| `skill-autocomplete`    | `/skill:` anywhere                              | Skill menu mid-message (`/skill:` auto, `/x` + Tab) and expands mid-message skills                       |
| `skill-toggle`          | `/toggle-skills [name]`                         | Enables and disables skills from a picker, or flips one by name                                          |
| `split-fork`            | `/split-fork`                                   | Forks the current session into a new tab or split, carrying the history over                             |
| `subq`                  | classifier `subq/subq-snap-1.2`                 | SubQ Snap decision models for codemode `classify()`, listed from `/v1/models`; needs `SUBQ_API_KEY`      |
| `thinking-back`         | `alt+shift+t`                                   | Cycles the thinking level backwards, since the built-in binding only goes forward                        |
| `web-tools`             | `webfetch`, `websearch` tools                   | Web search and page fetching through Kagi, with markdown, text, html, and image output                   |

Some of these started as other people's code. `split-fork` comes from [mitsuhiko/agent-stuff](https://github.com/mitsuhiko/agent-stuff), `guardrails-classifier` from [aliou/pi-guardrails](https://github.com/aliou/pi-guardrails/blob/main/examples/delegates/classifier.ts), `editor-enhancements` from [w-winter/dot314](https://github.com/w-winter/dot314), `ask-user` from [khoi/pi](https://github.com/khoi/pi), `session-name` from [danielcherubini/pi-archimedes](https://github.com/danielcherubini/pi-archimedes), `session-recall` from [ogulcancelik/pi-extensions](https://github.com/ogulcancelik/pi-extensions), `redact` from [spences10/my-pi](https://github.com/spences10/my-pi/tree/main/packages/pi-redact) (MIT, see `extensions/redact/LICENSE.upstream`), and `anthropic-extra` started from an example in [pi-mono](https://github.com/earendil-works/pi-mono). Each one keeps a first-line `// Source:` permalink pinned to the upstream commit it was last synced with. `.agents/skills/upstream-sync/status.sh` lists the upstream commits since then, and the `upstream-sync` skill reviews them and proposes what to port.

## Layout

The repo is an npm workspace. Extensions with dependencies or tests of their own get a `package.json` under `extensions/<name>/`, and everything else is a bare `index.ts`. The root `package.json` globs `extensions/*/index.ts` and `extensions/*/src/index.ts` under its `pi` key, so a new extension loads without editing it. `extensions/shared/` holds code imported by more than one extension and is not an extension itself.

## Models

`commit`, `session-name`, `session-recall`, and `pr-create` pick their models from `~/.pi/agent/extension-models.json`. Each role is a fallback chain of `provider/id` entries, and `current` means the session's active model. Entries that are unknown or have no auth are skipped. If the file or a role is missing, the extensions use the current model.

```json
{
  "fast": ["anthropic-extra/claude-haiku-5-5", "current"],
  "smart": ["anthropic-extra/claude-opus-5-5", "anthropic/claude-opus-5-5"]
}
```

`fast` drives `commit`, `pr-create`, `session-name`, and `session-recall`; no extension uses `smart` right now. The file is read on every call, so edits apply without `/reload`.

```bash
npm run typecheck   # tsc across every workspace that has it
npm test            # node:test across every workspace that has it
```

## License

MIT
