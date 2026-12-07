# Kế hoạch: dữ liệu có cấu trúc cho dự án và pSEO

**Status:** MỘT PHẦN BỊ THAY THẾ (cập nhật 2026-11-06). P2 ("không thêm cột facts", cột `headline`) bị đảo bởi `docs/project-structured-facts.md`: các cột facts có kiểu đã được thêm (migration `000011`) và `headline` bị bỏ vì từng bài được viết lại. P0 đã chạy trên production; P4 đã hủy. P1 (CSV trích) và P3 (`seo.ts`, `seo-proposal.csv`) chỉ còn là công cụ gợi ý. Đọc tài liệu mới trước khi làm gì tiếp. Trạng thái cũ (2026-10-29): D1, D2, D3, D8 đã chốt; D4, D5 không áp dụng.
**Người thực thi:** một phiên Claude CLI khác (cùng người dùng, mở ở terminal khác), không có ngữ cảnh hội thoại. Tài liệu này tự đủ. Mọi con số dưới đây đo trên production ngày 2026-10-29 (cách đo ở phụ lục B), đo lại trước khi dựa vào.

## 0. Quy tắc cứng cho phiên thực thi (đọc trước khi làm gì)

1. **Không commit, không push** khi chưa có xác nhận rõ của người dùng. Stage, mô tả diff, chờ.
2. **Ghi vào DB production** (UPDATE, INSERT, ALTER, CREATE) chỉ khi người dùng đã duyệt đúng thao tác đó trong hội thoại này. Đọc (SELECT) qua `ssh vps-elc` thì tự do. Mỗi lần ghi bắt buộc: bảng sao lưu trong DB, một transaction, guard số hàng (lệch là tự hủy), kiểm tra lại trước `commit`, rồi `pg_dump` bảng sao lưu ra `/root/` trên VPS. Mẫu hoàn chỉnh ở phụ lục A. Nếu bị chặn quyền, **dừng và báo người dùng**, không tìm đường vòng.
3. **Không chạy `next build` trong thư mục `elc-temp`** khi người dùng đang chạy `bun dev` (làm dev server không nhận file mới). Kiểm tra trên bản sao: `rsync -a --exclude node_modules --exclude .next --exclude tmp ./ <scratch>/elc-copy/ && cp -cR node_modules <scratch>/elc-copy/node_modules`, rồi `next dev -p 3303` hoặc build ở đó. Không tắt dev server của người dùng (cổng 3001) và không đụng API Go (cổng 8090) đang chạy cho họ.
4. **Go (`elc-go`)**: nạp skill `samber/cc-skills-golang@golang-how-to` trước khi sửa. Migration theo từng module: `make migrate-up module=project` (bảng theo dõi `schema_migrations_project`); file kế tiếp là `internal/project/migrations/000010_*.up.sql` + `.down.sql` (hiện tới `000009`). Quy ước `Update(input)` áp dụng lười (chỉ khi đã sửa entity đó). Cập nhật `Status` của RFC/doc trong cùng commit hoàn thành việc.
5. **Giao diện (`elc-temp`)**: chỉ tag HTML + `type-*` (xem `docs/typography-strangler-plan.md`), không `text-<size>`/`font-<weight>`/`leading`/`tracking`. Cấu trúc: mục chỉ là link thì `ul > li > a` (không heading); mục có nội dung bên dưới thì `h3` trong `li`; mỗi trang đúng một `h1`; không nhảy cấp; không `sr-only`. Kiểm outline bằng cách in `h1..h6` trong `<main>` của trang đã render.
6. **Test** cho mọi thay đổi hành vi (Go: `internal/project/application/project_test.go` + `fake_repository_test.go`; FE: vitest, file `__tests__/*.test.ts`). 3 test ở `modules/catalog/__tests__/domain/validators.test.ts` đã fail từ trước, không phải của bạn.
7. **Nginx**: mọi URL mới phải được cho phép, nếu không là 410. `scripts/nginx-live/live.py` sinh `/etc/nginx/conf.d/elc-live.conf` từ DB mỗi 2 phút (timer trên VPS); bảng/tiền tố nó biết nằm ở dict `PREFIX`. Ngoài ra `shared/proxy.ts` (bước 3) **chuyển hướng mọi URL `/du-an/` có từ 2 segment trở lên về segment cuối** (rule cho taxonomy cũ): URL tổng hợp nhiều segment sẽ bị nuốt, xem D4.
8. Trả lời người dùng bằng tiếng Việt, diagram ASCII thuần (không ký tự box-drawing Unicode).

