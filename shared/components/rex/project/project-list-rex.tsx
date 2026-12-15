import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";

import type { ProjectWithCategory } from "@/modules/project/domain/types";
import { Pane } from "@/shared/components/rex/patterns/pane";

import { ProjectCardRex } from "./project-card";

/**
 * Danh sách dự án (/du-an và /du-an/<loại>), giao diện mới. Chỉ trình bày: dữ liệu, lọc và JSON-LD do nơi gọi đưa vào.
 * Thứ tự: breadcrumb, đầu trang (h1 + câu giới thiệu + ảnh phân khúc), bộ lọc | lưới thẻ, mô tả dài của phân khúc (sau lưới).
 */
export function ProjectListRex({
  title,
  subtitle,
  projects,
  clearHref,
  filters,
  mobileFilters,
  image,
  content,
  breadcrumbs,
  children,
}: {
  title: string;
  subtitle: string;
  projects: ProjectWithCategory[];
  clearHref: string;
  filters: ReactNode;
  mobileFilters?: ReactNode;
  image?: { src: string; alt: string } | null;
  content?: ReactNode;
  breadcrumbs?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <main data-surface="marketing" className="flex min-w-0 flex-col gap-1.5 p-1.5">
      <header className="flex min-w-0 flex-col items-center gap-4 rounded-xl bg-card p-6 text-center">
        {breadcrumbs}
        <h1 className="max-w-4xl text-balance text-3xl font-normal tracking-tight md:text-5xl">{title}</h1>
        <p className="max-w-2xl text-muted-foreground">{subtitle}</p>
        {image && (
          <figure className="relative aspect-21/9 w-full max-w-4xl overflow-hidden rounded-lg bg-muted">
            <Image src={image.src} alt={image.alt} fill priority className="object-cover" sizes="(max-width: 1024px) 100vw, 1024px" />
          </figure>
        )}
      </header>

      <div id="projects-content" className="flex min-w-0 flex-col gap-1.5 lg:flex-row lg:items-start">
        <aside aria-label="Bộ lọc dự án" className="hidden w-72 shrink-0 lg:block">
          <Pane title="Bộ lọc">{filters}</Pane>
        </aside>
        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          {mobileFilters && <div className="flex justify-end lg:hidden">{mobileFilters}</div>}
          {projects.length > 0 ? (
            <ul aria-label="Dự án" className="grid grid-cols-1 gap-1.5 sm:grid-cols-2 xl:grid-cols-3">
              {projects.map((project, i) => (
                <li key={project.id} className="flex min-w-0 flex-col">
                  <ProjectCardRex project={project} priority={i < 6} />
                </li>
              ))}
            </ul>
          ) : (
            <Pane title="Chưa có dự án phù hợp" description="Không có công trình nào khớp với bộ lọc hoặc từ khóa bạn chọn.">
              <Link
                href={clearHref}
                className="w-fit rounded-lg bg-accent px-4 py-2 text-sm transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring"
              >
                Xóa tất cả bộ lọc
              </Link>
            </Pane>
          )}
        </div>
      </div>

      {content && (
        <div id="projects-hero-content">
          <Pane title="Về nhóm công trình này">{content}</Pane>
        </div>
      )}
      {children}
    </main>
  );
}
