import { cookies } from "next/headers";

import { MagicLinkClient } from "@/modules/auth/presentation/components/MagicLinkClient";
import { PUBLIC_UI_COOKIE, isPublicUiNew } from "@/shared/lib/admin-ui";

export default async function MagicLinkPage() {
  const useRex = isPublicUiNew((await cookies()).get(PUBLIC_UI_COOKIE)?.value);
  // Giao diện mới: trang tự đặt <main> (layout chỉ có div#main), để mọi trạng thái đều có đúng một <main>.
  // Giao diện cũ: MagicLinkClient tự có <main>.
  if (useRex) {
    return (
      <main className="flex min-w-0 flex-1 flex-col items-center justify-center px-4 py-16">
        <MagicLinkClient rex />
      </main>
    );
  }
  return <MagicLinkClient />;
}
