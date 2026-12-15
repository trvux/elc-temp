import Link from "next/link";

import { SERVICE_LINES, type ServiceLine } from "@/modules/service/domain/line";
import type { ServiceWithRelations } from "@/modules/service/domain/types";
import { Pane } from "@/shared/components/rex/patterns/pane";
import { ServiceCardRex } from "@/shared/components/rex/service/service-card-rex";
import { ServiceHead } from "@/shared/components/rex/service/service-head";

/**
 * /dich-vu giao diện mới (elc-temp#115): đầu trang rồi mỗi mảng một Pane (h2) chứa lưới thẻ (h3).
 * Chỉ trình bày; dữ liệu, JSON-LD ItemList và metadata do page giữ.
 */
export function ServiceHubRex({ sections }: { sections: { line: ServiceLine; services: ServiceWithRelations[] }[] }) {
  const empty = sections.every((s) => s.services.length === 0);
  return (
    <main data-surface="marketing" className="flex flex-col gap-1.5 p-1.5">
      <ServiceHead
        crumbs={[{ label: "Dịch vụ" }]}
        title={empty ? "Dịch vụ" : "Dịch vụ điều hòa và thông gió"}
        description={empty ? "Hiện tại chưa có dịch vụ nào được đăng tải." : "Từ thi công hệ thống cho công trình đến vệ sinh, sửa chữa và cho thuê máy lạnh. Chọn đúng việc, nhắn Zalo để được tư vấn."}
      />
      {empty && (
        <Pane title="Bạn cần tư vấn ngay?" description="Danh sách đang trống. Gửi bản vẽ hoặc nhắn Zalo, ELC sẽ trả lời bạn.">
          <Link href="/form" className="w-fit text-sm underline underline-offset-4">Gửi bản vẽ</Link>
        </Pane>
      )}
      {sections.map(({ line, services }) => (
        <Pane key={line} title={SERVICE_LINES[line].label} description={SERVICE_LINES[line].hubIntro}>
          <ul className="grid grid-cols-1 gap-1.5 sm:grid-cols-2 lg:grid-cols-3">
            {services.map((service) => (
              <li key={service.id} className="flex min-w-0 flex-col">
                <ServiceCardRex service={service} />
              </li>
            ))}
          </ul>
        </Pane>
      ))}
    </main>
  );
}
