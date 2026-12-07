# Luật HTML ngữ nghĩa (SEO và GEO), bắt buộc
CI: `v2/scripts/audit.mjs` (4 độ rộng 320/390/820/1440), thoát mã ≠ 0 khi lỗi.

- Một `<h1>` mỗi trang; tiêu đề không nhảy cấp (h1 → h2 → h3).
- Landmark: `<header>`, `<nav aria-label>` (mọi nav có tên), đúng một `<main id="main">`, `<footer>` (trang public). Có skip link `#main` (`SkipLink`).
- Mỗi `<section>` có tên: `aria-labelledby` trỏ tới tiêu đề của nó (Pane truyền qua props).
- Danh sách là `<ul>/<ol>` với con trực tiếp là `<li>`. Quy trình có thứ tự là `<ol>`. Không dùng `<div>` lặp để làm danh sách.
- Dữ liệu dạng bảng là `<table>` có `<caption>` (được phép `sr-only`) và `<th scope>`. Cặp nhãn-giá trị: bảng hoặc `<dl>`.
- Hình: `<figure>` + `<figcaption>`; `<img>` có `alt`, `width`, `height`; svg độc lập có `role="img"` + `aria-label`.
- Chuyển trang là `<a href>`; hành động là `<button>`. Nút trông như nút nhưng đi trang: `Button render={<a href />} nativeButton={false}`.
- Form: mỗi ô có `<label>` (được `sr-only`); nhóm lựa chọn là `<fieldset><legend>`; ô tự sinh `aria-hidden` của thư viện được bỏ qua khi kiểm.
- `<html lang="vi">`. Id không trùng.
- GEO: nội dung có cấu trúc (bảng, danh sách, tiêu đề rõ) để AI trích dẫn đúng; giữ JSON-LD (Organization, WebSite, FAQPage) và `llms.txt` của app cũ.
- Không dùng `<div>`/`<span>` thay cho các thẻ trên.
