// Kiểu dữ liệu trình bày của khối bài viết (giao diện mới, elc-temp#115). Trang đổi dữ liệu thật sang các kiểu này; khối không biết module nào.
export interface ArticleImage {
  src: string;
  alt: string;
}

export interface ArticleSummary {
  id: string;
  href: string;
  title: string;
  dateISO?: string;
  dateLabel?: string;
  excerpt?: string;
  image?: ArticleImage;
}

export interface Crumb {
  label: string;
  href?: string;
}
