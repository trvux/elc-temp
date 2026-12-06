// @vitest-environment node
import { describe, expect, it } from "vitest";
import { judge, run, tableFromStream } from "../scripts/deploy-gate";
import { parseTable } from "../shared/lib/routing/table";

const TABLE = {
  version: "v7",
  redirects: [{ from: "/cu", to: "/moi" }],
  live: ["/dang-song", "/gi%E1%BB%9Bi-thi%E1%BB%87u"],
  gone: ["/da-xoa"],
};
const event = (body: unknown = TABLE) => `event: table\ndata: ${JSON.stringify(body)}\n\n`;
const table = () => {
  const parsed = parseTable(JSON.stringify(TABLE));
  if ("error" in parsed) throw new Error(parsed.error);
  return parsed.table;
};

describe("judge: a removed static page needs a redirect, a gone row or live content", () => {
  it("lets a page through when the table has it as a redirect, gone or live", () => {
    const verdict = judge(["/cu", "/da-xoa", "/dang-song"], table());
    expect(verdict.missing).toEqual([]);
    expect(verdict.covered).toEqual(["/cu", "/da-xoa", "/dang-song"]);
  });

  it("names a page the table does not know", () => {
    expect(judge(["/cu", "/mat-roi"], table()).missing).toEqual(["/mat-roi"]);
  });

  it("looks the page up by the router's key: encoding, NFC and a trailing slash do not matter", () => {
    const verdict = judge(["/giới-thiệu/", "/giói"], table());
    expect(verdict.covered).toEqual(["/giới-thiệu/"]);
    expect(verdict.missing).toEqual(["/giói"]);
  });

  it("only warns about a removed file of public/ (an image, a font): it is not a page", () => {
    const verdict = judge(["/images/a.JPG", "/logo/x.svg", "/fonts/f.woff2", "/mat-roi"], table());
    expect(verdict.assets).toEqual(["/images/a.JPG", "/logo/x.svg", "/fonts/f.woff2"]);
    expect(verdict.missing).toEqual(["/mat-roi"]);
  });

  it("still checks a removed .xml, .txt, .json or .md path: those can be pages or route handlers", () => {
    const gone = ["/sitemap.xml", "/llms.txt", "/api/x.json", "/a.md"];
    const verdict = judge(gone, table());
    expect(verdict.assets).toEqual([]);
    expect(verdict.missing).toEqual(gone);
  });

  it("does not block on a removed dynamic route: a table row cannot cover it", () => {
    const verdict = judge(["/api/x/[id]", "/mat-roi"], table());
    expect(verdict.dynamic).toEqual(["/api/x/[id]"]);
    expect(verdict.missing).toEqual(["/mat-roi"]);
  });
});

describe("tableFromStream: the first table event of /routing-stream", () => {
  it("reads it after comments, other events and a CRLF", () => {
    const stream = `: hello\n\nevent: ping\ndata: 1\n\n${event().replace(/\n/g, "\r\n")}${event({ ...TABLE, version: "v8" })}`;
    const result = tableFromStream(stream);
    expect("table" in result && result.table.version).toBe("v7");
  });

  it("joins data lines of one event", () => {
    const json = JSON.stringify(TABLE, null, 1).split("\n").map((line) => `data: ${line}`).join("\n");
    const result = tableFromStream(`event: table\n${json}\n\n`);
    expect("table" in result && result.table.version).toBe("v7");
  });

  it("is an error when there is no table event, the stream is empty, or the table is cut or wrong", () => {
    for (const text of ["", ": only a comment\n\n", `event: table\ndata: {"version":"v1"`, event({ version: 1 })]) {
      expect("error" in tableFromStream(text), JSON.stringify(text)).toBe(true);
    }
  });
});

describe("run: the command line", () => {
  const files: Record<string, string> = {
    "removed.txt": "/cu\n/mat-roi\n",
    "all-covered.txt": "/cu\n/da-xoa\n",
    "none.txt": "",
    "stream.txt": event(),
    "cut.txt": `event: table\ndata: {"vers`,
  };
  const read = (file: string) => {
    if (!(file in files)) throw new Error(`no file ${file}`);
    return files[file];
  };

  it("exits 1 and says which page and what to do", () => {
    const done = run(["--removed", "removed.txt", "--stream", "stream.txt"], read);
    expect(done.code).toBe(1);
    expect(done.out).toContain("/mat-roi");
    expect(done.out).not.toMatch(/MISSING.*\/cu\b/);
    expect(done.out).toMatch(/redirect|gone/);
  });

  it("exits 0 with a warning when only an image is removed, 1 when a page goes with it", () => {
    files["image.txt"] = "/images/a.jpg\n";
    files["both.txt"] = "/images/a.jpg\n/mat-roi\n";
    const image = run(["--removed", "image.txt", "--stream", "stream.txt"], read);
    expect(image.code).toBe(0);
    expect(image.out).toMatch(/asset removed.*\/images\/a\.jpg/);
    expect(run(["--removed", "both.txt", "--stream", "stream.txt"], read).code).toBe(1);
  });

  it("does not need the table for an image alone", () => {
    files["image.txt"] = "/images/a.jpg\n";
    expect(run(["--removed", "image.txt"], read).code).toBe(0);
  });

  it("exits 0 when every removed page is covered, and when none was removed", () => {
    expect(run(["--removed", "all-covered.txt", "--stream", "stream.txt"], read).code).toBe(0);
    expect(run(["--removed", "none.txt"], read).code).toBe(0);
  });

  it("exits 2, not 0, when the table cannot be read", () => {
    for (const stream of ["cut.txt", "missing.txt"]) {
      const done = run(["--removed", "removed.txt", "--stream", stream], read);
      expect(done.code, stream).toBe(2);
      expect(done.out).toMatch(/cannot read the routing table/i);
    }
    expect(run(["--removed", "removed.txt"], read).code).toBe(2);
  });

  it("in report mode never blocks, with or without the table", () => {
    const withTable = run(["--report", "--removed", "removed.txt", "--stream", "stream.txt"], read);
    expect(withTable.code).toBe(0);
    expect(withTable.out).toContain("/mat-roi");
    const without = run(["--report", "--removed", "removed.txt"], read);
    expect(without.code).toBe(0);
    expect(without.out).toContain("/cu");
    expect(without.out).toMatch(/not checked|could not be checked/i);
    expect(run(["--report", "--removed", "removed.txt", "--stream", "cut.txt"], read).code).toBe(0);
  });

  it("rejects a command line it does not know", () => {
    expect(run([], read).code).toBe(2);
    expect(run(["--removed"], read).code).toBe(2);
  });
});
