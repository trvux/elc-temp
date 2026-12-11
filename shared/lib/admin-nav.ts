import {
  ArrowLeftRight,
  BellRing,
  Boxes,
  Briefcase,
  Building2,
  FileText,
  Fan,
  Gauge,
  Grid2x2,
  Kanban,
  LayoutList,
  Layers,
  Link2,
  MessageCircle,
  Newspaper,
  Package,
  Phone,
  Search,
  Signpost,
  SlidersHorizontal,
  Star,
  Tag,
  Tags,
  UserRound,
  Users,
  type LucideIcon,
} from "lucide-react";

import { normalize } from "@/shared/lib/search-utils";

export type NavItem = { href: string; label: string; icon: LucideIcon };
export type NavGroup = { label: string; items: NavItem[] };

// Nhóm theo việc của nhân viên (ADR-0015, 10-trang/admin-tong-quan.md). URL giữ nguyên.
const GROUPS: NavGroup[] = [
  {
    label: "Yêu cầu",
    items: [
      { href: "/admin/inquiries", label: "Yêu cầu tư vấn", icon: MessageCircle },
      { href: "/admin/reviews", label: "Đánh giá sản phẩm", icon: Star },
    ],
  },
  {
    label: "Sản phẩm",
    items: [
      { href: "/admin/products", label: "Sản phẩm", icon: Package },
      { href: "/admin/categories", label: "Danh mục", icon: LayoutList },
      { href: "/admin/group-categories", label: "Nhóm danh mục", icon: Grid2x2 },
      { href: "/admin/brands", label: "Thương hiệu", icon: Tag },
      { href: "/admin/product-lines", label: "Dòng sản phẩm", icon: Tags },
      {
        href: "/admin/attribute-definitions",
        label: "Thuộc tính sản phẩm",
        icon: SlidersHorizontal,
      },
      { href: "/admin/hp-pages", label: "Trang công suất", icon: Fan },
      { href: "/admin/catalog-page", label: "Trang Tất cả sản phẩm", icon: Boxes },
    ],
  },
  {
    label: "Nội dung",
    items: [
      { href: "/admin/projects", label: "Dự án", icon: Kanban },
      { href: "/admin/services", label: "Dịch vụ", icon: Briefcase },
      { href: "/admin/project-types", label: "Loại công trình", icon: Layers },
      { href: "/admin/news", label: "Tin tức", icon: Newspaper },
      { href: "/admin/pages", label: "Trang tĩnh", icon: FileText },
    ],
  },
  {
    label: "Hệ thống",
    items: [
      { href: "/admin/branches", label: "Chi nhánh", icon: Building2 },
      { href: "/admin/contacts", label: "Kênh liên hệ", icon: Phone },
      { href: "/admin/urls", label: "Đường dẫn", icon: Link2 },
      { href: "/admin/redirects", label: "Chuyển hướng", icon: ArrowLeftRight },
      { href: "/admin/search-terms", label: "Từ khoá tìm kiếm", icon: Search },
    ],
  },
];

export const OVERVIEW: NavItem = { href: "/admin", label: "Tổng quan", icon: Gauge };
export const ACCOUNT: NavItem = { href: "/admin/account", label: "Tài khoản", icon: UserRound };
const USERS: NavItem = { href: "/admin/users", label: "Quản lý người dùng", icon: Users };
const ALERTS: NavItem = { href: "/admin/alerts", label: "Ai nhận cảnh báo", icon: BellRing };
const ROUTING: NavItem = { href: "/admin/routing", label: "Định tuyến", icon: Signpost };

const ROLE_LABEL: Record<string, string> = {
  user: "Nhân viên",
  admin: "Quản trị viên",
  super_admin: "Quản trị cấp cao",
};

export function roleLabel(role: string): string {
  return ROLE_LABEL[role] ?? "Nhân viên";
}

/** Được thêm, sửa nội dung không (khớp `CanWriteContent` của Go: quyền content:write). Chỉ để ẩn nút; Go vẫn chặn. */
export function canWriteContent(role: string): boolean {
  return role === "user" || role === "admin" || role === "super_admin";
}

