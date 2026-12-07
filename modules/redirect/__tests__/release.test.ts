// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/shared/lib/go-api", () => ({
  authHeaders: async () => ({ Authorization: "Bearer t" }),
}));

import { actorLabel, describeChange, pendingActive } from "../domain/release";

const fetchMock = vi.fn();

async function actions() {
  process.env.GO_API_URL = "http://go";
  vi.resetModules();
  return import("../presentation/actions");
}

function reply(status: number, body: unknown) {
  fetchMock.mockResolvedValueOnce(new Response(body === null ? null : JSON.stringify(body), { status }));
}

const goChange = {
  seq: 7,
  from_path: "/a",
  before: null,
  after: { to_path: "/b", is_active: true, source: "manual", note: "" },
  actor: "u1",
  actor_name: "Lan",
  version_id: 3,
  changed_at: "2026-12-08T01:00:00Z",
};
const goVersion = {
  id: 3,
  published_by: "u1",
  published_by_name: "Lan",
  published_at: "2026-12-08T01:00:00Z",
  note: "đổi menu",
  restored_from: null,
  changes: 1,
};

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
});

describe("describeChange", () => {
  const s = (to: string, active = true) => ({
    toPath: to,
    isActive: active,
    source: "manual" as const,
    note: "",
  });
  it("names what happened to the redirect", () => {
    expect(describeChange(null, s("/b"))).toBe("Thêm → /b");
    expect(describeChange(s("/b"), null)).toBe("Xoá (đang → /b)");
    expect(describeChange(s("/b"), s("/c"))).toBe("Đổi đích /b → /c");
    expect(describeChange(s("/b"), s("/b", false))).toBe("Tắt");
    expect(describeChange(s("/b", false), s("/b"))).toBe("Bật");
    expect(describeChange(s("/b"), { ...s("/b"), note: "x" })).toBe("Sửa ghi chú");
  });
});

describe("actorLabel", () => {
  it("says who, or which automatic process", () => {
    expect(actorLabel("u1", "Lan")).toBe("Lan");
    expect(actorLabel("auto:slug", "")).toBe("Tự động (đổi slug)");
    expect(actorLabel("sql", "")).toBe("SQL trực tiếp");
    expect(actorLabel("u9", "")).toBe("u9");
  });
});

describe("redirect draft actions", () => {
  it("a new redirect is saved as a draft", async () => {
    const { createRedirectAction } = await actions();
    reply(202, {
      from_path: "/a",
      action: "upsert",
      to_path: "/b",
      is_active: true,
      note: "",
      restored_from: null,
      drafted_by: "u1",
      drafted_at: "2026-12-08T01:00:00Z",
    });
    const res = await createRedirectAction({ fromPath: "/a", toPath: "/b" });
    expect(res.error).toBeNull();
    expect(res.data).toMatchObject({
      fromPath: "/a",
      action: "upsert",
      toPath: "/b",
    });
  });

  it("lists the draft", async () => {
    const { getDraftAction } = await actions();
    reply(200, {
      items: [
        {
          from_path: "/a",
          action: "delete",
          to_path: "",
          is_active: true,
          note: "",
          restored_from: 2,
          drafted_by: "u1",
          drafted_at: "x",
        },
      ],
    });
    const res = await getDraftAction();
    expect(fetchMock.mock.calls[0][0]).toBe("http://go/admin/redirects/draft");
    expect(res.data).toEqual([
      {
        fromPath: "/a",
        action: "delete",
        toPath: "",
        isActive: true,
        note: "",
        restoredFrom: 2,
        draftedBy: "u1",
        draftedAt: "x",
      },
    ]);
  });

  it("previews without publishing, and publishes with a note", async () => {
    const { previewDraftAction, publishDraftAction } = await actions();
    reply(200, { committed: false, version: goVersion, changes: [goChange] });
    const preview = await previewDraftAction();
    expect(fetchMock.mock.calls[0][0]).toBe("http://go/admin/redirects/draft/preview");
    expect(preview.data?.committed).toBe(false);
    expect(preview.data?.changes[0]).toMatchObject({
      fromPath: "/a",
      before: null,
      after: { toPath: "/b" },
      actorName: "Lan",
    });

    reply(200, { committed: true, version: goVersion, changes: [goChange] });
    const rel = await publishDraftAction("đổi menu");
    expect(fetchMock.mock.calls[1][0]).toBe("http://go/admin/redirects/draft/publish");
    expect(JSON.parse(fetchMock.mock.calls[1][1].body)).toEqual({
      note: "đổi menu",
    });
    expect(rel.data?.version).toMatchObject({
      id: 3,
      publishedByName: "Lan",
      changes: 1,
    });
  });

  it("shows Go's message when a publish fails", async () => {
    const { publishDraftAction } = await actions();
    reply(400, {
      message: "validation failed",
      fields: { draft: ["/a: vòng lặp"] },
    });
    expect((await publishDraftAction("")).error).toBe("/a: vòng lặp");
  });

  it("discards one path or the whole draft", async () => {
    const { discardDraftAction } = await actions();
    reply(204, null);
    reply(204, null);
    await discardDraftAction("/a b");
    await discardDraftAction();
    expect(fetchMock.mock.calls[0][0]).toBe("http://go/admin/redirects/draft?path=%2Fa+b");
    expect(fetchMock.mock.calls[1][0]).toBe("http://go/admin/redirects/draft");
    expect(fetchMock.mock.calls[0][1].method).toBe("DELETE");
  });

  it("restores a version into the draft and passes on warnings", async () => {
    const { restoreVersionAction } = await actions();
    reply(200, { items: [], warnings: ["/x: giữ nguyên"] });
    const res = await restoreVersionAction(2);
    expect(fetchMock.mock.calls[0][0]).toBe("http://go/admin/redirects/versions/2/restore");
    expect(res.data?.warnings).toEqual(["/x: giữ nguyên"]);
  });

  it("lists versions, one version's changes, and a path's history", async () => {
    const { getVersionsAction, getVersionAction, getHistoryAction } = await actions();
    reply(200, { items: [goVersion], total: 1 });
    reply(200, { committed: true, version: goVersion, changes: [goChange] });
    reply(200, { items: [goChange] });
    expect((await getVersionsAction()).data).toMatchObject({
      total: 1,
      items: [{ id: 3 }],
    });
    expect((await getVersionAction(3)).data?.changes).toHaveLength(1);
    expect((await getHistoryAction("/a")).data).toHaveLength(1);
    expect(fetchMock.mock.calls[2][0]).toBe("http://go/admin/redirects/history?path=%2Fa");
  });
});

describe("pendingActive", () => {
  const draft = (action: "upsert" | "delete", isActive: boolean) => ({
    fromPath: "/a",
    action,
    toPath: "/b",
    isActive,
    note: "",
    restoredFrom: null,
    draftedBy: "u",
    draftedAt: "x",
  });
  it("shows the drafted on/off, but not for a pending delete", () => {
    expect(pendingActive(undefined, true)).toBe(true);
    expect(pendingActive(draft("upsert", false), true)).toBe(false);
    expect(pendingActive(draft("delete", false), true)).toBe(true);
  });
});
