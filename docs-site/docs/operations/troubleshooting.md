# Troubleshooting

::: collapsible "Config not found"
Run `mem-sync init`.
:::

::: collapsible "No observations match filters"
Run `mem-sync preview --project <name>` and inspect `types`, `keywords`, and `tags`.
:::

::: collapsible "No changes since your last export"
Not an error. The matching observations equal your newest contribution file, so no file and no commit were created. See `exportMode` in [Export and import](../guides/export-import.md).
:::

::: collapsible "SSH export fails (publickey or host key)"
Check `remote.protocol: "ssh"` and that `ssh -T git@<host>` works for the same user. Scheduled jobs cannot answer prompts: the host key must be in `~/.ssh/known_hosts`, and the key must be in an agent visible to the scheduler or have no passphrase.
:::

::: collapsible "systemd timers do not run"
Inspect `systemctl --user list-timers 'claude-mem-sync-*'` and `journalctl --user -u claude-mem-sync-export.service`. Run `loginctl enable-linger $USER` so timers run while logged out, and re-run `mem-sync schedule install` after moving or reinstalling mem-sync. See [Scheduling](scheduling.md).
:::

::: collapsible "Invalid schedule format"
`global.exportSchedule` must be `day:HH:MM` (weekday or `everyday`), `hourly`, or `hourly:MM`.
:::

::: collapsible "Hook not tracking accesses"
Confirm the Claude Code plugin is enabled and memory search tools are being used.
:::

::: collapsible "External API disabled"
Set both `distillation.enabled` and `distillation.allowExternalApi` to true only after approval.
:::

```bash
mem-sync status
mem-sync preview --project my-app
mem-sync dashboard
```
