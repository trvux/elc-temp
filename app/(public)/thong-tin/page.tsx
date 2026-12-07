import type { Metadata } from "next";
import { Rebuilding } from "@/shared/components/rebuilding";
import { BASE_URL } from "@/shared/lib/seo-schema";

export const metadata: Metadata = {
  title: "Thông tin liên hệ & chi nhánh | Điện máy ELC",
  description:
    "Địa chỉ văn phòng, showroom, kho bãi kỹ thuật của Điện máy ELC — thông tin liên hệ, bản đồ và giờ làm việc từng chi nhánh.",
  alternates: { canonical: `${BASE_URL}/thong-tin` },
};

export default function InformationHub() {
  return <Rebuilding name="Thông tin về ELC" />;
}
