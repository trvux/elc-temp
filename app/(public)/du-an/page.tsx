import type { Metadata } from "next";
import { Rebuilding } from "@/shared/components/rebuilding";
import { BASE_URL } from "@/shared/lib/seo-schema";

export const metadata: Metadata = {
  title: "Dự án đã thi công | Điện máy ELC",
  description:
    "Hơn 60 công trình thi công hệ thống điều hòa không khí, cấp khí tươi thu hồi nhiệt do Điện máy ELC thực hiện — nhà xưởng, văn phòng, chung cư, biệt thự, cơ sở kinh doanh.",
  alternates: { canonical: `${BASE_URL}/du-an` },
};

export default function ProjectsPage() {
  return <Rebuilding name="Dự án đã thi công" />;
}
