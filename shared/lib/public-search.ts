// Hợp đồng kết quả tìm của hộp ⌘K ở header public (elc-temp#245, nguồn: GET /search của elc-go#142).
export type PublicSearchKind = "product" | "category" | "brand" | "news" | "project";
/** `path` là đường dẫn công khai lấy từ bảng urls (một nguồn sự thật), không tự ghép ở FE. */
export type PublicSearchHit = { kind: PublicSearchKind; id: string; title: string; meta?: string; path: string };

export const PUBLIC_KIND_ORDER: PublicSearchKind[] = ["product", "category", "brand", "project", "news"];
export const PUBLIC_KIND_LABEL: Record<PublicSearchKind, string> = {
  product: "Sản phẩm",
  category: "Danh mục",
  brand: "Thương hiệu",
  project: "Dự án",
  news: "Tin tức",
};

/** Trang danh sách có sẵn bộ lọc theo tên và mã: đích của dòng "Xem tất cả kết quả". */
export const searchAllHref = (q: string) => `/san-pham?search=${encodeURIComponent(q)}`;
