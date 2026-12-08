/**
 * Làm sạch HTML dán vào trình soạn mô tả (từ Word, Google Docs, trang web):
 * bỏ `style`, `class`, thẻ `<o:p>` và chú thích, để không mang màu chữ, cỡ chữ, phông lạ vào bài.
 * Giữ cấu trúc (đoạn, tiêu đề, danh sách, bảng), đậm, nghiêng, liên kết, ảnh. Chạy ở trình duyệt (DOMParser).
 */
export function cleanPastedHtml(html: string): string {
  const doc = new DOMParser().parseFromString(html, "text/html");
  const walker = doc.createTreeWalker(doc.body, NodeFilter.SHOW_COMMENT);
  const comments: Node[] = [];
  while (walker.nextNode()) comments.push(walker.currentNode);
  comments.forEach((c) => c.parentNode?.removeChild(c));
  doc.body.querySelectorAll("*").forEach((el) => {
    if (el.tagName.toLowerCase() === "o:p") {
      el.remove();
      return;
    }
    el.removeAttribute("style");
    el.removeAttribute("class");
  });
  return doc.body.innerHTML;
}
