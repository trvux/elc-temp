// @vitest-environment node
import { execSync, spawnSync } from "node:child_process";
import { chmodSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

// scripts/deploy/gate.sh with fake gh, ssh and bun: no network, no server, no build.
const GATE = path.resolve(__dirname, "../scripts/deploy/gate.sh");
const bun = execSync("command -v bun", { encoding: "utf8", shell: "/bin/sh" }).trim();

const TABLE = {
  version: "v1",
  redirects: [{ from: "/cu", to: "/moi" }],
  live: ["/dang-song"],
  gone: ["/da-xoa"],
};
const STREAM = `: hi\n\nevent: table\ndata: ${JSON.stringify(TABLE)}\n\nevent: table\ndata: {}\n\n`;

let dir: string;
const put = (name: string, text: string, mode = 0o644) => {
  writeFileSync(path.join(dir, name), text);
  chmodSync(path.join(dir, name), mode);
};

beforeEach(() => {
  dir = mkdtempSync(path.join(tmpdir(), "elc-gate-"));
  mkdirSync(path.join(dir, "bin"));
  // gh: `run list` prints $PREV_RUN; `run download` writes $PREV_LIST (unless it is "FAIL") into -D dir.
  put(
    "bin/gh",
    `#!/bin/sh
case "$1 $2" in
  "run list") [ "$LIST_FAILS" = 1 ] && exit 1; printf '%s' "$PREV_RUN" ;;
  "run download")
    [ "$PREV_LIST" = FAIL ] && { echo "artifact expired" >&2; exit 1; }
    while [ $# -gt 0 ]; do [ "$1" = -D ] && out=$2; shift; done
    mkdir -p "$out"; printf '%s' "$PREV_LIST" > "$out/static-routes.txt" ;;
esac
`,
    0o755,
  );
  // ssh: prints the stream the "server" sends; the remote command is saved to check what is asked.
  put(
    "bin/ssh",
    `#!/bin/sh
for last; do :; done
printf '%s' "$last" > "$SSH_LOG"
printf '%s' "$*" > "$SSH_LOG.args"
[ -n "$SSH_STDERR" ] && echo "$SSH_STDERR" >&2
[ "$SSH_FAILS" = 1 ] && { echo "ssh: connection refused" >&2; exit 255; }
printf '%s' "$STREAM"
`,
    0o755,
  );
  // bun: the build's own list is "/a\\n/b\\n" (NEW_LIST); static-routes diff is a plain set difference.
  put(
    "bin/bun",
    `#!/bin/sh
case "$1" in
  scripts/static-routes.ts)
    printf '%s' "$NEW_LIST" > "$TMPDIR_GATE/new"
    grep -vxFf "$TMPDIR_GATE/new" "$3" || true ;;
  *) exec "${bun}" "$@" ;;
esac
`,
    0o755,
  );
});
afterEach(() => rmSync(dir, { recursive: true, force: true }));

function gate(args: string[], env: Record<string, string>) {
  const done = spawnSync("bash", [GATE, ...args], {
    cwd: path.resolve(__dirname, ".."),
    encoding: "utf8",
    env: {
      PATH: `${path.join(dir, "bin")}:${process.env.PATH}`,
      HOME: dir,
      TMPDIR_GATE: dir,
      SSH_LOG: path.join(dir, "ssh.log"),
      GITHUB_REPOSITORY: "o/r",
      NEW_LIST: "/\n/du-an\n",
      PREV_RUN: "123",
      PREV_LIST: "/\n/du-an\n/cu\n/mat-roi\n",
      STREAM,
      ...env,
    } as unknown as NodeJS.ProcessEnv,
  });
  let asked = "";
  try {
    asked = readFileSync(path.join(dir, "ssh.log"), "utf8");
  } catch {}
  let sshArgs = "";
  try {
    sshArgs = readFileSync(path.join(dir, "ssh.log.args"), "utf8");
  } catch {}
  return { code: done.status, out: done.stdout + done.stderr, asked, sshArgs };
}
const SERVER = { SSH_TARGET: "u@h" };

describe("scripts/deploy/gate.sh", () => {
  it("stops a deploy that loses a page the table does not know, and says which", () => {
    const done = gate([], SERVER);
    expect(done.code).toBe(1);
    expect(done.out).toContain("MISSING  /mat-roi");
    expect(done.out).not.toMatch(/MISSING\s+\/cu/);
  });

  it("does not stop for a removed image, and does not ask the server about it", () => {
    const done = gate([], { ...SERVER, PREV_LIST: "/\n/du-an\n/images/a.png\n", SSH_FAILS: "1" });
    expect(done.code).toBe(0);
    expect(done.out).toMatch(/asset removed/);
    expect(done.asked).toBe("");
  });

  it("asks ssh to fail fast and not to prompt, and keeps the host-key notice (the real IP) out of the log", () => {
    const done = gate([], { ...SERVER, SSH_STDERR: "Warning: Permanently added '203.0.113.9' (ED25519) to the list of known hosts." });
    expect(done.sshArgs).toContain("ConnectTimeout=10");
    expect(done.sshArgs).toContain("BatchMode=yes");
    expect(done.out).not.toContain("203.0.113.9");
  });

  it("passes when every lost page has a redirect, a gone row or live content", () => {
    expect(gate([], { ...SERVER, PREV_LIST: "/\n/du-an\n/cu\n/da-xoa\n/dang-song\n" }).code).toBe(0);
  });

  it("asks the server for the table with a time limit, on the loopback address only", () => {
    const done = gate([], SERVER);
    expect(done.asked).toMatch(/http:\/\/127\.0\.0\.1:8090\/routing-stream/);
    expect(done.asked).toMatch(/--max-time \d+/);
  });

  it("does not touch the server when no page is lost", () => {
    const done = gate([], { ...SERVER, PREV_LIST: "/\n", SSH_FAILS: "1" });
    expect(done.code).toBe(0);
    expect(done.asked).toBe("");
  });

  it("stops with a clear message when the table cannot be read", () => {
    const broken: Record<string, string>[] = [{ SSH_FAILS: "1" }, { STREAM: "" }, { STREAM: 'event: table\ndata: {"ver' }];
    for (const env of broken) {
      const done = gate([], { ...SERVER, ...env });
      expect(done.code, JSON.stringify(env)).toBe(2);
      expect(done.out).toMatch(/cannot read the routing table/i);
    }
  });

  it("stops when the last deploy's page list cannot be downloaded or listed", () => {
    expect(gate([], { ...SERVER, PREV_LIST: "FAIL" }).code).toBe(2);
    expect(gate([], { ...SERVER, LIST_FAILS: "1" }).code).toBe(2);
  });

  it("has nothing to compare with before the first successful deploy: lets it through, loudly", () => {
    const done = gate([], { ...SERVER, PREV_RUN: "" });
    expect(done.code).toBe(0);
    expect(done.out).toMatch(/no earlier successful deploy/i);
  });

  it("is an error to run without a way to read the table, unless it only reports", () => {
    expect(gate([], {}).code).toBe(2);
    const done = gate(["--report"], {});
    expect(done.code).toBe(0);
    expect(done.out).toContain("/mat-roi");
    expect(done.asked).toBe("");
  });

  it("in report mode never fails, whatever goes wrong", () => {
    const broken: Record<string, string>[] = [{ PREV_LIST: "FAIL" }, { LIST_FAILS: "1" }, { SSH_FAILS: "1" }, { STREAM: "" }];
    for (const env of broken) {
      expect(gate(["--report"], { ...SERVER, ...env }).code, JSON.stringify(env)).toBe(0);
    }
    expect(gate(["--report"], SERVER).out).toContain("MISSING  /mat-roi");
  });
});
