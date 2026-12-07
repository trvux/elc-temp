import { ProjectWithCategory } from "@/modules/project/domain/types";
import { ProjectTypeWithCategories } from "@/modules/project-type/domain/types";
import { getProjectTypeByIdAction } from "@/modules/project-type/presentation/actions";
import { resolveProjectDetailAction } from "./actions";
import { getLiveEntityByPath } from "@/shared/lib/go-api";

export type ResolvedProjectEntity =
  | { type: "project_type"; data: ProjectTypeWithCategories }
  | { type: "project"; data: ProjectWithCategory }
  | null;

/**
 * Tra loai thuc the (project_type hoac project) cua duong dan /du-an/{slug} trong
 * bang urls qua Go API (chi dong live), roi dispatch: `project_type` qua getProjectTypeByIdAction, `project`
 * qua resolveProjectDetailAction (xem docs/project.md).
 */
export async function resolveProjectPathFromDb(slug: string): Promise<ResolvedProjectEntity> {
  const registryItem = await getLiveEntityByPath(`/du-an/${slug}`);
  if (!registryItem) {
    return null;
  }

  if (registryItem.entityType === "project_type") {
    const { data: projectType, error } = await getProjectTypeByIdAction(registryItem.entityId);
    if (error || !projectType) {
      return null;
    }
    return { type: "project_type", data: projectType };
  }

  if (registryItem.entityType === "project") {
    const { data: project, error } = await resolveProjectDetailAction(slug);
    if (error || !project) {
      return null;
    }
    return { type: "project", data: project };
  }

  return null;
}
