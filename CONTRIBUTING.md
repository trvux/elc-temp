# Cách làm việc

Áp dụng cho mọi người và AI.

## Một việc đi như thế nào

issue → branch → commit → PR → CI xanh → review → squash merge → deploy

**Merge vào `main` là deploy lên server thật**, trừ PR chỉ đổi file `.md` hoặc thư mục `docs/`.

1. **Issue.** Hai dòng: chuyện gì, xong khi nào.
2. **Trình trước khi sửa** (ghi trong issue): code hiện chạy thế nào, khó ở đâu, định đổi gì.
3. **Branch** từ `main`: `feat/N-ten`, `fix/N-ten`, `docs/N-ten`, `refactor/N-ten` (N là số issue).
4. **Commit** theo [Conventional Commits](https://www.conventionalcommits.org/): `fix(seo): ...`.
5. **PR.** Tiêu đề cũng theo Conventional Commits.
6. **Review** do người không viết PR. PR do AI viết thì người duyệt.
7. **Squash merge** khi đã hiểu và CI xanh.

## Type và label của issue

Dùng chung với `elc-go`; luật và bảng vùng nằm ở `CONTRIBUTING.md` của repo đó (một chỗ để khỏi lệch nhau).

## PR

- Một việc mỗi PR, khoảng 300 dòng thay đổi trở xuống. Xoá hoặc di chuyển code thuần để PR riêng.
- Mô tả có: thứ tự đọc file; trước, sau, vì sao; đã kiểm gì; rủi ro và chỗ chưa kiểm; `Closes #N`.
- Chưa hiểu thì không merge.

## Code

- Viết thẳng: ít tầng, không thêm abstraction khi chỉ có một chỗ dùng.
- Comment giải thích *vì sao*, không kể lại code hay lịch sử sửa.
- Docs sai vì thay đổi của mình thì sửa trong cùng PR.
- Trước khi mở PR: `bun run build && bunx tsc --noEmit` (build trước: nó sinh `next-env.d.ts` mà `tsc` cần). `bun run lint` không được tăng số lỗi.

## Chặn đẩy thẳng `main`

GitHub gói Free không bảo vệ được `main` của repo private, nên có hai lớp:

- Trên máy, **mỗi người bật một lần sau khi clone**: `git config core.hooksPath .githooks`
- Trên GitHub Actions: commit không đến từ PR đã merge thì không được deploy.

Hai lớp này chặn nhầm lẫn, không chặn được người cố tình lách.

### Deploy bị chặn vì có commit đẩy thẳng

Mọi lần deploy sau đó đều đỏ, kể cả khi đã revert, vì commit vẫn nằm trong lịch sử. Cách gỡ:

1. Đọc commit mà log của `verify` nêu tên. Nội dung sai thì revert bằng một PR và merge trước.
2. Vào Actions → Deploy to VPS → Run workflow trên `main`. Lần chạy tay này không kiểm PR.
3. Sau khi nó xanh, các PR tiếp theo deploy bình thường.

Chỉ chạy tay khi đã đọc hết những gì sắp lên server.

## Rollback

Revert PR bằng một PR mới rồi merge.
