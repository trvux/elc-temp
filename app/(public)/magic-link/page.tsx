import { cookies } from "next/headers";

import { MagicLinkClient } from "@/modules/auth/presentation/components/MagicLinkClient";
import { PUBLIC_UI_COOKIE, isPublicUiNew } from "@/shared/lib/admin-ui";

export default async function MagicLinkPage() {
  const useRex = isPublicUiNew((await cookies()).get(PUBLIC_UI_COOKIE)?.value);
  return <MagicLinkClient rex={useRex} />;
}
