import { Sparkles } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import type { ProjectWithCategory } from "@/modules/project/domain/types";
import { primaryImageUrl } from "@/shared/lib/image-asset";

/** Thẻ dự án (giao diện mới): ảnh 16:9 bo góc, tên dưới ảnh; cả thẻ là một liên kết về `/du-an/<slug>`. */
export function ProjectCardRex({ project, priority = false }: { project: ProjectWithCategory; priority?: boolean }) {
  const image = primaryImageUrl(project.images) || "/placeholder.png";
  return (
    <Link
      href={`/du-an/${project.slug}`}
      className="group flex min-w-0 flex-col gap-3 rounded-xl bg-pane p-2 transition-colors hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring"
    >
      <span className="relative block aspect-video w-full overflow-hidden rounded-lg bg-muted">
        <Image
          src={image}
          alt=""
          fill
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
          className="object-cover"
          priority={priority}
          loading={priority ? "eager" : "lazy"}
        />
        {project.isFeatured && (
          <span className="absolute left-2 top-2 flex items-center gap-1 rounded-md bg-card px-2 py-1 text-xs text-foreground">
            <Sparkles className="size-3.5" aria-hidden="true" />
            Nổi bật
          </span>
        )}
      </span>
      <span className="line-clamp-2 px-2 pb-2 text-sm">{project.title}</span>
    </Link>
  );
}
