# Luồng trạng thái sản phẩm (admin)

Đo thật ngày 08/12/2026 trên dev (Go :8090, Next :3101) bằng tài khoản thử `@elc.test`. Nguồn quyền: `elc-go/internal/auth/domain/permission.go`, route: `elc-go/internal/product/presentation/routes.go`.

## Vai và quyền

| Vai (role) | Quyền Go | Làm được với sản phẩm |
|---|---|---|
| Nhân viên (`user`) | `content:write` | Tạo nháp, sửa (mọi trạng thái), gửi duyệt, khôi phục đã xoá, thêm/sửa FAQ |
| Quản trị (`admin`) | + `content:delete`, `content:publish` | Thêm: duyệt, trả về nháp (kèm lý do), ngừng bán, mở bán lại, xoá sản phẩm, xoá FAQ |
| Chủ (`super_admin`) | mọi quyền | Như quản trị |
| Khách (`member`) | không | `/admin` chuyển về trang chủ; API sửa trả 403 |

Giao diện chỉ hiện nút mà API sẽ cho phép (nhân viên không thấy Duyệt, Trả về, Ngừng bán, Xoá sản phẩm, Xoá FAQ).

## Activity: vòng đời một sản phẩm

```mermaid
stateDiagram-v2
    [*] --> draft: Thêm sản phẩm (nhân viên)
    draft --> proposed: Gửi duyệt (nhân viên)
    proposed --> draft: Trả về nháp + lý do (quản trị)
    proposed --> published: Duyệt và hiện (quản trị)
    published --> archived: Ngừng bán (quản trị)
    archived --> published: Mở bán lại (quản trị)
    draft --> deleted: Xoá (quản trị)
    proposed --> deleted: Xoá (quản trị)
    published --> deleted: Xoá (quản trị)
    archived --> deleted: Xoá (quản trị)
    deleted --> draft: Khôi phục (về trạng thái cũ)
    deleted --> published: Khôi phục (về trạng thái cũ)
```

- `deleted` là xoá mềm (`deleted_at`), không phải một giá trị `status`; khôi phục trả về đúng trạng thái lúc xoá. Danh sách ở `/admin/products/da-xoa`.
- Sửa nội dung không đổi trạng thái. Sửa khi **đang hiện** thì lên website ngay (không qua duyệt); thanh Lưu báo trước "lưu là khách thấy ngay".
- Lý do trả về giữ tới khi được duyệt (gửi lại vẫn còn): nháp hiện "Lý do bị trả về" cho người sửa, chờ duyệt hiện "Lần trước bị trả về vì" cho người duyệt.
- Trang công khai: chỉ `published` có trang (200); còn lại 404 (bảng `urls`). API công khai chỉ trả `published` cho người chưa đăng nhập (elc-go#94, chờ merge).

## Sequence: sửa và đổi trạng thái

```mermaid
sequenceDiagram
    actor NV as Nhân viên / Quản trị
    participant UI as Next admin (/admin/products/[id])
    participant SA as Server action (catalog/actions.ts)
    participant Go as Go API
    participant DB as Postgres
    participant Pub as Next công khai

    NV->>UI: Sửa các nhóm, bấm Lưu
    UI->>UI: Kiểm form (zod, thông số bắt buộc, biến thể)
    UI->>SA: updateProductAction(values)
    SA->>Go: PUT /products/{id} + Bearer token
    Go->>DB: UPDATE products (+ biến thể, thông số)
    DB-->>DB: trigger trg_url_ledger_update (bảng urls), trg_slug_redirect
    DB-->>Go: NOTIFY (đổi urls)
    Go-->>Pub: đẩy bảng urls mới (Next giữ trong bộ nhớ)
    Go-->>SA: 200 sản phẩm mới
    SA-->>UI: revalidatePath, toast "Đã cập nhật"
    UI->>UI: router.refresh, dựng lại form theo updatedAt

    NV->>UI: Gửi duyệt / Duyệt / Trả về / Ngừng bán / Mở bán / Xoá / Khôi phục
    UI->>SA: action tương ứng
    SA->>Go: POST /products/{id}/{submit|approve|reject|archive|unarchive|restore} hoặc DELETE
    Go->>Go: kiểm quyền (CanWrite/CanPublish/CanDelete) và trạng thái hợp lệ (400 nếu sai)
    Go->>DB: đổi status / deleted_at, trigger cập nhật urls
    Go-->>SA: 200 / 204, hoặc 403 / 400
    SA-->>UI: toast, refresh (Xoá: về /admin/products)
```

FAQ đi đường riêng: `ProductFaqPane` gọi `/admin/faqs` (thêm/sửa: `content:write`, xoá: `content:delete`), mỗi câu lưu riêng, không qua nút Lưu của sản phẩm.

## Kết quả kiểm theo vai (API)

| Bước | Nhân viên | Quản trị | Khách |
|---|---|---|---|
| Tạo nháp | 201 | 201 | 403 |
| Gửi duyệt (nháp) | 200 | 200 | 403 |
| Gửi duyệt lần 2 (đã chờ duyệt) | 400 | 400 | – |
| Duyệt, Trả về | 403 | 200 | – |
| Ngừng bán, Mở bán lại | 403 | 200 | – |
| Xoá sản phẩm | 403 | 204 | – |
| Khôi phục | 204 | 204 | 403 |
| Xoá FAQ | 403 | 204 | – |

## Còn chờ chủ dự án quyết
- Có muốn luật "sửa sản phẩm đang hiện phải duyệt lại" không (cần đổi Go, ADR). Hiện chỉ có cảnh báo.
- Lưu lịch sử nhiều lần trả về (hiện chỉ giữ lý do mới nhất).
