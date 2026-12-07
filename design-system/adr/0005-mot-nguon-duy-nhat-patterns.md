# ADR-0005: Một nguồn duy nhất cho hình dáng: tầng `patterns/`, cấm lặp
- **Trạng thái:** Accepted; **thay một phần bởi ADR-0014** (control đơn lẻ dùng thẳng `ui/`, pattern chỉ cho khối ghép). Trước đó: (chủ dự án yêu cầu: card chỉnh rồi mà mỗi chỗ một kiểu thì phải dùng component), chi tiết triển khai Proposed
## Bối cảnh
Bản thử đầu: trang tự dùng `<Card>` 5 lần với hằng chuỗi class cục bộ; skip link và đầu trang viết lại ở hai trang. Đúng lỗi "mỗi nơi một kiểu".
## Quyết định
Ba tầng: `ui/` (primitive), `patterns/` (Pane, TwoTone, Label, Row/ChoiceRow, StepList, QuoteTable, InView, SiteHeader/SkipLink/SiteFooter), `features/` (IntakeForm). Trang chỉ ghép. Hình dáng mới = biến thể `cva`. `<Pane className>` chỉ nhận class bố cục. CI `check-reuse.mjs` chặn: import Card ở trang, hằng chuỗi class ở trang, className hình dáng trên Pane, chuỗi class dài lặp ≥2.
## Hệ quả
Đổi một thẻ ở một nơi, mọi trang đổi theo. Chốt chặn đã thử đủ bốn luật trên code cố ý sai.
