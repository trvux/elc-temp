import { cookies } from "next/headers";
import { Suspense } from "react";

import { ContactManagement } from "@/modules/contact/presentation/components/ContactManagement";
import {
  ContactsRex,
  ContactsRexSkeleton,
} from "@/modules/contact/presentation/components/ContactsRex";
import { ADMIN_UI_COOKIE, ADMIN_UI_NEW } from "@/shared/lib/admin-ui";

export const metadata = { title: "Kênh liên hệ" };

export default async function ContactsAdminPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const cookieStore = await cookies();
  if (cookieStore.get(ADMIN_UI_COOKIE)?.value !== ADMIN_UI_NEW) return <ContactManagement />;
  return (
    <Suspense fallback={<ContactsRexSkeleton />}>
      <ContactsRex searchParams={searchParams} />
    </Suspense>
  );
}
