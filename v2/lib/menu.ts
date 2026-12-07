// Dữ liệu menu và chi nhánh MẪU cho bản xem thử khung site (/mau/khung). Tên và đường dẫn nhóm, danh mục, thương hiệu, dịch vụ, loại công trình, chi nhánh
// là dữ liệu thật từ DB (đọc 2026-12-07, chỉ đọc). Thứ tự nhóm theo `buildNavGroups` của app cũ. Đường dẫn trỏ về /mau vì v2 chưa có các route thật.
// Khi nối dữ liệu: đọc từ DB một lần ở layout của khung (xem design-system/ia/khung-site.md).
export type MenuLink = { label: string; href: string }
export type MenuColumn = { heading: string; big?: boolean; links: MenuLink[] }
export type MenuGroup = { label: string; href: string; columns?: MenuColumn[] }

const L = (label: string, href = "/mau/san-pham"): MenuLink => ({ label, href })

export const menuFull: MenuGroup[] = [
  { label: "Sản phẩm", href: "/mau/san-pham", columns: [
    { heading: "Khám phá", big: true, links: [L("Tất cả sản phẩm"), L("Máy lạnh"), L("Cấp khí tươi thu hồi nhiệt"), L("Nhà thông minh"), L("Máy lọc nước")] },
    { heading: "Máy lạnh", links: [L("Máy lạnh treo tường"), L("Máy lạnh âm trần đa hướng thổi"), L("Máy lạnh giấu trần nối ống gió"), L("Máy lạnh áp trần"), L("Máy lạnh tủ đứng")] },
    { heading: "Thương hiệu", links: [L("Daikin"), L("Menred"), L("Acis"), L("LG")] },
  ] },
  { label: "Dịch vụ", href: "/mau", columns: [
    { heading: "Thi công hệ thống", big: true, links: [L("Điều hòa trung tâm VRV: thiết kế và thi công trọn gói", "/mau"), L("Điều hòa trung tâm VRV cho biệt thự và nhà ở", "/mau"), L("Điều hòa trung tâm VRV cho công trình thương mại và công nghiệp", "/mau"), L("Hệ thống cấp gió tươi thu hồi nhiệt", "/mau"), L("Lắp đặt máy lạnh", "/mau")] },
    { heading: "Dịch vụ máy lạnh", links: [L("Vệ sinh bảo trì máy lạnh", "/mau"), L("Sửa chữa máy lạnh", "/mau"), L("Thu cũ đổi mới và thanh lý máy lạnh", "/mau"), L("Cho thuê máy lạnh", "/mau")] },
    { heading: "Xem thêm", links: [L("Tất cả dịch vụ", "/mau")] },
  ] },
  { label: "Dự án", href: "/mau", columns: [
    { heading: "Nhà ở", big: true, links: [L("Biệt thự", "/mau"), L("Nhà phố", "/mau"), L("Chung cư", "/mau"), L("Căn hộ dịch vụ", "/mau")] },
    { heading: "Thương mại", links: [L("Văn phòng", "/mau"), L("Nhà hàng / Trung tâm tiệc cưới", "/mau"), L("Cơ sở kinh doanh", "/mau"), L("Showroom", "/mau"), L("Vui chơi giải trí", "/mau")] },
    { heading: "Công cộng", links: [L("Y tế", "/mau"), L("Cơ sở giáo dục", "/mau"), L("Trụ sở cơ quan", "/mau")] },
    { heading: "Công nghiệp", links: [L("Công trình công nghiệp", "/mau")] },
    { heading: "Xem thêm", links: [L("Tất cả dự án", "/mau")] },
  ] },
  { label: "Tin tức", href: "/mau" },
  { label: "Giới thiệu", href: "/mau" },
]

/** Phương án "gọn": chỉ Sản phẩm có menu lớn, các mục còn lại là liên kết thẳng. */
export const menuSlim: MenuGroup[] = [menuFull[0], ...menuFull.slice(1).map(({ label, href }) => ({ label, href }))]
/** Phương án "phẳng": mọi mục là liên kết thẳng, không menu lớn. */
export const menuFlat: MenuGroup[] = menuFull.map(({ label, href }) => ({ label, href }))

export const branches = [
  { name: "Showroom", address: "06 Dương Quảng Hàm, phường An Nhơn, Hồ Chí Minh" },
  { name: "Trụ sở văn phòng", address: "577/15/8 Vườn Lài, KP2, An Phú Đông" },
  { name: "Kho hàng", address: "75/20 Vườn Lài, Khu phố 2, phường An Phú Đông, TP.HCM" },
  { name: "Kho - Bãi kỹ thuật", address: "577/15/12 Vườn Lài, KP2, An Phú Đông" },
]
