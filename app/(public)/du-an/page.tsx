import type { Metadata } from "next";
import { cookies } from "next/headers";
import { ProjectListModule } from "@/modules/project/presentation/components/public/ProjectListModule";
import { PUBLIC_UI_COOKIE, isPublicUiNew } from "@/shared/lib/admin-ui";
import { BASE_URL } from "@/shared/lib/seo-schema";

export const metadata: Metadata = {
  title: "Dự án đã thi công | Điện máy ELC",
  description:
    "Hơn 60 công trình thi công hệ thống điều hòa không khí, cấp khí tươi thu hồi nhiệt do Điện máy ELC thực hiện — nhà xưởng, văn phòng, chung cư, biệt thự, cơ sở kinh doanh.",
  alternates: { canonical: `${BASE_URL}/du-an` },
};

interface ProjectsPageProps {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}

export default async function ProjectsPage({
  searchParams,
}: ProjectsPageProps) {
  const params = await searchParams;
  // Giao diện mới (elc-temp#115): mặc định cho mọi khách; cookie public_ui=old về trang cũ.
  const rex = isPublicUiNew((await cookies()).get(PUBLIC_UI_COOKIE)?.value);
  return <ProjectListModule projectType={null} searchParams={params} rex={rex} />;
}
