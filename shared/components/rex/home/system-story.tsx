import NextLink from "next/link";

import { FreshAirIcon, VrvIcon } from "@/shared/components/rex/home/system-icons";

// Ô 07 (elc-temp#115): pane chữ bên phải của hàng đôi, học local-card của /rex (tiêu đề + đoạn dẫn, hai điểm có hình, ghi chú ở đáy).
// Giọng văn theo design-system/rules/voice.md: nói với "bạn", ELC xưng "ELC", dùng chữ khách hay nói; không hứa số liệu. Số đo trong rex.css (.system-story).
const ITEMS = [
  { Icon: VrvIcon, title: "Gọn bên ngoài, thoải mái bên trong", text: "Một cụm dàn nóng phục vụ cả nhà, ban công không còn chen chúc máy. Phòng nào dùng, phòng đó mát theo ý bạn." },
  { Icon: FreshAirIcon, title: "Đóng cửa, không khí vẫn mới", text: "Gió ngoài trời được lọc rồi đưa vào, khí cũ được đẩy ra, hơi mát ở lại." },
];

export function SystemStory() {
  return (
    <section aria-labelledby="system-story-title" className="system-story min-w-0 rounded-[14px] bg-pane">
      <div className="system-story__body">
        <h2 id="system-story-title" className="system-story__title text-balance">Làm mát cả nhà, không chỉ một phòng.</h2>
        <p className="system-story__lead">ELC tính điều hòa và thông gió ngay từ bản vẽ, để đường ống đi gọn và máy đặt đúng chỗ.</p>
        <ul className="system-story__items">
          {ITEMS.map(({ Icon, title, text }) => (
            <li key={title} className="system-story__item">
              <Icon />
              <h3>{title}</h3>
              <p>{text}</p>
            </li>
          ))}
        </ul>
      </div>
      <p className="system-story__note">
        Bàn giao xong, ELC vẫn vệ sinh, bảo trì và sửa chữa, kể cả máy bạn đang dùng sẵn. <NextLink href="/dich-vu">Xem dịch vụ</NextLink>
      </p>
    </section>
  );
}
