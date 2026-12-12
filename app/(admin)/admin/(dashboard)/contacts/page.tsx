import { cookies } from "next/headers";
import { Suspense } from "react";

import { ContactManagement } from "@/modules/contact/presentation/components/ContactManagement";
import {
  ContactsRex,
  ContactsRexSkeleton,
} from "@/modules/contact/presentation/components/ContactsRex";
import { ADMIN_UI_COOKIE, isAdminUiNew } from "@/shared/lib/admin-ui";

export const metadata = { title: "Kênh liên hệ" };

export default async function ContactsAdminPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const cookieStore = await cookies();
  if (!isAdminUiNew(cookieStore.get(ADMIN_UI_COOKIE)?.value)) return <ContactManagement />;
  return (
    <Suspense fallback={<ContactsRexSkeleton />}>
      <ContactsRex searchParams={searchParams} />
    </Suspense>
  );
}
