# ADR-0010: Dòng cách bậc lớn (d, h) nâng từ 1,22 lên 1,25
- **Trạng thái:** Accepted (chủ dự án đồng ý trong chat, 2026-12-07) · **Ngày:** 2026-12-07 · Thay một phần ADR-0008 mục 3
## Bối cảnh
ADR-0008 đặt d/h = 1,22 theo số đo trên macOS (dấu chồng cần ≥ 1,216). CI trên Linux (Chrome + Geist) đo dấu chồng cao hơn: 56px cần 1,234 (69,1px so với dòng 68,3px), 40px cần 1,235. Dấu có thể chạm dòng trên/dưới. Khách dùng nhiều nền tảng, nên lấy số đo xấu nhất.
## Quyết định
`--text-d--line-height` và `--text-h--line-height` = 1,25 (dư khoảng 1,3% so với số đo Linux). Các bậc còn lại giữ nguyên (đã đạt trên cả hai nền tảng). Không nới ngưỡng của `check-diacritics`.
## Hệ quả
Tiêu đề lớn cao thêm khoảng 1,7px (56px) và 1,2px (40px). Khối đo `check-diacritics` giữ làm chốt chặn.