## 1. Bối cảnh và mục tiêu

Tiêu đề (`projects.title`, đang là `h1`) của 71 dự án là một câu kể công việc dài ("Điện máy ELC hoàn thành hệ thống máy lạnh Daikin Likenew cho Trung tâm hội nghị tiệc cưới Onni House – Tô Ký, Hóc Môn"), không khớp cụm khách tìm ("lắp máy lạnh nhà hàng tiệc cưới Hóc Môn"). Người dùng muốn bóc dữ liệu có cấu trúc (khu vực, loại công trình, hệ thống, thương hiệu, quy mô, năm) khỏi mỗi dự án rồi dùng nó để (a) sinh `h1`/meta đúng intent, (b) về sau sinh các trang tổng hợp (pSEO).

Mục tiêu đo được (đặt ngưỡng cuối mỗi pha ở mục 5):
1. 71/71 dự án có `province`, `district` (nếu có), `systems`, `brands`, `completed_at` đã chuẩn hóa và được người dùng duyệt.
   (Meta title: thay toàn bộ 71 cái hiện có bằng bản sinh theo pSEO, không có tên thương hiệu. Xem D2, D8.)
2. 71/71 dự án có `headline` (h1) duy nhất, <= 80 ký tự, chứa hệ thống + khu vực.
3. 0 dự án có tiêu đề lặp ở đầu nội dung.
4. Không làm trang tổng hợp (D1); pSEO chỉ áp lên trang chi tiết dự án.

## 2. Hiện trạng đo được (production, 2026-10-29)

| Mục | Số đo |
|---|---|
| Dự án (`projects`, `deleted_at is null`) | 71, đều `is_published` |
| Cột có sẵn | `title, slug, description jsonb (TipTap), meta_title, meta_description, project_type_id, client_name, location, completed_at, testimonial_quote, testimonial_author, images jsonb, title_align, is_featured, order_index` |
| `location` có giá trị | 66/71, nhưng độ chi tiết lộn xộn: "Quận 7, TP.HCM", "Quận 2", "phường Long Phước", "Long An", "Thủ Dầu Một", "Củ Chi", tên địa điểm ("Đại học Nông Lâm, TP.Thủ Đức") |
| `client_name`, `completed_at`, `testimonial_*` | **0/71** (rỗng toàn bộ) |
| `project_type_id` | 71/71: Cơ sở kinh doanh 13, Nhà phố 10, Vui chơi giải trí 9, Nhà hàng/Trung tâm tiệc cưới 8, Biệt thự 7, Công trình công nghiệp 6, Chung cư 6, Văn phòng 5, Trụ sở cơ quan 4, Cơ sở giáo dục 2, Y tế 1, Showroom 0, Căn hộ dịch vụ 0 |
| `meta_title` / `meta_description` | 69/71 có; `meta_title` dài 0..69 (trung vị 60). **Kiểu viết `meta_title`**: 47 bắt đầu bằng "ELC ..." (viết hoa từng chữ, ví dụ "ELC Thi Công Điều Hòa Âm Trần Và Khí Tươi Cho Nhà Phố Quận 5"), 14 có "ELC" nhưng không ở đầu ("... \| ELC"), 7 không có "ELC", 2 rỗng, 1 bắt đầu bằng "Điện máy ELC". Tức thương hiệu đang đứng đầu ở phần lớn; quyết định D8 là bỏ hẳn tên thương hiệu khỏi `meta_title` của dự án. Trang thật dùng đúng `meta_title` làm `<title>` (không thêm hậu tố) |
| `title` (đang là h1) | dài 64..158 ký tự, trung vị 110, p90 129; **55/71 bắt đầu bằng "Điện máy ELC hoàn thành"** |
| Bảng thông tin chuẩn trong thân bài | 68/71 có node `table`. Nhãn dòng (cột 1) có biến thể: "Tên dự án" (53), "Đơn vị thực hiện" (52), "Địa điểm" (51), "Hạng mục thi công" (49), "Quy mô thiết bị" (47), "Ngày hoàn thiện" (22) / "Thời gian hoàn thành" (20), và 15 dự án dùng bộ nhãn có emoji ("📍 Tên dự án", "🏗️ Đơn vị thực hiện", "🏢 Địa điểm", "🛠️ Hạng mục thi công", "📅 Ngày hoàn thành" (14), tiêu đề bảng "Thông tin dự án") |
| Hệ tag của dự án | bảng `tags` và `project_tags` tồn tại (migration `000004`) nhưng **0 hàng**, chưa từng dùng |
| Tiêu đề lặp ở đầu `description` | **70/71** có node đầu tiên là heading trùng đúng chữ với `title`; 1 hàng gần giống (slug `dien-may-elc-hoan-thanh-he-thong-may-lanh-daikin-likenew-cho-hoi-quan-nong-lam-dai-hoc-nong-lam-tpthu-duc`); 1 heading rỗng |
| Độ trùng nội dung giữa các trang chi tiết | mẫu 2 trang (Onni House, MobiFone 80 Nguyễn Du): ~880 và ~910 từ thân bài, **4.9%** cụm 6 từ liền nhau trùng, 11 đoạn giống y hệt nhưng chỉ là nhãn bảng. Mẫu nhỏ: P1 phải đo lại trên cả 71 |
| Mã nguồn liên quan | Go: `elc-go/internal/project/{domain,application,infrastructure,presentation}`; FE: `modules/project/`, `app/(public)/du-an/[slug]/page.tsx` (`generateMetadata` dùng `project.metaTitle \|\| title \| SITE_NAME`; `SEOSchema.getProject` đã nhận `location`, `clientName`, `completedAt`), `modules/project/presentation/resolveProjectPath.ts` (tra bảng `urls` theo đường dẫn `/du-an/{slug}`: `project_type` hoặc `project`), `app/sitemap/posts.xml/route.ts` |
| Đã làm trước đó | xóa tiêu đề lặp ở 91 bài tin tức + 1 trang + 3 heading rỗng (bảng sao lưu `content_dedupe_backup_20261029`, `content_empty_heading_backup_20261029`; file `/root/content_*_20261029.sql` trên VPS) |

