# tokens
> **Có ba nơi token, đừng nhầm.** FE cũ: `app/globals.css`. `v2/` (đóng băng từ 2026-12-08): `v2/app/globals.css`, mô tả ở phần dưới. **FE mới (rex): `shared/styles/rex.css`**, gắn qua `[data-ui="rex"]`, gồm cả token lưới pane (ngưỡng `--breakpoint-cards/visual/pane2/pane3/wide`, chiều cao `--pane-fill`, `--pane-half`, `--hero-h`, `--film-*`, hàng ba pane `--cards-*`, lưới tính năng `--feat-*`, ngưỡng `--breakpoint-compact`; ADR-0019). Việc giao diện mới đọc `rex.css`, không đọc phần `v2/` dưới đây. Phần dưới giữ nguyên làm lịch sử.

Token nằm ở **`v2/app/globals.css`** (nguồn duy nhất; thư mục này không giữ bản sao). Dưới đây là cách nó hoạt động.

Cơ chế:
- **Giá trị gốc thô là `--c-*`** (`--c-paper`, `--c-ink`, `--c-muted`, `--c-focus`, `--c-bad`/`ok`/`warn` và bản `-alt`) khai báo ở `:root` và `.dark`. Token dẫn xuất (`--paper`, `--ink`, `--muted-ink`, `--brand`, `--focus`, `--destructive`, `--status-*`, mọi token shadcn là `color-mix` từ chúng) được TÍNH LẠI trên `:root, .dark, .inverse`, vì `var()` được thay giá trị tại phần tử khai báo. Không làm vậy thì khối `.inverse` vẫn mang màu bản sáng.
- **`.inverse`** hoán đổi `--paper/--ink/--muted-ink/--focus/--destructive/--status-*` (dùng qua `Pane tone="inverse"`).
- **Một biến bo góc:** `--radius: 14px`; thang shadcn cho 8,4 / 11,2 / 14; nút 999.
- **Thang chữ** khai báo trong `@theme`: `text-d` (56), `text-h` (40), `text-l` (24); 16/14/12 dùng `text-base/sm/xs`. Letter-spacing đi kèm.
- **Chuyển động:** `--ease-out`, `--ease-sheet`, `--stagger`; hoạt ảnh `rise`, `draw`, `fade`.
- **Kính** (`.glass`): chỉ cho lớp nổi (thanh điều hướng dính, hộp thoại, popover), không cho nền trang.
- **Breakpoint:** `md` = 56rem.
Không thêm token mới ngoài file này.

## Cập nhật 2026-12-07: màu và liên kết
- `--brand` = `--ink` (đơn sắc). **`--focus`** (`#873ac2`/`#c989fe`) là token riêng cho vòng focus 2px (cách 2px) và `--focus-wash` cho mục điều hướng đang focus/chọn (`.nav-link`). `--ring` = `--focus`.
- **Liên kết** (`.link`, và `a` trong `.prose-elc`): chữ giữ ink; `text-decoration-color` đổi từ `--link-line` (ink 45% trên nền) sang ink khi hover, `transition: text-decoration-color 100ms`, `underline-offset: 3px`. Dùng component `patterns/link.tsx`.
- Khối `FALLBACK:BEGIN…END` ở cuối file do `v2/scripts/gen-fallback.mjs` sinh (17 token). Token đổi thì chạy `--write`.

## Cập nhật 2026-12-07: cấu trúc token, độ nổi, thang z, nút
- **`--shadow-float`** khai báo trong `@theme` (không dùng `@utility` box-shadow thô: nó đè mất vòng ring). Tailwind ghép nó với ring qua `--tw-shadow`. Ba lớp (viền mảnh 0,5px, lớp rộng, lớp sát) luôn ĐEN với độ đậm theo `--shadow-ring/wide/tight` (sáng 0,14/0,22/0,08; tối 0,6/0,5/0,2). Không dùng ink: ở nền tối ink là màu sáng nên bóng thành quầng sáng. Không cần khối fallback.
- **`--scrim`**: lớp phủ hộp thoại, LUÔN làm tối nền (0,2 sáng, 0,55 tối).
- **Thang z-index duy nhất** 10/20/40/50/60 = utility `z-raised/header/overlay/dialog/toast`. Cấm `-z-*` và giá trị tùy ý.
- **Thang cao nút/ô nhập** 32/40/48/56 (`xs/sm/default/lg`), icon cùng thang, tất cả viên thuốc; `Input` và `Select` cao 48 (mặc định) / 40.
- **Dòng cách bậc lớn** d/h = 1,25 (ADR-0010; số đo Linux cần 1,235).
- Khối `FALLBACK:BEGIN…END` nay phủ 19 token × (sáng, tối, đảo sáng, đảo tối) + bóng nổi; `gen-fallback --check` dung sai RGB ±2, alpha ±0,01.
