// @vitest-environment node
import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";
import { updateSession } from "../session";

const visit = (path: string) => updateSession(new NextRequest(`http://localhost${path}`));
describe("updateSession: the admin gate", () => {
  it("sends a visitor without a session from /admin and everything under it to /login", async () => {
    for (const path of ["/admin", "/admin/", "/admin/products", "/admin/products/12"]) {
      const r = await visit(path);
      expect(`${r.status} ${r.headers.get("location")}`, path).toMatch(/^307 .*\/login\/?$/);
    }
  });

  it("does not gate a path that only starts with the letters admin", async () => {
    for (const path of ["/admin-sdk.json", "/admin.php", "/administrator/", "/adminfuns.php7", "/admins"]) {
      const response = await visit(path);
      expect(response.status, path).toBe(200);
      expect(response.headers.get("location"), path).toBeNull();
    }
  });
});