## 3. Review ý tưởng

**Đúng, giữ:**
- Trang chi tiết dự án **không bị trùng lặp hay mỏng** (mẫu: 4.9% trùng, ~900 từ riêng). pSEO ở đây không tạo thêm rủi ro đó; việc cần làm là sinh lại `h1`/meta từ trường dữ liệu.
- Dữ liệu nguồn đã nằm sẵn trong bảng thông tin của chính bài (68/71), nên "bóc tách" là đọc dữ liệu có cấu trúc, không phải đoán từ câu tiêu đề.

**Rủi ro thật nằm ở những thứ pSEO *thêm vào*:**

| Rủi ro | Vì sao | Chặn bằng |
|---|---|---|
| Trang tổng hợp mỏng | Chỉ 71 dự án; tổ hợp (loại x khu vực x hệ thống) phần lớn chỉ có 1 đến 2 dự án | Ngưỡng >= 3 dự án đã bị bỏ (D5); thay bằng >= 300 từ nội dung riêng và không trùng tập dự án; không đạt thì không sinh trang (để 410 theo allowlist), không chỉ `noindex` |
| Văn bản sinh từ khuôn giống nhau | 71 `h1` chỉ khác 3 từ thành văn bản trùng | Lưu `headline` đã duyệt từng dòng, kiểm duy nhất; thân bài vẫn là bài thật |
| Tranh từ khóa | Nhiều dự án cùng nhắm "máy lạnh nhà hàng" | Trang tổng hợp gom intent đó; chi tiết dự án nhắm tên dự án + khu vực |
| Mất xếp hạng khi đổi URL | Slug dài đã có lịch sử, từng mất hạng sau migration | **Không đổi slug** (D6) |
| Dữ liệu chuẩn hóa sai lan ra mọi trang | Địa danh lộn xộn, tên hành chính đã đổi sau sáp nhập | Pha duyệt tay bắt buộc (P1), lưu cả giá trị gốc lẫn đã chuẩn hóa |
| URL tổng hợp bị `proxy.ts` nuốt | Rule `/du-an/` nhiều segment redirect về segment cuối | Dùng slug phẳng một segment (D4) |

## 4. Quyết định (cần người dùng chốt trước pha tương ứng)

