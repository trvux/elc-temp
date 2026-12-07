# Chọn component theo tình huống
Trang **không** import `components/ui` (shadcn) trực tiếp: trang ghép **pattern** (`components/patterns/`, ADR-0005); pattern mới được dùng shadcn bên trong.
Cột "shadcn" là lớp bên dưới pattern; mô tả công dụng theo tài liệu shadcn (ui.shadcn.com, tra qua shadcn MCP/Context7, 2026-12-08). Hành vi và chuyển động theo `rules/interaction-motion.md`.
Chưa có pattern cho tình huống: **tạo pattern** (một PR, có mẫu ở `/mau`), không để trang gọi thẳng shadcn.

## Lớp nổi: chọn theo việc người dùng phải làm
| Tình huống | Pattern ELC | shadcn bên dưới | Không dùng khi |
|---|---|---|---|
| Hỏi một câu buộc trả lời, nhất là việc không hoàn tác (xoá, huỷ hồ sơ) | **cần tạo** `ConfirmDialog` | `alert-dialog` | việc hoàn tác được: làm luôn, báo bằng `notify` có nút Hoàn tác |
| Việc phụ có biểu mẫu ngắn, phải xong mới quay lại trang (sửa nhanh một dòng) | **cần tạo** `TaskDialog` | `dialog` | nội dung dài hoặc cần cuộn nhiều: mở trang riêng |
| Nội dung bổ trợ cạnh trang, giữ ngữ cảnh (bộ lọc trên điện thoại, chi tiết dòng ở admin) | **cần tạo** `SidePanel` | `sheet` (máy tính), `drawer` (điện thoại, kéo từ đáy) | là điều hướng chính: dùng `MobileNav` |
| Menu điện thoại | `MobileNav` | `sheet` (`SheetPopup` trần) | |
| Menu lớn của header | `MegaMenu` | `navigation-menu` | |
| Danh sách hành động của một mục (sửa, nhân bản, xoá) | **cần tạo** `RowActions` | `dropdown-menu` | chỉ 1–2 hành động: hiện nút thẳng |
| Nội dung giàu bấm mới mở (giải thích thông số, chọn ngày) | **cần tạo** `InfoPopover` | `popover` | chỉ một câu ngắn: `tooltip` |
| Một câu gọi tên nút chỉ có icon | **cần tạo** `IconHint` | `tooltip` | thông tin bắt buộc phải đọc: viết thẳng ra trang (tooltip không có trên cảm ứng) |
| Xem trước khi rê vào liên kết | không dùng ở public | `hover-card` | khách ELC đa số dùng điện thoại, không có hover |
| Thông báo kết quả thao tác | `notify` | `sonner` | lỗi biểu mẫu: `ErrorSummary` ngay trên form |

## Tìm và chọn
| Tình huống | Pattern ELC | shadcn bên dưới |
|---|---|---|
| Tìm toàn site theo mã model/tên (nút bung thành hộp, ⌘K) | `HeaderSearch` → **cần tạo** `SiteSearch` | `command` trong `dialog`, `kbd` |
| Ô nhập có gợi ý từ danh sách dài (chọn thương hiệu, danh mục ở admin) | **cần tạo** `Combobox` | `combobox` |
| Chọn một trong danh sách ngắn (≤ 7) | `ChoiceGroup`/`ChoiceRow` (`rows`) | `radio-group` |
| Chọn một trong danh sách vừa, trong form | `Field` + select | `select`; trên điện thoại cần chọn nhanh: `native-select` |
| Bật/tắt có hiệu lực ngay | **cần tạo** `SettingSwitch` | `switch` |
| Nhiều lựa chọn độc lập | `Field` + checkbox | `checkbox` |
| Lọc theo nhãn | **cần tạo** `FilterChips` | `toggle-group` |

## Biểu mẫu
| Tình huống | Pattern ELC | shadcn bên dưới |
|---|---|---|
| Một trường có nhãn, mô tả, lỗi | `Field` | `field`, `label`, `input`, `textarea` |
| Ô nhập kèm icon/nút/tiền tố (tìm kiếm, đơn vị tiền) | **cần tạo** trong `Field` | `input-group` |
| Mã một lần (đăng nhập) | **cần tạo** `OtpField` | `input-otp` |
| Tải tệp (bản vẽ) | `UploadRow` | |
| Trạng thái lưu | `SaveStatus` | `spinner` |

## Hiển thị nội dung
| Tình huống | Pattern ELC | shadcn bên dưới |
|---|---|---|
| Một khối của trang | `Pane` | `card` |
| Dòng có icon, tiêu đề, mô tả, hành động (danh sách liên hệ, tệp) | `rows` | `item` |
| Hỏi đáp, thông số gập theo nhóm | `SpecTable`; **cần tạo** `Faq` | `accordion`, `collapsible` |
| Chia nội dung cùng cấp thành tab | **cần tạo** `TabsBlock` | `tabs` |
| Không có dữ liệu, không có kết quả, 404 | `states`, `StatusPage` | `empty` |
| Đang tải | `states` | `skeleton` |
| Bảng dữ liệu admin | **cần tạo** `DataTable` | `table`, `pagination` |
| Phân trang danh sách public | **cần tạo** `Pager` | `pagination` |
| Ảnh sản phẩm, bộ ảnh | `Gallery`, `Media` | `carousel`, `aspect-ratio` |
| Biểu đồ (admin) | **cần tạo** | `chart` |
| Đường dẫn vị trí | `Breadcrumb` | `breadcrumb` |
| Nhãn trạng thái | trong `rows`/`states` | `badge` |

## Khung
| Tình huống | Pattern ELC | shadcn bên dưới |
|---|---|---|
| Header, chân trang public | `SiteHeader`, `SiteFooter` | `navigation-menu`, `separator` |
| Khung admin | **cần tạo** `AdminShell` | `sidebar` |

## Không dùng ở ELC (đã cài, chưa có tình huống)
`menubar`, `context-menu`, `resizable`, `scroll-area` (cuộn gốc của trình duyệt đủ dùng), `slider`, `calendar`, `avatar`, `button-group`, `direction`, `attachment`, `bubble`, `marker`, `message`, `message-scroller`. Muốn dùng: ghi tình huống vào bảng này trước.
