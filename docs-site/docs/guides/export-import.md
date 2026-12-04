# Export and Import

## Motivazione

Export and import are explicit so developers control what leaves and enters their local memory database.

```mermaid
sequenceDiagram
  participant Dev as Developer CLI
  participant DB as claude-mem.db
  participant Repo as Shared repo
  participant CI as CI merge
  Dev->>DB: read filtered observations
  Dev->>Repo: push contribution
  CI->>Repo: merge and cap
  Dev->>Repo: pull merged/latest.json
  Dev->>DB: insert new observations
```

::: steps
1. **Preview:** `mem-sync preview --project my-app`
2. **Export:** `mem-sync export --project my-app`
3. **Wait for CI:** confirm `merged/my-app/latest.json`
4. **Import:** `mem-sync import --project my-app`
:::

::: callout tip "First rollout"
Use `remote.autoMerge: false` until filters and review policy are validated.
:::

## What an export contains

`global.exportMode` picks one of two behaviours:

| Mode | Writes | Skips the commit when |
| --- | --- | --- |
| `snapshot` (default) | every observation that matches your filters | the set is identical to your newest contribution file |
| `delta` | only observations in neither your newest contribution file nor `merged/<project>/latest.json` | nothing is new |

Either way, a scheduled export with nothing to share creates no file and no commit.

::: callout warning "Delta and passive eviction"
In passive eviction mode CI ranks observations partly by diffusion: how many developers export the same observation. With `delta`, nobody re-exports what is already merged, so diffusion no longer grows and eviction relies on type and recency. Keep `snapshot` if you rely on passive eviction; choose `delta` for the smallest files and commits.
:::

`mem-sync export --dry-run` and `mem-sync preview` show everything that matches your filters; they do not clone the store, so they do not apply this comparison.

## One checkout per store

Projects that share a store repo are exported together: one clone, one push (or one PR/MR listing every project) per store. Each project still gets its own commit.
