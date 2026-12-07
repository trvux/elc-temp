import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";

// Routing 1.8 (elc-temp#71): product and project pages learn the type and ID of a path from the
// URL ledger in Go (GET /urls/resolve), not from slug_registry, and without the router.
vi.setConfig({ testTimeout: 30_000 });

const mocks = vi.hoisted(() => ({
  group: vi.fn(),
  category: vi.fn(),
  brand: vi.fn(),
  hpPage: vi.fn(),
  product: vi.fn(),
  projectType: vi.fn(),
  project: vi.fn(),
}));
vi.mock("@/modules/group/presentation/actions", () => ({ getGroupByIdAction: mocks.group }));
vi.mock("@/modules/category/presentation/actions", () => ({ getCategoryByIdAction: mocks.category }));
vi.mock("@/modules/brand/presentation/actions", () => ({ getBrandByIdAction: mocks.brand }));
vi.mock("@/modules/hp-page/presentation/actions", () => ({ getHpPageByIdAction: mocks.hpPage }));
vi.mock("@/modules/catalog/presentation/actions", () => ({ getProductByIdAction: mocks.product }));
vi.mock("@/modules/project-type/presentation/actions", () => ({ getProjectTypeByIdAction: mocks.projectType }));
vi.mock("@/modules/project/presentation/actions", () => ({ resolveProjectDetailAction: mocks.project }));

const fetchMock = vi.fn();
const calls = () => fetchMock.mock.calls.map((c) => String(c[0]));

function ledger(row: { entity_type: string; entity_id: string } | null) {
  fetchMock.mockResolvedValue(
    row
      ? new Response(JSON.stringify(row), { status: 200 })
      : new Response(JSON.stringify({ message: "not found" }), { status: 404 }),
  );
}

beforeEach(() => {
  vi.unstubAllGlobals();
  vi.stubGlobal("fetch", fetchMock);
  vi.stubEnv("GO_API_URL", "http://go.test");
  fetchMock.mockReset();
  Object.values(mocks).forEach((m) => m.mockReset());
});

describe("resolveProductPathFromDb", () => {
  it.each([
    ["group", "group", () => mocks.group],
    ["category", "category", () => mocks.category],
    ["brand", "brand", () => mocks.brand],
    ["hp_page", "hp_page", () => mocks.hpPage],
    ["product", "product", () => mocks.product],
  ])("asks the ledger for the path and dispatches %s", async (entityType, type, action) => {
    const { resolveProductPathFromDb } = await import("@/modules/catalog/presentation/resolveProductPath");
    ledger({ entity_type: entityType, entity_id: "id-1" });
    action().mockResolvedValue({ data: { id: "id-1" } });
    const out = await resolveProductPathFromDb("a-b");
    expect(calls()).toEqual(["http://go.test/urls/resolve?path=%2Fsan-pham%2Fa-b"]);
    expect(action()).toHaveBeenCalledWith("id-1");
    expect(out).toEqual({ type, data: { id: "id-1" } });
  });

  it("returns null when the ledger has no live row (404), and for a type it does not render", async () => {
    const { resolveProductPathFromDb } = await import("@/modules/catalog/presentation/resolveProductPath");
    ledger(null);
    expect(await resolveProductPathFromDb("none")).toBeNull();
    ledger({ entity_type: "project", entity_id: "x" });
    expect(await resolveProductPathFromDb("none")).toBeNull();
  });

  it("returns null when Go is unreachable, and never calls slug-registry", async () => {
    const { resolveProductPathFromDb } = await import("@/modules/catalog/presentation/resolveProductPath");
    fetchMock.mockRejectedValue(new Error("down"));
    expect(await resolveProductPathFromDb("a")).toBeNull();
    expect(calls().every((u) => !u.includes("slug-registry"))).toBe(true);
  });

  it("does not fix the case: an upper-case path is asked as is", async () => {
    const { resolveProductPathFromDb } = await import("@/modules/catalog/presentation/resolveProductPath");
    ledger(null);
    await resolveProductPathFromDb("A-B");
    expect(calls()).toEqual(["http://go.test/urls/resolve?path=%2Fsan-pham%2FA-B"]);
  });
});

describe("resolveProjectPathFromDb", () => {
  it("dispatches project_type and project from the path under /du-an", async () => {
    const { resolveProjectPathFromDb } = await import("@/modules/project/presentation/resolveProjectPath");
    ledger({ entity_type: "project_type", entity_id: "t1" });
    mocks.projectType.mockResolvedValue({ data: { id: "t1" } });
    expect(await resolveProjectPathFromDb("van-phong")).toEqual({ type: "project_type", data: { id: "t1" } });
    expect(calls()).toEqual(["http://go.test/urls/resolve?path=%2Fdu-an%2Fvan-phong"]);

    ledger({ entity_type: "project", entity_id: "p1" });
    mocks.project.mockResolvedValue({ data: { id: "p1" } });
    expect(await resolveProjectPathFromDb("du-an-1")).toEqual({ type: "project", data: { id: "p1" } });
    expect(mocks.project).toHaveBeenCalledWith("du-an-1");
  });

  it("returns null when nothing is live at the path", async () => {
    const { resolveProjectPathFromDb } = await import("@/modules/project/presentation/resolveProjectPath");
    ledger(null);
    expect(await resolveProjectPathFromDb("none")).toBeNull();
  });
});

describe("slug_registry is gone from the web app", () => {
  it("no source file calls /slug-registry", () => {
    const hits: string[] = [];
    const walk = (dir: string) => {
      for (const name of readdirSync(dir)) {
        if (["node_modules", ".next", ".git", "__tests__"].includes(name)) continue;
        const p = join(dir, name);
        if (statSync(p).isDirectory()) walk(p);
        else if (/\.(ts|tsx)$/.test(name) && readFileSync(p, "utf8").includes("/slug-registry")) hits.push(p);
      }
    };
    for (const d of ["app", "modules", "shared", "lib", "components"]) {
      if (existsSync(join(__dirname, "..", d))) walk(join(__dirname, "..", d));
    }
    expect(hits).toEqual([]);
  });
});
