"use server";

import type { PublicSearchHit } from "@/shared/lib/public-search";

// TẠM (elc-temp#245): dữ liệu giả cho đến khi elc-go#142 (GET /search) xong.
// Nối thật: thay thân hàm bằng một lần gọi GET /search?q=… rồi trả nguyên mảng
// (hợp đồng: kind, id, title, meta?, path). Giữ nguyên chữ ký để giao diện không đổi.
const SAMPLE: PublicSearchHit[] = [
  { kind: "product", id: "s1", title: "Daikin FCNQ18MV1", meta: "Daikin · Cassette âm trần", path: "/san-pham/daikin-fcnq18mv1" },
  { kind: "product", id: "s2", title: "Daikin FTKB25YVMV", meta: "Daikin · Treo tường", path: "/san-pham/daikin-ftkb25yvmv" },
  { kind: "category", id: "s3", title: "Điều hòa cassette âm trần", path: "/danh-muc/cassette-am-tran" },
  { kind: "service", id: "s4", title: "Lắp đặt điều hòa trung tâm VRV", path: "/dich-vu/lap-dat-vrv" },
  { kind: "project", id: "s5", title: "Văn phòng 12 tầng quận 7", path: "/du-an/van-phong-quan-7" },
  { kind: "branch", id: "s7", title: "Chi nhánh quận 7", meta: "TP. Hồ Chí Minh", path: "/chi-nhanh/quan-7" },
  { kind: "page", id: "s8", title: "Chính sách bảo hành", path: "/bao-hanh" },
  { kind: "news", id: "s6", title: "Cách chọn công suất BTU cho phòng", meta: "Hướng dẫn chọn công suất", path: "/tin-tuc/chon-cong-suat-btu" },
];

export async function publicSearchAction(query: string): Promise<PublicSearchHit[]> {
  const q = query.trim().toLowerCase();
  if (q.length < 2) return [];
  return SAMPLE.filter((h) => `${h.title} ${h.meta ?? ""}`.toLowerCase().includes(q)).slice(0, 5);
}
