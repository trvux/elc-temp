export type RedirectSource = "manual" | "auto" | "import";

export interface Redirect {
  id: string;
  fromPath: string;
  toPath: string;
  isActive: boolean;
  source: RedirectSource;
  note: string;
  createdAt: string;
  updatedAt: string;
}

export interface RedirectList {
  items: Redirect[];
  total: number;
}

export interface RedirectQuery {
  q?: string;
  source?: RedirectSource;
  limit?: number;
  offset?: number;
}

export interface CreateRedirectInput {
  fromPath: string;
  toPath: string;
  note?: string;
}

export interface UpdateRedirectInput {
  id: string;
  toPath?: string;
  note?: string;
  isActive?: boolean;
}

export const SOURCE_LABEL: Record<RedirectSource, string> = {
  manual: "Thủ công",
  auto: "Tự động (đổi slug)",
  import: "Nhập từ cấu hình cũ",
};

// URL ledger: one row per public path the site has ever had (GET /admin/urls).
export type UrlStatus = "undecided" | "draft" | "gone" | "redirect" | "live";
export type UrlDecision = "gone" | "undo";

export type NoindexReason = "hidden" | "no_products";

export const NOINDEX_LABEL: Record<NoindexReason, string> = {
  hidden: "Đang ẩn",
  no_products: "Chưa có sản phẩm",
};

export interface LedgerUrl {
  path: string;
  status: UrlStatus;
  keepGone: boolean;
  target: string;
  entityTable: string;
  note: string;
  changedAt: string;
  noindexReason?: NoindexReason; // live paths served noindex
}

export interface LedgerPage {
  items: LedgerUrl[];
  total: number;
  counts: Partial<Record<UrlStatus, number>>; // statuses with no rows are absent
  noindex: number;
}

// Object order is the tab order: what still needs work comes first.
export const URL_STATUS_LABEL: Record<UrlStatus, string> = {
  undecided: "Chưa quyết",
  draft: "Nháp",
  gone: "Đã gỡ (410)",
  redirect: "Chuyển hướng",
  live: "Hoạt động",
};

export const ENTITY_LABEL: Record<string, string> = {
  branches: "Chi nhánh",
  brands: "Thương hiệu",
  categories: "Danh mục",
  group_categories: "Nhóm danh mục",
  hp_pages: "Trang công suất",
  products: "Sản phẩm",
  news: "Bài viết",
  projects: "Dự án",
  project_type: "Loại dự án",
  services: "Dịch vụ",
  pages: "Trang tĩnh",
};
