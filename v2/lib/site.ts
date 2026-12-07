// Hằng số của khung site dùng chung (header, chân trang, thanh hành động). Khi nối dữ liệu thì đọc từ DB (menu, bảng liên hệ); hiện là giá trị mẫu.
export const ZALO = "https://zalo.me/0789978898"  // số công khai của ELC (cấu hình app cũ, shared/lib/seo-schema.ts)
export const QUOTE = "/form"                       // trang nhận hồ sơ; chưa có trong v2 (lát R1b)
export const NAV: [string, string][] = [["Sản phẩm", "/mau/san-pham"], ["Dịch vụ", "/mau"], ["Dự án", "/mau"], ["Tin tức", "/mau"]]
export const FOOTER: { title: string; links: [string, string][] }[] = [
  { title: "Sản phẩm", links: [["Máy lạnh", "/mau/san-pham"], ["Cấp khí tươi", "/mau/san-pham"]] },
  { title: "Công ty", links: [["Giới thiệu", "/mau"], ["Dự án", "/mau"]] },
]