| # | Quyết định | Khuyến nghị | Chặn pha |
|---|---|---|---|
| D1 | pSEO áp lên trang chi tiết hay trang tổng hợp | **ĐÃ CHỐT (người dùng, 2026-10-29): áp lên trang chi tiết** (sinh `headline`/meta từ trường). **KHÔNG làm trang tổng hợp**: P4 bị hủy. P3 hết bị chặn | P3, P4 |
| D2 | Meta title của dự án | **ĐÃ CHỐT (người dùng, 2026-10-29): bỏ toàn bộ 71 `meta_title` hiện có, sinh lại theo pSEO, không hậu tố thương hiệu (D8)** bằng hàm thuần `buildProjectSeo`, lưu vào cột sau khi người dùng duyệt đề xuất. Không giữ cái cũ dù "đạt kiểm". Lúc hiển thị chỉ dùng hàm đó làm fallback khi cột rỗng (dự án mới). Không tính lúc request. **"Xóa" phải là thay thế nguyên tử trong cùng một transaction** (cũ -> mới), tuyệt đối không để cột rỗng ngoài production: khi `meta_title` rỗng trang rơi về `<tên dài> \| Điện máy ELC` (trung vị 110 ký tự trước hậu tố) | P3 |
| D8 | Hậu tố thương hiệu trong `meta_title` | **ĐÃ CHỐT (người dùng, 2026-10-29): không có hậu tố thương hiệu**, không "\| Điện Máy ELC", không "\| ELC", không "ELC" ở đầu. `meta_title` chỉ gồm nội dung (hệ thống + loại công trình/địa điểm + khu vực), toàn bộ <= 60 ký tự dành cho từ khóa. Khác với tiêu đề trang chủ/RFC intent (có "\| Điện Máy ELC"); tên thương hiệu trên kết quả tìm kiếm do Google lấy từ tên website (`SEOSchema.getWebSite()` trong `app/(public)/layout.tsx`), nên không cần lặp trong từng title | P3 |
| D3 | Quy ước địa danh (tên cũ "Quận 7" hay tên mới sau sáp nhập "Phường ...") | **ĐÃ CHỐT (người dùng, 2026-10-29): dùng tên cũ, trước sáp nhập** ("Quận 7", "Quận Gò Vấp"). Không đổi sang tên mới. Bối cảnh: trang web đã có cả hai (JSON-LD tổ chức dùng "Phường Gò Vấp", dự án dùng "Quận Gò Vấp"). Chọn **tỉnh/thành** làm cấp bắt buộc (ổn định), quận/huyện là cấp tùy chọn, ghi rõ nguồn | P1 |
| D4 | URL trang tổng hợp | **KHÔNG ÁP DỤNG** (D1: không làm trang tổng hợp) | - |
| D5 | Ngưỡng tạo trang tổng hợp | **KHÔNG ÁP DỤNG** (D1: không làm trang tổng hợp) | - |
| D6 | Đổi slug dự án | **Không** (không có lợi ích SEO tương xứng rủi ro mất hạng) | - |
| D7 | Số phận cột `title` | Giữ làm tên nội bộ và `name` trong JSON-LD; `h1` dùng `headline ?? title` | P3 |

## 5. Các pha

```
P0 dọn rác -> P1 trích dữ liệu (chỉ đọc) -> P2 schema + nhập -> P3 headline/meta -> P5 đo (P4 đã hủy)
 (chờ duyệt)   (người dùng duyệt CSV)       (ghi DB: duyệt)     (ghi DB: duyệt)     (liên tục)
```

### P0. Xóa tiêu đề lặp và heading rỗng ở dự án (ĐÃ CHẠY 2026-10-29)

- **Trạng thái:** đã chạy trên production sau khi người dùng duyệt: 70 hàng cập nhật, bảng sao lưu `content_dedupe_projects_backup_20261029` (70 hàng), dump ở `/root/content_dedupe_projects_backup_20261029.sql` trên VPS. Đã kiểm 4 trang thật ngẫu nhiên bằng curl: `h1` rồi các `h2` thật, không còn `h1` lặp.

- **Việc:** chạy script ở phụ lục A (70 hàng + 1 heading rỗng). Hàng gần giống (Nông Lâm) **không** nằm trong đợt này.
- **Độc lập với P1+**, an toàn, làm ngay được nếu người dùng nói "chạy".
- **Nghiệm thu:** 0 hàng có node đầu là heading trùng `title`; 0 heading rỗng ở `projects.description`; `updated_at` giữ nguyên; trang thật `https://dienmayelc.com.vn/du-an/<slug>` chỉ còn `h1` rồi các `h2` thật.
- **Hoàn tác:** `update projects p set description = b.description_before ... from content_dedupe_projects_backup_20261029 b`.

### P1. Trích dữ liệu (ĐÃ SINH CSV 2026-10-29, CHỜ NGƯỜI DÙNG DUYỆT)

