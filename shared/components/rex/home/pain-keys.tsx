import NextLink from "next/link";

import { PAIN_GROUPS } from "@/shared/lib/home-content";

import { LogoLed } from "./logo-led";

// Pane trống thứ nhất của hàng đôi: bàn phím keycap xếp so le phủ cả pane. Mỗi keycap ghi một điều khách hay phàn nàn (bản nháp, chủ dự án sửa),
// chiều rộng theo chữ nên câu dài ngắn tuỳ ý. Phím logo ELC nằm chính giữa một hàng, cùng cao với các phím khác (không tách thành lớp riêng), giữ nguyên màu logo, nổi lên nhờ phím sáng và ánh đèn mềm hắt ra hai bên (vàng và xanh của logo). Chuyển động: các hàng trôi chậm ngược chiều nhau,
// thỉnh thoảng một phím sáng lên rồi tắt (như Raycast), phím logo có ánh sáng quét nhẹ quanh viền; tắt hết khi người dùng chọn giảm chuyển động. Mọi số nằm ở token trong rex.css.
export const ROWS: { shift: number; keys: string[] }[] = [
  { shift: 0, keys: ["Máy chạy ồn ào", "Tiền điện tăng", "Nhà bí, ngột ngạt", "Thợ hẹn rồi không đến", "Báo giá mỗi nơi mỗi khác", "Ống gió lộ ra trần"] },
  { shift: 0.5, keys: ["Phòng chỗ lạnh chỗ nóng", "Nước nhỏ giọt từ máy", "Mùi ẩm mốc", "Không biết chọn công suất nào", "Bảo hành đẩy qua đẩy lại", "Máy hỏng không ai sửa"] },
  { shift: 0.25, keys: ["Thi công xong dọn không sạch", "Dàn nóng khó bảo trì", "Báo giá phát sinh", "Mỗi máy một cái điều khiển", "Thợ lạ vào nhà"] },
  { shift: 0.75, keys: ["Bản vẽ không khớp thực tế", "Khó tìm thợ đáng tin", "Máy lạnh mà vẫn ngộp", "Hóa đơn điện cao", "Ống đồng bị cắt ngắn"] },
  { shift: 0.4, keys: ["Không ai giải thích rõ", "Mở cửa sổ mới thấy dễ thở", "Sửa xong lại hỏng", "Tường bị đục lung tung", "Chờ thợ cả tuần"] },
  { shift: 0.6, keys: ["Mua máy rồi mới biết thiếu công suất", "Không có người bảo trì", "Trần thấp, máy lòi ra", "Giá một đằng làm một nẻo"] },
  { shift: 0.1, keys: ["Hỏi hoài không ai trả lời", "Bụi bay vào nhà khi mở cửa", "Máy ồn lúc ngủ", "Đổi máy không ai thu cũ", "Lắp xong mới biết sai chỗ"] },
  { shift: 0.55, keys: ["Hệ thống cũ không ai dám đụng", "Phòng khách mát, phòng ngủ nóng", "Không biết máy còn bảo hành", "Điện thoại thợ gọi không bắt máy"] },
  { shift: 0.2, keys: ["Chọn máy theo quảng cáo", "Thợ khoán lại cho người khác", "Máy dùng ba năm đã xuống cấp", "Nhà mới mà trần đã lộn xộn"] },
];

// Mỗi phím dẫn về trang trả lời đúng nỗi đau đó (đã đối chiếu nội dung từng trang ngày 13/12/2026; "phát sinh" không trang dịch vụ nào nói, nên báo giá về /form).
const TO = {
  vrv: "/dich-vu/dieu-hoa-trung-tam",
  gio: "/dich-vu/he-thong-cap-gio-tuoi-thu-hoi-nhiet",
  vs: "/dich-vu/ve-sinh-bao-tri-cac-dong-may-lanh",
  sua: "/dich-vu/sua-chua-cac-dong-may-lanh",
  lap: "/dich-vu/cung-cap-lap-dat-cac-dong-may-lanh",
  thu: "/dich-vu/thu-cu-doi-moi-cac-dong-may-lanh",
  form: "/form",
} as const;

