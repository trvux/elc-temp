import { beforeEach, describe, expect, it, vi } from "vitest";

const cookie = vi.hoisted(() => ({ value: undefined as string | undefined }));
vi.mock("next/headers", () => ({
  cookies: async () => ({ get: () => (cookie.value ? { value: cookie.value } : undefined) }),
}));
vi.mock("next/navigation", () => ({
  redirect: (to: string) => {
    throw new Error(`redirect:${to}`);
  },
}));
vi.mock("@/modules/news/presentation/components/NewsManagement", () => ({ NewsManagement: () => null }));
vi.mock("@/modules/news/presentation/components/NewsRex", () => ({
  NewsRex: () => null,
  NewsRexSkeleton: () => null,
}));
vi.mock("@/modules/news/presentation/components/NewsEditRex", () => ({
  NewsEditRex: () => null,
  newsEditTitle: async () => "",
}));

import { NewsManagement } from "@/modules/news/presentation/components/NewsManagement";
import { NewsEditRex } from "@/modules/news/presentation/components/NewsEditRex";
import { NewsRex } from "@/modules/news/presentation/components/NewsRex";
import EditPage from "../[id]/page";
import NewPage from "../new/page";
import NewsPage from "../page";

const page = () => NewsPage({ searchParams: Promise.resolve({}) });
const edit = () => EditPage({ params: Promise.resolve({ id: "t1" }) });

describe("/admin/news chọn giao diện theo công tắc (#212)", () => {
  beforeEach(() => {
    cookie.value = undefined;
  });

  it("admin_ui=old: trang cũ; trang sửa/thêm mới về danh sách", async () => {
    cookie.value = "old";
    expect((await page()).type).toBe(NewsManagement);
    await expect(edit()).rejects.toThrow("redirect:/admin/news");
    await expect(NewPage()).rejects.toThrow("redirect:/admin/news");
  });

  it("admin_ui=rex: trang mới", async () => {
    cookie.value = "rex";
    expect((await page()).props.children.type).toBe(NewsRex);
    expect((await edit()).type).toBe(NewsEditRex);
    expect((await NewPage()).props.id).toBeNull();
  });
});