- **Trạng thái:** `scripts/extract-project-facts.py` (chỉ đọc) đã sinh `docs/pseo-projects/extraction-proposal.csv`, 71 dòng. Không trích `unit_count`/`total_hp` (xem P2). Điền: type 71, province 68, district 43, venue_name 68, systems 71, brands 56, completed_at 68; confidence high 62 / medium 3 / low 6. Chạy lại script được (idempotent). **Còn chờ sếp trả lời** (2026-10-29): địa điểm của 3 bài BMT, Shop Dr. Sữa, Loca Cafe; ngày hoàn thành của 3 bài không có bảng (Feliz en Vista Quận 2, kho xoài Long An, biệt thự Thủ Dầu Một); Long Phước ghi "TP. Thủ Đức" hay "Quận 9". Ô trống giữ nguyên đến khi có câu trả lời.

- **Việc:** viết script (Python hoặc Go, đặt ở `elc-go/cmd/extract-project-facts/` hoặc `elc-temp/scripts/`) đọc 71 dự án qua `ssh vps-elc`, xuất `docs/pseo-projects/extraction-proposal.csv` gồm:
  `id, slug, type_slug, location_raw, province, district, venue_name, systems[], brands[], unit_count, total_hp, completed_at, completed_precision, confidence, source_fields, notes`.
- **Nguồn theo thứ tự ưu tiên:** (1) `projects.location`; (2) dòng "Địa điểm" trong bảng thông tin (chuẩn hóa nhãn: bỏ emoji, so khớp không phân biệt hoa thường: "địa điểm"); (3) tiêu đề ("tại ..."). `systems`/`brands`/`unit_count`: dòng "Hạng mục thi công" + "Quy mô thiết bị". `completed_at`: nhãn "Ngày hoàn thành/hoàn thiện" hoặc "Thời gian hoàn thành" (có giá trị kiểu "Tháng 07/2025": lưu ngày 01 và đặt `completed_precision = month`). `venue_name`: dòng "Tên dự án" đã bỏ tiền tố "Cung cấp & lắp đặt hệ thống điều hòa không khí".
- **Từ vựng có kiểm soát** (khởi đầu từ dữ liệu thật, người dùng bổ sung): hệ thống = `cassette-am-tran`, `giau-tran-noi-ong-gio`, `treo-tuong`, `ap-tran`, `tu-dung`, `vrv`, `multi`, `cap-khi-tuoi-thu-hoi-nhiet`, `loc-khi`, `tach-am`; thương hiệu = Daikin, LG, Panasonic, Reetech, Samsung, Toshiba, Midea, Menred (Hagisu). Giá trị ngoài từ vựng phải đánh dấu `confidence=low`, không tự thêm.
- **Quy tắc trích:** quy tắc tất định trước, chỉ dùng phán đoán của mô hình cho các dòng quy tắc không giải được, và luôn ghi `source_fields` + `confidence`. Không tự suy ra thông tin không có trong nguồn.
- **Đo lại trên cả 71:** độ trùng nội dung giữa các cặp trang (cụm 6 từ), để xác nhận kết luận "không trùng" từ mẫu 2 trang.
- **Nghiệm thu:** CSV đủ 71 dòng; báo cáo tỷ lệ điền từng cột; danh sách dòng `confidence=low`. **Người dùng duyệt/sửa CSV**; chỉ dòng đã duyệt mới sang P2.

### P2. Schema và nhập dữ liệu (ghi DB: cần duyệt)

Khảo sát 71 bài (2026-10-29) cho thấy chỉ cần 3 dữ liệu để sinh `headline`/meta (loại công trình, hệ thống, khu vực), nên **không thêm cột facts và không thêm index**. Facts chỉ là bước trung gian trong CSV ở P1.

- **Migration Go** `000010_add_project_headline`: một cột `headline text` trên `projects`. Không `province`, `district`, `venue_name`, `systems`, `brands`, `unit_count`, `total_hp`, `completed_precision`, không index GIN/`province`.
- **Điền `completed_at`** (cột có sẵn, đang 0/71) từ dòng "Ngày hoàn thành/hoàn thiện/Thời gian hoàn thành" của bảng thông tin (khoảng 66 bài; "Tháng 07/2025" -> ngày 01). Không điền `client_name`.
- **Go**: `domain/types.go`, `application/{create,update,get}_project.go`, `infrastructure/postgres_repository.go`, `presentation/dto.go`, test trong `project_test.go`.
- **FE**: `modules/project/domain/{types,validators}.ts`, form admin `ProjectManagement.tsx` (thêm trường `headline`).
- **Nhập** `headline`, `meta_title`, `completed_at` đã duyệt bằng script có `--dry-run`, bảng sao lưu, transaction, guard số hàng (mẫu phụ lục A).
- **Nghiệm thu:** `make migrate-up`/`migrate-down` sạch trên DB local; test Go + vitest xanh; sao lưu khôi phục được.

