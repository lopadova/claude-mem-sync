import { describe, expect, test } from "bun:test";
import {
  buildSystemdPath,
  generateSystemdService,
  generateSystemdTimer,
  getDefaultEntries,
  stripMemSyncCronLines,
  toOnCalendar,
} from "../src/core/scheduler";

describe("systemd units", () => {
  test("OnCalendar for weekly, daily and monthly", () => {
    expect(toOnCalendar({ dayOfWeek: 5, hour: 16, minute: 0 })).toBe("Fri *-*-* 16:00:00");
    expect(toOnCalendar({ dayOfWeek: null, hour: 9, minute: 5 })).toBe("*-*-* 09:05:00");
    expect(toOnCalendar({ dayOfMonth: 1, hour: 3, minute: 0, frequency: "monthly" })).toBe("*-*-01 03:00:00");
    expect(toOnCalendar({ dayOfMonth: 1, hour: 3, minute: 0, frequency: "biweekly" })).toBe("Sun *-*-* 03:00:00");
  });

  test("default entries render service + timer", () => {
    const [exp, imp] = getDefaultEntries("friday:16:00", "monthly");
    expect(generateSystemdTimer(exp)).toContain("OnCalendar=Fri *-*-* 16:00:00");
    expect(generateSystemdTimer(imp)).toContain("OnCalendar=Sat *-*-* 09:00:00");
    expect(generateSystemdTimer(exp)).toContain("Persistent=true");
    const svc = generateSystemdService(exp);
    expect(svc).toContain("ExecStart=/usr/bin/env mem-sync export --all");
    expect(svc).toContain("Type=oneshot");
  });
});

describe("systemd service hardening", () => {
  const [exp] = getDefaultEntries("friday:16:00", "monthly");

  test("uses the resolved absolute binary and an explicit PATH when given", () => {
    const svc = generateSystemdService(exp, {
      execPath: "/home/u/.bun/bin/mem-sync",
      pathEnv: "/home/u/.bun/bin:/usr/bin:/bin",
    });
    expect(svc).toContain("ExecStart=/home/u/.bun/bin/mem-sync export --all");
    expect(svc).toContain("Environment=PATH=/home/u/.bun/bin:/usr/bin:/bin");
    expect(svc).not.toContain("/usr/bin/env");
  });

  test("escapes % specifiers in paths", () => {
    const svc = generateSystemdService({ ...exp, logFile: "/home/u/100%/export.log" });
    expect(svc).toContain("StandardOutput=append:/home/u/100%%/export.log");
  });

  test("buildSystemdPath puts the bin and runtime dirs first, without duplicates", () => {
    expect(buildSystemdPath("/home/u/.bun/bin/mem-sync", "/home/u/.bun/bin/bun")).toBe(
      "/home/u/.bun/bin:/usr/local/bin:/usr/bin:/bin",
    );
    expect(buildSystemdPath(null, "/opt/node/bin/node")).toBe("/opt/node/bin:/usr/local/bin:/usr/bin:/bin");
  });
});

describe("stripMemSyncCronLines", () => {
  test("removes only mem-sync lines and reports how many", () => {
    const { kept, removed } = stripMemSyncCronLines(
      "0 1 * * * backup.sh\n0 16 * * 5 mem-sync export --all >> x 2>&1\n# claude-mem-sync-import\n",
    );
    expect(kept).toBe("0 1 * * * backup.sh");
    expect(removed).toBe(2);
  });
  test("empty crontab stays empty", () => {
    expect(stripMemSyncCronLines("")).toEqual({ kept: "", removed: 0 });
  });
});
