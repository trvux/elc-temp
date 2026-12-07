// JSON-LD an toàn để nhúng vào <script type="application/ld+json">: thoát "<" để dữ liệu từ DB (tên, mô tả có thể chứa "</script>") không đóng thẻ sớm (XSS).
export const jsonLd = (data: unknown) => JSON.stringify(data).replace(/</g, "\\u003c")
