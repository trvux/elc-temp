# v2: app frontend mới của ELC

**Chưa chạy thật, chưa deploy.** Đây là app Next mới (shadcn, Base UI, bun) sẽ thay app ở gốc repo sau lát R4. Quyết định: ADR 0007 (`design-system/adr/`). Epic: #111.

- Nguồn sự thật về giao diện: thư mục `design-system/` (README, PRINCIPLES, DESIGN, rules/, tokens/, adr/). Đọc trước khi viết frontend ở đây.
- `v2/` có `package.json`, `tsconfig`, `eslint` riêng; gốc repo cố ý bỏ qua (`tsconfig`, `eslint`, `vitest`, `knip`, `deploy.yml`).
- Chạy: `cd v2 && bun install --frozen-lockfile && bun run dev` (vào bằng `localhost`).
- Không đụng `app/`, `shared/`, `modules/` của app cũ từ đây.
