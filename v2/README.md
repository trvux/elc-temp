# v2: app frontend mới của ELC

**Chưa chạy thật, chưa deploy.** Đây là app Next mới (shadcn, Base UI, bun) sẽ thay app ở gốc repo sau lát R4. Epic: #111.

- **Nguồn sự thật về giao diện** là thư mục `design-system/` (README, PRINCIPLES, DESIGN, rules/, tokens/, adr/; ADR 0007 nói về `v2/`). Hiện nó nằm **ngoài repo** (`ELC/design-system/`) và sẽ vào repo ở #113; tới lúc đó đọc từ bản ngoài repo.
- `v2/` có `package.json`, `tsconfig`, `eslint`, `bun.lock` riêng. Gốc repo cố ý bỏ qua `v2/`: `tsconfig.json`, `eslint.config.mjs`, `vitest.config.ts`, `knip.json`, script `madge` trong `package.json`, `@source not "../v2"` trong `app/globals.css` (không có dòng này, Tailwind của app cũ nhặt class của `v2/` và CSS production của app cũ đổi), `paths-ignore` và khóa cache trong `deploy.yml`.
- Chạy: `cd v2 && bun install --frozen-lockfile && bun run dev` (cổng 3000 mặc định; app cũ dùng 3100). Vào bằng `localhost` hoặc `127.0.0.1`.
- Không đụng `app/`, `shared/`, `modules/` của app cũ từ đây.
- Cần Node >= 20.11 (`import.meta.dirname` trong `next.config.ts`).
