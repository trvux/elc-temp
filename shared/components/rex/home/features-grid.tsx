import { ArrowLeftRight, CalendarClock, ClipboardCheck, HardHat, MapPin, PenTool, ReceiptText, Wrench } from "lucide-react";

// Ô 14 (elc-temp#115): lưới tính năng như features-card của /rex (4 cột ở máy tính, 2 cột dưới đó; icon nét mảnh, tên, một câu, căn giữa).
// Tám điều ELC làm, theo đúng thứ tự khách đi qua: lấy từ quy trình 5 bước và nhóm "vận hành sau bàn giao" đã đăng (shared/lib/home-content.ts). Không hứa số liệu.
const FEATURES = [
  { Icon: MapPin, title: "Khảo sát tận nơi", text: "Xem nhà hoặc bản vẽ, nghe bạn cần gì và định chi bao nhiêu." },
  { Icon: PenTool, title: "Thiết kế trước khi lắp", text: "Tính công suất từng phòng, vẽ đường ống rõ ràng." },
  { Icon: ReceiptText, title: "Báo giá từng khoản", text: "Tiền máy, tiền vật tư và tiền công ghi riêng." },
  { Icon: HardHat, title: "Đội thi công riêng", text: "Thợ của ELC lắp, có người theo sát công trình." },
  { Icon: ClipboardCheck, title: "Chạy thử rồi mới giao", text: "Kiểm tra vận hành và nghiệm thu cùng bạn." },
  { Icon: CalendarClock, title: "Bảo trì định kỳ", text: "Vệ sinh máy theo lịch để máy chạy ổn." },
  { Icon: Wrench, title: "Sửa khi cần", text: "Cả máy ELC lắp lẫn máy bạn đang dùng." },
  { Icon: ArrowLeftRight, title: "Đổi mới, thuê máy", text: "Thu máy cũ đổi máy mới, hoặc thuê khi cần." },
];

export function FeaturesGrid() {
  return (
    <section aria-labelledby="features-title" className="features-grid min-w-0 rounded-[14px] bg-pane">
      <h2 id="features-title" className="sr-only">Làm với ELC, bạn được gì</h2>
      <ul className="features-grid__list">
        {FEATURES.map(({ Icon, title, text }) => (
          <li key={title}>
            <Icon aria-hidden strokeWidth={1} />
            <h3>{title}</h3>
            <p>{text}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
