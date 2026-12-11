import { existsSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";

import { ACCOUNT, navGroupsFor } from "@/shared/lib/admin-nav";

const DIR = "app/(admin)/admin/(dashboard)";

// Thêm trang admin mà quên menu của giao diện mới thì trang đó không ai tìm ra.
describe("menu giao diện mới", () => {
  const menu = [ACCOUNT, ...navGroupsFor("super_admin").flatMap((g) => g.items)].map((i) => i.href);
  const pages = readdirSync(DIR, { withFileTypes: true })
    .filter((e) => e.isDirectory() && existsSync(`${DIR}/${e.name}/page.tsx`))
    .map((e) => `/admin/${e.name}`);

  it("có đủ mọi trang admin và không trỏ vào trang không tồn tại", () => {
    expect(menu.toSorted()).toEqual(pages.toSorted());
  });
});
