// Hợp đồng kết quả tìm của hộp ⌘K ở header public (elc-temp#245, nguồn: GET /search của elc-go#142).
export type PublicSearchKind = "product" | "category" | "service" | "project" | "branch" | "page" | "news";
/** `path` là đường dẫn công khai lấy từ bảng urls (một nguồn sự thật), không tự ghép ở FE. */
export type PublicSearchHit = { kind: PublicSearchKind; id: string; title: string; meta?: string; path: string };

export const PUBLIC_KIND_ORDER: PublicSearchKind[] = ["product", "category", "service", "project", "branch", "page", "news"];
export const PUBLIC_KIND_LABEL: Record<PublicSearchKind, string> = {
  product: "Sản phẩm",
  category: "Danh mục",
  service: "Dịch vụ",
  project: "Dự án",
  branch: "Chi nhánh",
  page: "Thông tin",
  news: "Tin tức",
};

/** Trang danh sách có sẵn bộ lọc theo tên và mã: đích của dòng "Xem tất cả kết quả". */
export const searchAllHref = (q: string) => `/san-pham?search=${encodeURIComponent(q)}`;