### P3. `headline` và meta (ĐÃ SINH CSV ĐỀ XUẤT 2026-10-29, CHỜ NGƯỜI DÙNG DUYỆT; chưa ghi DB)

- **Trạng thái:** `modules/project/domain/seo.ts` (+ `__tests__/domain/seo.test.ts`, 8 test xanh) và `scripts/generate-project-seo.ts` đã có; sinh `docs/pseo-projects/seo-proposal.csv`. headline 70/71 duy nhất (<= 80), meta_title 70/71 duy nhất (<= 60), 0 chứa "ELC". 1 cặp trùng: hai bài shop thời trang Long Khánh (cùng ngày 19/05/2022, "Daikin" và "Daikin Inverter") có vẻ là cùng một công trình đăng hai lần, chờ người dùng quyết. Chưa nối vào trang (`generateMetadata`, `h1`) và chưa có cột `headline` (P2).

- **Hàm thuần dùng chung** `buildProjectSeo(fields)` (FE `modules/project/domain/seo.ts`, có test): trả `headline`, `metaTitle`, `metaDescription`. Ràng buộc: `headline` <= 80 ký tự; `metaTitle` <= 60 ký tự, bắt đầu bằng từ khóa (hệ thống/loại công trình), **không chứa tên thương hiệu "ELC" ở bất kỳ vị trí nào** (D8), viết hoa như câu thường (không viết hoa từng chữ); cả hai chứa hệ thống + khu vực; **không** chứa "Điện máy ELC hoàn thành"; mỗi dự án có biến thể câu khác nhau theo trường có sẵn, không chỉ đổi 3 từ trong một khuôn duy nhất.
- **Quy trình (không có traffic nên đổi cả 71 bài một lượt, không cần thử từng nhóm):** script áp hàm cho 71 dự án ra `docs/pseo-projects/seo-proposal.csv` (cột: id, slug, title cũ, headline đề xuất, meta_title cũ/đề xuất, meta_description cũ/đề xuất, lý do). Người dùng duyệt, rồi nhập vào `headline` **và `meta_title` cho cả 71 dự án trong một transaction** (sao lưu `meta_title` cũ; xem D2). `meta_description` **không đổi** ở đợt này (người dùng chỉ nêu `meta_title`), trừ 2 dòng đang rỗng được điền từ hàm; muốn sinh lại cả `meta_description` thì thêm quyết định riêng.
- **Trang chi tiết:** `h1` = `headline ?? title`; `generateMetadata` dùng `metaTitle ?? buildProjectSeo(...).metaTitle`; JSON-LD `name` giữ là `title` (D7). **Không đổi slug.** Admin có nút "gợi ý" gọi cùng hàm cho dự án mới.
- **Nghiệm thu:** 71/71 `headline` duy nhất và <= 80 ký tự; 71/71 `meta_title` duy nhất, <= 60 ký tự, 0 cái chứa "ELC" (không phân biệt hoa thường); test `buildProjectSeo` (gồm các ràng buộc trên); outline mỗi trang vẫn 1 `h1`; so HTML production trước/sau chỉ khác `h1`, `<title>`, meta, JSON-LD.
- **Hoàn tác:** đặt `headline = null` (trang tự rơi về `title`); `meta_*` khôi phục từ bảng sao lưu.

### P4. Trang tổng hợp (ĐÃ HỦY theo D1, không làm; nội dung dưới đây chỉ để tham khảo)

- **Sinh tổ hợp** từ dữ liệu P2: loại công trình (đã có trang `/du-an/<type>`) x khu vực x hệ thống. Không có ngưỡng số dự án tối thiểu (D5); xem danh sách tổ hợp và số dự án mỗi tổ hợp **trước** khi viết route nào, trình người dùng.
- **Lưu trữ:** bảng `project_landings` (`slug`, `filters jsonb`, `title`, `meta_title`, `meta_description`, `content jsonb`, `is_published`), đăng ký `slug_registry` (D4), sinh bởi script có thể chạy lại (idempotent), nội dung chỉnh sửa được ở admin.
- **Mỗi trang phải có nội dung riêng ngoài danh sách:** tổng số công trình và tổng công suất/số máy tính từ dữ liệu thật, khoảng năm thực hiện, danh sách khu vực con, một đoạn mở đầu viết cho tổ hợp đó (không phải một câu khuôn đổi từ). JSON-LD `CollectionPage` + `ItemList`.
- **Hạ tầng:** thêm bảng vào `PREFIX`/`PUBLISHED` trong `scripts/nginx-live/live.py` (và test), thêm vào `app/sitemap/posts.xml/route.ts`, `llms.txt`; liên kết từ trang loại dự án và từ mỗi dự án thuộc tổ hợp (liên kết nội bộ hai chiều); canonical tự tham chiếu; trang dưới ngưỡng không tồn tại (410).
- **Nghiệm thu:** mọi trang tổng hợp có >= 1 dự án thật và >= 300 từ nội dung riêng; không có hai trang tổng hợp có cùng tập dự án; mỗi URL trong sitemap trả 200 và có trong allowlist; test live.py; outline đúng.
- **Hoàn tác:** `is_published = false` (allowlist tự trả 410 sau tối đa 2 phút).

