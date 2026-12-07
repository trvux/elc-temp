# v2: app frontend mới của ELC

**Chưa chạy thật, chưa deploy.** Đây là app Next mới (shadcn, Base UI, bun) sẽ thay app ở gốc repo sau lát R4. Epic: #111.

- **Nguồn sự thật về giao diện** là `design-system/` **trong repo này** (README, PRINCIPLES, DESIGN, rules/, adr/). Bản `ELC/design-system/` ngoài repo đã cũ, không đọc.
- **Ba tầng component (ADR-0014):** `components/ui/` = shadcn đã sửa theo token Rex, **dùng thẳng** cho control đơn lẻ (lý do mỗi chỗ sửa ở `ui.lock.json`); `components/patterns/` = khối ghép nhiều thứ (không vỏ bọc 1-1); `components/features/` = khối có dữ liệu/nghiệp vụ. Chọn theo `design-system/rules/chon-component.md`.
- `v2/` có `package.json`, `tsconfig`, `eslint`, `bun.lock` riêng. Gốc repo cố ý bỏ qua `v2/`: `tsconfig.json`, `eslint.config.mjs`, `vitest.config.ts`, `knip.json`, script `madge` trong `package.json`, `@source not "../v2"` trong `app/globals.css` (không có dòng này, Tailwind của app cũ nhặt class của `v2/` và CSS production của app cũ đổi), `paths-ignore` và khóa cache trong `deploy.yml`.
- Chạy: `cd v2 && bun install --frozen-lockfile && bun run dev` (cổng 3000 mặc định; app cũ dùng 3100). Vào bằng `localhost` hoặc `127.0.0.1`.
- **Một issue một worktree:** `v2/scripts/worktree.sh feat/123-ten-ngan` (từ gốc repo) tạo worktree từ `origin/main` và cài phụ thuộc thật. Không symlink `node_modules` (Turbopack hỏng). Mỗi PR tách thẳng từ `main`, không xếp chồng PR (squash merge làm PR chồng xung đột).
- **Kiểm:** `bun run selftest` (chốt chặn đỏ đúng trên ca sai) và `bun run verify` (tự build nếu chưa có; muốn đo bản mới thì `bun run build` trước; cổng `VERIFY_PORT`, mặc định 3299). Trình duyệt đo: Chrome, không có thì Helium, rồi Chrome for Testing; ép bằng `CHROME_PATH`.
- **Nhìn trước khi báo:** `node scripts/shoot.mjs http://localhost:<cổng> /mau/khung <thư-mục>` chụp sáng/tối, máy tính/điện thoại, menu mở.
- Không đụng `app/`, `shared/`, `modules/` của app cũ từ đây.
- Cần Node >= 20.11 (`import.meta.dirname` trong `next.config.ts`).