export const PAIN_TARGET: Record<string, string> = Object.fromEntries(
  (
    [
      [TO.vrv, ["Phòng chỗ lạnh chỗ nóng", "Phòng khách mát, phòng ngủ nóng", "Mỗi máy một cái điều khiển", "Dàn nóng khó bảo trì", "Ống gió lộ ra trần", "Trần thấp, máy lòi ra", "Nhà mới mà trần đã lộn xộn", "Ống đồng bị cắt ngắn", "Tường bị đục lung tung", "Mua máy rồi mới biết thiếu công suất", "Không biết chọn công suất nào", "Chọn máy theo quảng cáo", "Bản vẽ không khớp thực tế"]],
      [TO.gio, ["Nhà bí, ngột ngạt", "Mở cửa sổ mới thấy dễ thở", "Bụi bay vào nhà khi mở cửa", "Máy lạnh mà vẫn ngộp"]],
      [TO.vs, ["Máy chạy ồn ào", "Máy ồn lúc ngủ", "Tiền điện tăng", "Mùi ẩm mốc", "Không có người bảo trì", "Máy dùng ba năm đã xuống cấp", "Hệ thống cũ không ai dám đụng", "Không biết máy còn bảo hành", "Bảo hành đẩy qua đẩy lại"]],
      [TO.sua, ["Máy hỏng không ai sửa", "Sửa xong lại hỏng", "Nước nhỏ giọt từ máy", "Điện thoại thợ gọi không bắt máy", "Chờ thợ cả tuần", "Thợ hẹn rồi không đến"]],
      [TO.lap, ["Thợ lạ vào nhà", "Thi công xong dọn không sạch", "Lắp xong mới biết sai chỗ", "Thợ khoán lại cho người khác", "Hỏi hoài không ai trả lời", "Không ai giải thích rõ", "Khó tìm thợ đáng tin", "Hóa đơn điện cao"]],
      [TO.thu, ["Đổi máy không ai thu cũ"]],
      [TO.form, ["Báo giá mỗi nơi mỗi khác", "Giá một đằng làm một nẻo", "Báo giá phát sinh"]],
    ] as [string, string[]][]
  ).flatMap(([href, list]) => list.map((t) => [t, href])),
);

// Độ trễ của từng phím khi nhấn: xác định (không ngẫu nhiên) để server và trình duyệt vẽ giống nhau.
const LOGO_ROW = 4; // hàng giữa: chia hai nửa trái phải quanh phím logo
const delay = (row: number, key: number) => `${(((row * 7 + key * 13) % 17) * 0.83).toFixed(2)}s`;

export function PainKeys() {
  return (
    <section aria-labelledby="pain-keys-title" data-slot="pane-empty" className="pane-empty pain-keys min-w-0 rounded-[14px]">
      <h2 id="pain-keys-title" className="sr-only">Những điều khiến bạn đau đầu khi làm điều hòa</h2>
      {/* Bàn phím là bản trang trí của khối chữ bên dưới (cùng đích, có nhãn): ẩn với trình đọc màn hình, không chiếm 44 điểm dừng Tab. */}
      <div className="pain-keys__board" aria-hidden="true">
      {ROWS.map((row, r) => {
        const keys = (list: string[], from: number) =>
          list.map((text, k) => (
            <li key={text} className="pain-keys__key" style={{ "--wait": delay(r, from + k) } as React.CSSProperties}>
              <NextLink href={PAIN_TARGET[text]} prefetch={false} tabIndex={-1} className="pain-keys__link">{text}</NextLink>
            </li>
          ));
        if (r !== LOGO_ROW) {
          return (
            <ul key={r} className="pain-keys__row" style={{ "--shift": row.shift, "--dir": r % 2 ? -1 : 1 } as React.CSSProperties}>
              {keys(row.keys, 0)}
            </ul>
          );
        }
        const half = Math.ceil(row.keys.length / 2);
        return (
          <div key={r} className="pain-keys__row pain-keys__row--logo">
            <ul className="pain-keys__side">{keys(row.keys.slice(0, half), 0)}</ul>
            <div className="pain-keys__logo" aria-hidden="true">
              <LogoLed />
            </div>
            <ul className="pain-keys__side">{keys(row.keys.slice(half), half)}</ul>
          </div>
        );
      })}
      </div>
      {/* Chữ cho trình đọc màn hình, bot tìm kiếm và AI: gom nỗi đau theo chủ đề, trỏ về trang trả lời. Cùng nguồn với bản Markdown (PAIN_GROUPS). */}
      <div className="sr-only">
        {PAIN_GROUPS.map((g) => (
          <div key={g.title}>
            <h3>{g.title}</h3>
            <p>
              {g.text}{" "}
              {g.links.map((l, i) => (
                <span key={l.href}>
                  {i > 0 ? ", " : "Xem "}
                  <NextLink href={l.href}>{l.label}</NextLink>
                </span>
              ))}
              .
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}