### P5. Đo

- Chụp baseline **trước P3**: GSC theo trang cho `/du-an/*` (28 ngày; dữ liệu đã kéo nằm ở `~/Documents/ELC/seo-audit/data` nếu còn mới, nếu không kéo lại), số trang `/du-an/*` đã lập chỉ mục, xếp hạng vài cụm mục tiêu ("lắp máy lạnh âm trần nhà hàng", "máy lạnh văn phòng + khu vực").
- Đo lại sau 4 và 8 tuần. Lưu ý traffic hiện nhỏ: dùng số lượt hiển thị và trạng thái lập chỉ mục làm chính, không kết luận từ vài lượt nhấp.
- **Điều kiện dừng** (người dùng chốt số): nếu hiển thị hoặc lượt nhấp của `/du-an/*` giảm bền vững so baseline sau khi đổi `h1`/title, hoàn tác `headline` về `title` theo P3.

## 6. Việc không làm

- Không đổi slug dự án. Không sinh trang tổng hợp dưới ngưỡng. Không sinh văn bản thân bài bằng khuôn.
- Không động vào sản phẩm (`products.description`): 3 hàng lặp đúng chữ và 129 hàng mở đầu bằng "tên sản phẩm + mô tả" cần xem từng trang khi làm lát sản phẩm, không thuộc kế hoạch này.
- Không sửa tiêu đề "gần giống" ở 3 bài tin tức (`mua-nang-nong-cao-diem-...`, `thuc-trang-o-nhiem-khi-thai-nha-kinh-...`, `tuong-lai-cua-nganh-hvac-...`) và 1 dự án Nông Lâm: để người dùng quyết.
- Không dùng hệ tag (`tags`, `project_tags`) cho facts: nó chưa dùng, thiếu kiểu dữ liệu (số lượng, công suất) và truy vấn theo tổ hợp; cột có kiểu rõ ràng ở P2 phù hợp hơn.

## Phụ lục A. Mẫu ghi production (P0), dùng làm khuôn cho P2/P3

Chạy qua: `ssh vps-elc 'docker exec -i elc-postgres sh -c '"'"'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -A -F" | " -P footer=off'"'"'' < file.sql`.
Sau khi `commit`: `ssh vps-elc 'docker exec elc-postgres sh -c '"'"'pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" -t <bảng_sao_lưu>'"'"' > /root/<bảng_sao_lưu>.sql'`.
Lý do tắt trigger: `projects` có trigger tự cập nhật `updated_at`; tắt trong transaction để không đẩy `dateModified`/`lastmod` của 70 trang lên "hôm nay" khi nội dung không đổi nghĩa.

