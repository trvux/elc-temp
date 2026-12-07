// DỮ LIỆU MẪU cho trang mẫu /mau/san-pham. Bốn sản phẩm THẬT từ DB (đọc 2026-12-07, chỉ đọc) làm ca khó: tên dài nhất; nhiều thuộc tính nhất (giá lớn, giá trị dài);
// ít thuộc tính nhất; mã model ghép dài nhất. Tên, giá, mã model (`variant_mpns`), thuộc tính và nhãn nhóm (`group_label`) là dữ liệu thật; những chỗ DƯỚI ĐÂY do tôi dựng:
//  - tiêu đề nhóm "Thông số chung" (các thuộc tính không có nhãn nhóm trong DB) và việc chia `keySpecs` (6 thuộc tính chính) ra khỏi bảng đầy đủ;
//  - ảnh (ảnh xám mẫu), mô tả (chữ mẫu), danh sách thiết bị đi kèm (mã lấy từ thuộc tính "Mã model dàn lạnh/dàn nóng/mặt nạ").
// Sản phẩm "mã dài" chỉ có tên và mã vì chưa lấy thuộc tính của nó (kiểm luôn ca "không có thuộc tính nào"). Chưa nối DB (việc của bước dữ liệu).
import type { SpecGroup, SpecRow } from "@/components/patterns/spec-table"

export type Product = {
  slug: string
  name: string
  brand: string
  category: string
  model: string
  price?: number
  images: { src: string; alt: string }[]
  keySpecs: SpecRow[]
  specGroups: SpecGroup[]
  accessories: { label: string; code: string; href?: string }[]
  services: string[]
  description: string[]
  faq?: { q: string; a: string }[]
}

const img = (name: string, n: number) => Array.from({ length: n }, (_, i) => ({ src: "/mau-anh.svg", alt: `${name}, ảnh ${i + 1}` }))

const cassette = "Máy lạnh âm trần cassette Daikin 2HP FCNQ18MV1"
const q6 = "Máy lọc không khí và cấp khí tươi, khử nồm, thu hồi nhiệt Q6 (Menred)"
const ong = "Ống cấp gió tươi chuyên dụng HDPE 2 lớp (Menred)"

export const products: Product[] = [
  {
    slug: "may-lanh-am-tran-cassette-daikin-fcnq18mv1-2hp-loai-khong-inverter",
    name: cassette, brand: "Daikin", category: "Máy lạnh âm trần", model: "FCNQ18MV1", price: 26191296,
    images: img(cassette, 3),
    keySpecs: [
      { label: "Công suất làm lạnh (BTU/h)", value: "18000" }, { label: "Phân khúc công suất", value: "2 HP" },
      { label: "Loại máy", value: "Không inverter (không tiết kiệm điện) - loại 1 chiều (chỉ làm lạnh)" }, { label: "Loại gas lạnh", value: "R410A" },
      { label: "Phạm vi làm lạnh hiệu quả (m²)", value: "Từ 20 đến 30 m2 (Từ 60 đến 90 m3)" }, { label: "Độ ồn dàn lạnh (dBA)", value: "28 / 31 (Thấp / Cao)" },
    ],
    specGroups: [
      { title: "Dàn lạnh", rows: [{ label: "Kích thước (Cao x Rộng x Sâu) (mm)", value: "256 x 840 x 840" }, { label: "Trọng lượng (kg)", value: "19.5" }, { label: "Độ ồn (dBA)", value: "28 / 31 (Thấp / Cao)" }, { label: "Mã model dàn lạnh", value: "FCNQ18MV1" }] },
      { title: "Dàn nóng", rows: [{ label: "Kích thước (Cao x Rộng x Sâu) (mm)", value: "595 x 845 x 300" }, { label: "Trọng lượng (kg)", value: "40" }, { label: "Độ ồn (dBA)", value: "51" }, { label: "Mã model dàn nóng", value: "RNQ18MV1" }] },
      { title: "Mặt nạ", rows: [{ label: "Kích thước (Cao x Rộng x Sâu) (mm)", value: "50 x 950 x 950" }, { label: "Trọng lượng (kg)", value: "5.5" }, { label: "Mã model mặt nạ", value: "BYCP125K-W18" }] },
      { title: "Thông số chung", rows: [
        { label: "Xuất xứ", value: "Thái Lan" }, { label: "Tình trạng sản phẩm", value: "Mới" }, { label: "Công nghệ Inverter", value: "Không" }, { label: "Nguồn điện", value: "1 ph, 220-240 v, 50 hz" },
        { label: "Điện năng tiêu thụ (W)", value: "1890" }, { label: "Hiệu suất năng lượng (CSPF)", value: "2.97" }, { label: "Chiều dài ống gas tối đa (m)", value: "30" }, { label: "Chênh lệch độ cao tối đa (m)", value: "15" }, { label: "Kích thước ống đồng Gas (Ø) (mm)", value: "6.4 / 12.7" }] },
    ],
    accessories: [{ label: "Dàn lạnh", code: "FCNQ18MV1" }, { label: "Dàn nóng", code: "RNQ18MV1" }, { label: "Mặt nạ", code: "BYCP125K-W18" }],
    services: [],
    description: ["Nội dung mô tả chi tiết sẽ lấy từ cơ sở dữ liệu khi nối dữ liệu thật (đoạn này là chữ mẫu). Hiện đoạn đầu, phần còn lại gập lại và vẫn nằm trong HTML."],
  },
  {
    slug: "may-cap-khi-tuoi-thu-hoi-nhiet-khu-nom-q6-menred",
    name: q6, brand: "Menred", category: "Máy cấp khí tươi", model: "Q6",
    images: img(q6, 6),
    keySpecs: [{ label: "Tình trạng sản phẩm", value: "Mới" }, { label: "Kích thước (mm)", value: "1420x800x270 (mm)" }, { label: "Trọng lượng (kg)", value: "83" }],
    specGroups: [{ rows: [{ label: "Tình trạng sản phẩm", value: "Mới" }, { label: "Kích thước (mm)", value: "1420x800x270 (mm)" }, { label: "Trọng lượng (kg)", value: "83" }] }],
    accessories: [], services: [], description: [],
  },
  {
    slug: "ong-cap-gio-tuoi-chuyen-dung-hpde-2-lop-khang-khuan-khang-nam-menred",
    name: ong, brand: "Menred", category: "Phụ kiện", model: "ONGGIO",
    images: img(ong, 5),
    keySpecs: [{ label: "Tình trạng sản phẩm", value: "Mới" }],
    specGroups: [{ rows: [{ label: "Tình trạng sản phẩm", value: "Mới" }] }],
    accessories: [], services: [], description: [],
  },
  {
    slug: "may-lanh-am-tran-cassette-daikin-inverter-4hp-fcfc100dvm",
    name: "Máy lạnh âm trần cassette Daikin Inverter 4HP FCFC100DVM", brand: "Daikin", category: "Máy lạnh âm trần", model: "FCFC100DVM / RZFC100EY1 + BRC2E61 + BYCQ125EAF8",
    images: img("Máy lạnh âm trần cassette Daikin Inverter 4HP FCFC100DVM", 1),
    keySpecs: [], specGroups: [], accessories: [], services: [], description: [],
  },
]

export const bySlug = (slug: string) => products.find((p) => p.slug === slug)
