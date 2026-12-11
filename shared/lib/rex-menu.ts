// Kiểu dữ liệu menu của khung public mới (giao diện Rex, elc-temp#115). Dữ liệu thật dựng ở shared/lib/rex-menu-data.ts.
export type MenuLink = { label: string; href: string }
export type MenuColumn = { heading: string; big?: boolean; links: MenuLink[] }
export type MenuGroup = { label: string; href: string; columns?: MenuColumn[] }
