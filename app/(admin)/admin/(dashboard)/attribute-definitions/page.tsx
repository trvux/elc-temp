import { cookies } from "next/headers";
import { Suspense } from "react";

import { AttributeDefinitionManagement } from "@/modules/attribute-definition";
import {
  AttributesRex,
  AttributesRexSkeleton,
} from "@/modules/attribute-definition/presentation/components/AttributesRex";
import { ADMIN_UI_COOKIE, ADMIN_UI_NEW } from "@/shared/lib/admin-ui";

export const metadata = { title: "Thuộc tính sản phẩm" };

export default async function AttributeDefinitionsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const cookieStore = await cookies();
  if (cookieStore.get(ADMIN_UI_COOKIE)?.value !== ADMIN_UI_NEW) return <AttributeDefinitionManagement />;
  return (
    <Suspense fallback={<AttributesRexSkeleton />}>
      <AttributesRex searchParams={searchParams} />
    </Suspense>
  );
}
