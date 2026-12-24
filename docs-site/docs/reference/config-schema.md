# Config Schema

## Global fields

| Field | Type | Default |
| --- | --- | --- |
| `devName` | string | required |
| `claudeMemDbPath` | string | `~/.claude-mem/claude-mem.db` |
| `evictionStrategy` | `hook` or `passive` | `passive` |
| `mergeCapPerProject` | number | `500` |
| `exportSchedule` | string: `day:HH:MM` (day is a weekday or `everyday`), `hourly`, or `hourly:MM` | `friday:16:00` |
| `exportMode` | `snapshot` or `delta` | `snapshot` |
| `autoDiscover` | boolean | `false` |
| `discoverTemplate` | object: `{ remote, export }` | none (copies the first enabled project) |

With `hourly` or `hourly:MM`, export runs every hour at that minute (default `:00`) and import runs 30 minutes later. Re-run `mem-sync schedule install` after changing the schedule. An invalid schedule is rejected when the config is loaded.

`exportMode` controls what each export writes; see [Export and import](../guides/export-import.md#what-an-export-contains).

`autoDiscover` and `discoverTemplate` register new projects automatically; see [Auto-discovering projects](../guides/export-import.md#auto-discovering-projects).

## Project fields

| Field | Type |
| --- | --- |
| `enabled` | boolean |
| `memProject` | string |
| `remote.type` | `github`, `gitlab`, or `bitbucket` |
| `remote.repo` | string |
| `remote.branch` | string |
| `remote.autoMerge` | boolean |
| `remote.host` | string (custom host for self-hosted GitLab/Bitbucket/GitHub Enterprise) |
| `remote.protocol` | `https` (default) or `ssh` |
| `export.types` | string array |
| `export.keywords` | string array |
| `export.tags` | string array |

## Cloning over SSH

Set `remote.protocol` to `ssh` to clone and push with your SSH keys instead of HTTPS credentials. The URL becomes `git@<host>:<owner>/<repo>.git`, with `<host>` taken from `remote.host` or the provider default.

```json
"remote": { "type": "github", "repo": "acme/team-memories", "protocol": "ssh" }
```

Scheduled runs have no terminal, so git runs with `GIT_TERMINAL_PROMPT=0` and `ssh -o BatchMode=yes`: a key that needs a passphrase fails fast and is logged instead of hanging. Use an SSH agent available to the scheduler, or a dedicated deploy key. A `GIT_SSH_COMMAND` you set yourself is always respected.

::: callout warning "Authoritative schema"
Use repository `config.schema.json` for automation.
:::
