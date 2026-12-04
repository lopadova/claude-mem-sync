import { describe, expect, test } from "bun:test";
import { buildCloneUrl, gitEnv, parseProtocol } from "../src/core/git";
import { RemoteConfigSchema } from "../src/types/config";

const remote = (o: object) => RemoteConfigSchema.parse({ repo: "o/r", ...o });

describe("buildCloneUrl", () => {
  test("defaults to https", () => {
    expect(buildCloneUrl(remote({}))).toBe("https://github.com/o/r.git");
  });
  test("ssh protocol", () => {
    expect(buildCloneUrl(remote({ protocol: "ssh" }))).toBe("git@github.com:o/r.git");
  });
  test("ssh with custom host", () => {
    expect(buildCloneUrl(remote({ type: "gitlab", host: "git.example.com", protocol: "ssh" }))).toBe(
      "git@git.example.com:o/r.git",
    );
  });
  test("ssh on bitbucket default host", () => {
    expect(buildCloneUrl(remote({ type: "bitbucket", protocol: "ssh" }))).toBe("git@bitbucket.org:o/r.git");
  });
});

describe("RemoteConfigSchema.protocol", () => {
  test("rejects unknown protocols", () => {
    expect(() => remote({ protocol: "git" })).toThrow();
  });
});

describe("parseProtocol", () => {
  test("accepts https/ssh case-insensitively", () => {
    expect(parseProtocol("SSH")).toBe("ssh");
    expect(parseProtocol(" https ")).toBe("https");
  });
  test("returns null for anything else", () => {
    expect(parseProtocol("sss")).toBeNull();
    expect(parseProtocol("")).toBeNull();
  });
});

describe("gitEnv", () => {
  test("interactive runs leave the environment untouched", () => {
    expect(gitEnv(true, {})).toBeUndefined();
  });
  test("non-interactive runs never prompt", () => {
    const env = gitEnv(false, { PATH: "/bin" })!;
    expect(env.PATH).toBe("/bin");
    expect(env.GIT_TERMINAL_PROMPT).toBe("0");
    expect(env.GIT_SSH_COMMAND).toBe("ssh -o BatchMode=yes");
  });
  test("a user-defined GIT_SSH_COMMAND is respected", () => {
    const env = gitEnv(false, { GIT_SSH_COMMAND: "ssh -i ~/.ssh/team" })!;
    expect(env.GIT_SSH_COMMAND).toBe("ssh -i ~/.ssh/team");
  });
});
