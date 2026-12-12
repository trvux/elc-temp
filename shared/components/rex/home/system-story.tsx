import { Network, Wind } from "lucide-react";
import NextLink from "next/link";

import { HOME_ENTRIES } from "@/shared/lib/home-content";

// Ô 07 (elc-temp#115): pane chữ bên phải của hàng đôi, học local-card của /rex (tiêu đề + đoạn dẫn, hai điểm có hình, ghi chú ở đáy).
// Hai điểm là hai hệ thống lấy nguyên từ HOME_ENTRIES (nguồn: trang giới thiệu), không viết câu mới ở đây. Số đo trong rex.css (.system-story).
const ITEMS = [
  { entry: HOME_ENTRIES[0], Icon: Network },
  { entry: HOME_ENTRIES[2], Icon: Wind },
];

export function SystemStory() {
  return (
    <section aria-labelledby="system-story-title" className="system-story min-w-0 rounded-[14px] bg-pane">
      <div className="system-story__body">
        <h2 id="system-story-title" className="system-story__title text-balance">Một công trình cần nhiều hơn một chiếc máy lạnh.</h2>
        <p className="system-story__lead">Chúng tôi thiết kế và thi công cả hệ lạnh lẫn hệ gió trên cùng một bản vẽ, cho công trình nhiều phòng và nhiều khu vực.</p>
        <ul className="system-story__items">
          {ITEMS.map(({ entry, Icon }) => (
            <li key={entry.title} className="system-story__item">
              <Icon aria-hidden strokeWidth={1} />
              <h3>{entry.title}</h3>
              <p>{entry.text}</p>
            </li>
          ))}
        </ul>
      </div>
      <p className="system-story__note">
        Sau bàn giao, chúng tôi vệ sinh, bảo trì và sửa chữa cho công trình đã làm và cả máy đang dùng. <NextLink href="/dich-vu">Xem dịch vụ</NextLink>
      </p>
    </section>
  );
}
