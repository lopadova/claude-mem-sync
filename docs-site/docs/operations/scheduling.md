# Scheduling

`mem-sync schedule install` registers three recurring jobs with your operating system: export, import (after export, so CI has time to merge) and maintenance. `mem-sync schedule remove` deletes them.

```bash
mem-sync schedule install
mem-sync schedule remove
```

The times come from `global.exportSchedule` and `global.maintenanceSchedule`. Re-run `schedule install` after you change them.

## Backends

| OS | Backend | Where |
| --- | --- | --- |
| Linux with a systemd user session | systemd user timers | `~/.config/systemd/user/claude-mem-sync-*.{service,timer}` |
| Linux without systemd | cron | your user crontab |
| macOS | launchd | `~/Library/LaunchAgents/com.claude-mem-sync-*.plist` |
| Windows | Task Scheduler | tasks named `claude-mem-sync-*` |

## Linux: systemd timers

On Linux, `schedule install` prefers systemd user timers whenever `systemctl --user` works, and falls back to cron otherwise.

- Timers use `Persistent=true`: a run missed while the machine was off (or WSL was stopped) runs at the next start.
- The units pin the mem-sync install that ran `schedule install` (absolute runtime + CLI script, never a `PATH` lookup) and a `PATH` that contains that runtime, because the systemd user manager does not load your shell profile.
- Existing mem-sync cron lines are removed during install, so jobs never run twice after switching from cron.
- Output is appended to `~/.claude-mem-sync/logs/{export,import,maintain}.log`.

Useful commands:

```bash
systemctl --user list-timers 'claude-mem-sync-*'
journalctl --user -u claude-mem-sync-export.service
```

::: callout tip "Run while logged out"
User timers only run while you have a session. Run `loginctl enable-linger $USER` once to keep them running when you are logged out.
:::

::: callout warning "SSH remotes"
Scheduled jobs cannot answer prompts. With `remote.protocol: "ssh"`, make an SSH agent available to the systemd user manager (`SSH_AUTH_SOCK`) or use a key without a passphrase; otherwise git fails fast and the error is logged.
:::