/** Được xoá nội dung không (khớp `CanDeleteContent` của Go: quyền content:delete). Chỉ để ẩn nút; Go vẫn chặn. */
export function canDeleteContent(role: string): boolean {
  return role === "admin" || role === "super_admin";
}

/** Nhóm menu người đó được thấy. Quản trị chỉ cho admin/super_admin. */
export function navGroupsFor(role: string): NavGroup[] {
  const isAdmin = role === "admin" || role === "super_admin";
  return isAdmin ? [...GROUPS, { label: "Quản trị", items: [USERS, ALERTS, ROUTING] }] : GROUPS;
}

function allEntries(role: string): { item: NavItem; group: string | null }[] {
  return [
    { item: OVERVIEW, group: null },
    ...navGroupsFor(role).flatMap((g) => g.items.map((item) => ({ item, group: g.label }))),
    { item: ACCOUNT, group: null },
  ];
}

export function isActiveHref(pathname: string, href: string): boolean {
  return href === "/admin" ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);
}

/** Breadcrumb: "Nhóm / Trang". Lấy mục dài nhất khớp; vai trò cao nhất để luôn có tên. */
export function crumbOf(pathname: string): { group: string | null; label: string } {
  const hit = allEntries("super_admin")
    .filter(({ item }) => isActiveHref(pathname, item.href))
    .sort((a, b) => b.item.href.length - a.item.href.length)[0];
  return hit ? { group: hit.group, label: hit.item.label } : { group: null, label: "Quản trị" };
}

/** Lọc trang admin theo chữ gõ, không phân biệt dấu. Ô trống = không gợi ý. */
export function matchPages(query: string, role: string): (NavItem & { group: string | null })[] {
  const tokens = tokensOf(query);
  if (tokens.length === 0) return [];
  return allEntries(role)
    .filter(({ item }) => {
      const words = item.label.split(WORD_SPLIT).map(normalize);
      return tokens.every((t) => words.some((w) => w.startsWith(t)));
    })
    .map(({ item, group }) => ({ ...item, group }));
}

// Tách từ: giữ cả phần ngăn cách để ghép lại đúng chữ gốc.
const WORD_SPLIT = /([^\p{L}\p{N}]+)/u;

function tokensOf(query: string): string[] {
  return normalize(query.trim()).split(/\s+/).filter(Boolean);
}

export type SearchKind = "product" | "news" | "project" | "service" | "category" | "brand" | "inquiry";
export type SearchHit = { kind: SearchKind; id: string; title: string; meta?: string };

const LIST_HREF: Record<SearchKind, string> = {
  product: "/admin/products",
  news: "/admin/news",
  project: "/admin/projects",
  service: "/admin/services",
  category: "/admin/categories",
  brand: "/admin/brands",
  inquiry: "/admin/inquiries",
};

export const KIND_LABEL: Record<SearchKind, string> = {
  product: "Sản phẩm",
  news: "Tin tức",
  project: "Dự án",
  service: "Dịch vụ",
  category: "Danh mục",
  brand: "Thương hiệu",
  inquiry: "Yêu cầu tư vấn",
};

/** Sản phẩm có trang sửa nên mở thẳng; loại khác mở danh sách kèm ?q= (trang danh sách đọc khi được dựng). */
export function hitHref(hit: SearchHit): string {
  if (hit.kind === "product") return `/admin/products/${hit.id}`;
  return `${LIST_HREF[hit.kind]}?q=${encodeURIComponent(hit.title)}`;
}

/** Tách chữ thành đoạn khớp/không khớp để tô: khớp ở ĐẦU từ (bỏ dấu khi so) thì tô cả từ, như Rex ("lu" tô "Lua"). */
export function splitMatch(text: string, query: string): { text: string; hit: boolean }[] {
  const tokens = tokensOf(query);
  const parts: { text: string; hit: boolean }[] = [];
  for (const piece of text.split(WORD_SPLIT)) {
    if (!piece) continue;
    const w = normalize(piece);
    const hit = tokens.length > 0 && tokens.some((t) => w.startsWith(t));
    const last = parts[parts.length - 1];
    if (last && last.hit === hit && !hit) last.text += piece;
    else parts.push({ text: piece, hit });
  }
  return parts.length ? parts : [{ text, hit: false }];
}
