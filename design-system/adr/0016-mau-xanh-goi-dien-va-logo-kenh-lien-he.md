# ADR-0016: màu xanh lá cho nút gọi điện và logo thương hiệu của kênh liên hệ (thẻ liên hệ ô 03 trang chủ)
- **Trạng thái:** Proposed, chờ chủ dự án duyệt (viết 2026-12-12 theo yêu cầu "làm hết đi" sau khi báo token này còn chờ duyệt).
- **Bổ sung:** DESIGN.md (màu), `PRINCIPLES.md` mục 3 ("không icon ngoài Lucide").

## Bối cảnh
Ô 03 của hero trang chủ có thẻ liên hệ trượt từ đáy lên (#115): mỗi kênh đang bật trong bảng liên hệ (Zalo, điện thoại, Messenger, Facebook, email…) là một dòng gồm biểu tượng, tên, giá trị. Chủ dự án yêu cầu (a) icon "Gọi điện" là ô xanh lá, bên trong ống nghe tô đặc màu tối của Rex; (b) icon các kênh còn lại là favicon của thương hiệu đó. Design-system chưa có token xanh lá, và quy tắc "không icon ngoài Lucide" chưa nói về logo thương hiệu bên thứ ba.

## Quyết định
1. Thêm **một** token `--contact-call: oklch(0.72 0.17 145)` (xanh lá), khai báo trong `.word-reel` ở `shared/styles/rex.css`. **Chỉ** dùng làm nền ô icon "Gọi điện"; ống nghe bên trong dùng Lucide `Phone` tô đặc (`fill: currentColor`) màu tối (`--color-black` pha 82% với nền). Không dùng cho trạng thái, nút hay chữ.
2. Logo kênh liên hệ (Zalo, Facebook, Messenger, YouTube, TikTok, Gmail) là **tài sản hình ảnh của bên thứ ba** (favicon), đặt ở `public/images/home/brand/`, hiển thị 24px bo 6px. Chúng **không** thuộc quy tắc "icon giao diện phải là Lucide". Email dùng logo Gmail vì địa chỉ liên hệ là Gmail; nếu đổi sang tên miền riêng thì chuyển về icon Lucide `Mail`.
3. Điện thoại dùng Lucide `Phone`, không có logo thương hiệu.
4. Dữ liệu lấy từ bảng liên hệ (cùng nguồn chân trang); không hardcode số điện thoại, tài khoản trong code.

## Hệ quả
- Một token màu mới, một thư mục tài sản thương hiệu. Muốn thêm kênh mới (ví dụ Telegram): thêm logo vào `brand/` và một dòng trong `BRAND_LOGO` của `word-reel.tsx`.
- Favicon lấy từ dịch vụ favicon công khai ở độ phân giải thấp (TikTok 32px, Gmail được đổi về 96px); nếu cần nét hơn thì thay bằng logo chính thức theo quy định của từng thương hiệu (chưa kiểm điều khoản sử dụng logo của từng bên; ghi vào GAPS khi chủ dự án muốn đưa lên bản chính thức).
