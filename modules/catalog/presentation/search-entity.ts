// Thực thể "tìm kiếm" cho ProductListModule (elc-temp#63): mọi sản phẩm đã xuất bản, lọc theo ?search=.
// Không phải mục trong bảng urls: trang /san-pham?search= là một góc nhìn của trang /san-pham (noindex), không có đường dẫn riêng.
export type SearchEntity = {
  type: "search";
  data: { name: string; slug: string; imageUrl: null; content: null; term: string };
};

export function searchEntity(term: string): SearchEntity {
  return { type: "search", data: { name: `Kết quả cho “${term}”`, slug: "", imageUrl: null, content: null, term } };
}