```sql
\set ON_ERROR_STOP on
begin;

do $$ begin
  if exists (select 1 from pg_trigger where tgrelid='projects'::regclass and not tgisinternal and tgenabled <> 'O') then
    raise exception 'projects has triggers in a non-default state';
  end if;
end $$;

create table content_dedupe_projects_backup_20261029 (
  id uuid primary key, slug text, title text, description_before jsonb not null,
  updated_at_before timestamptz, is_dup boolean not null, empty_headings int not null,
  taken_at timestamptz not null default now());

insert into content_dedupe_projects_backup_20261029 (id,slug,title,description_before,updated_at_before,is_dup,empty_headings)
select p.id, p.slug, p.title, p.description, p.updated_at,
  (p.description->'content'->0->>'type'='heading' and lower(trim(p.description->'content'->0->'content'->0->>'text'))=lower(trim(p.title))),
  (select count(*) from jsonb_array_elements(p.description->'content') e where e->>'type'='heading' and e->'content' is null)
from projects p
where p.deleted_at is null and jsonb_typeof(p.description)='object'
  and ( (p.description->'content'->0->>'type'='heading' and lower(trim(p.description->'content'->0->'content'->0->>'text'))=lower(trim(p.title)))
        or exists (select 1 from jsonb_array_elements(p.description->'content') e where e->>'type'='heading' and e->'content' is null) );

-- guard: đúng hình dạng đã kiểm (70 hàng lặp, 1 heading rỗng); lệch thì hủy
do $$ declare dups int; empt int; begin
  select count(*) filter (where is_dup), coalesce(sum(empty_headings),0) into dups, empt from content_dedupe_projects_backup_20261029;
  if dups <> 70 or empt <> 1 then raise exception 'unexpected: dup rows=% empty headings=% (expected 70/1)', dups, empt; end if;
end $$;

alter table projects disable trigger user;
update projects p set description = jsonb_set(p.description, '{content}',
  (select coalesce(jsonb_agg(e.n order by e.o), '[]'::jsonb)
     from jsonb_array_elements(p.description->'content') with ordinality e(n,o)
    where not (e.n->>'type'='heading' and e.n->'content' is null)
      and not (e.o = 1 and b.is_dup)))
from content_dedupe_projects_backup_20261029 b where b.id = p.id;
alter table projects enable trigger user;

-- kiểm tra trước commit: đúng một node ít hơn mỗi tiêu đề lặp, bớt đúng số heading rỗng, updated_at không đổi
do $$ declare bad int; dup_left int; empty_left int; trg int; begin
  select count(*) into bad from content_dedupe_projects_backup_20261029 b join projects p on p.id=b.id
   where jsonb_array_length(p.description->'content') <> jsonb_array_length(b.description_before->'content') - (case when b.is_dup then 1 else 0 end) - b.empty_headings
      or p.updated_at is distinct from b.updated_at_before;
  if bad <> 0 then raise exception '% rows differ from expected length / updated_at', bad; end if;
  select count(*) into dup_left from projects where deleted_at is null and description->'content'->0->>'type'='heading' and lower(trim(description->'content'->0->'content'->0->>'text'))=lower(trim(title));
  select count(*) into empty_left from projects p, jsonb_array_elements(p.description->'content') e where p.deleted_at is null and e->>'type'='heading' and e->'content' is null;
  if dup_left <> 0 or empty_left <> 0 then raise exception 'left over: dup=% empty=%', dup_left, empty_left; end if;
  select count(*) into trg from pg_trigger where tgrelid='projects'::regclass and not tgisinternal and tgenabled <> 'O';
  if trg <> 0 then raise exception 'triggers not re-enabled'; end if;
end $$;
commit;
```

## Phụ lục B. Cách đo các số ở mục 2 (chạy lại trước khi dựa vào)

```sql
-- cột có giá trị
select count(*) total, count(*) filter (where trim(location)<>'') location_filled,
  count(*) filter (where trim(client_name)<>'') client_filled, count(*) filter (where completed_at is not null) completed_filled,
  count(*) filter (where project_type_id is not null) type_filled,
  count(*) filter (where trim(coalesce(meta_title,''))<>'') meta_title_filled from projects where deleted_at is null;
-- tiêu đề lặp ở node đầu
select count(*) filter (where description->'content'->0->>'type'='heading'
  and lower(trim(description->'content'->0->'content'->0->>'text'))=lower(trim(title))) from projects where deleted_at is null;
-- độ dài tiêu đề
select min(length(title)), percentile_cont(0.5) within group (order by length(title)), max(length(title)) from projects where deleted_at is null;
-- nhãn dòng của bảng thông tin: lấy cột 1 của mỗi tableRow trong node type='table' của description
```

Độ trùng nội dung: lấy văn bản trong `<article>` của hai trang đã render, cụm 6 từ liền nhau, Jaccard. Outline: in `h1..h6` trong `<main>` của HTML đã render.

## Phụ lục C. Tham chiếu

- `docs/rfc-seo-intent-architecture.md`: bản đồ sở hữu intent. Mục D2 (trang B2B cho "trung tâm/VRV/công nghiệp") dùng dự án làm bằng chứng; trang tổng hợp ở P4 là nơi tự nhiên cho các dự án đó.
- `docs/rfc-crawl-budget-410-allowlist.md`: cơ chế allowlist 410 và `install.sh`.
- `docs/typography-strangler-plan.md`: quy ước kiểu chữ và cấu trúc thẻ khi sửa giao diện.
