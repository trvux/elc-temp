import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import type { AlertRecipients } from "../../domain";
import { AlertRecipientsError, AlertRecipientsView } from "../components/AlertRecipientsView";

const me = { name: "Lan", email: "lan@x.vn" };
const base: AlertRecipients = {
  email: { configured: true, recipients: [{ name: "lan@x.vn", reason: "account" }] },
  zalo: { configured: true, recipients: [{ name: "Hoa", detail: "1234", reason: "linked" }, { name: "N***n", reason: "env" }] },
};
const html = (d: AlertRecipients) => renderToStaticMarkup(<AlertRecipientsView data={d} me={me} />);

describe("AlertRecipientsView", () => {
  it("shows summary, reasons, masked id and 'Bạn' for me", () => {
    const h = html(base);
    expect(h).toContain("Email: 1 người. Zalo: 2 người.");
    expect(h).toContain("Vai trò admin");
    expect(h).toContain("Tự gắn Zalo");
    expect(h).toContain("Cấu hình máy chủ");
    expect(h).toContain("…1234");
    expect(h).toContain("Bạn");
    expect(h).not.toContain('role="alert"');
  });
  it("warns differently for not configured and for nobody", () => {
    const h = html({ email: { configured: false, recipients: [] }, zalo: { configured: true, recipients: [] } });
    expect(h).toContain("Email chưa được cấu hình");
    expect(h).toContain("chưa được cấu hình trên máy chủ");
    expect(h).toContain("Zalo chưa có ai nhận");
  });
  it("shows one ellipsis even when Go already sends one", () => {
    const h = html({ ...base, zalo: { configured: true, recipients: [{ name: "Hoa", detail: "…4e56", reason: "linked" }] } });
    expect(h).toContain("…4e56");
    expect(h).not.toContain("……");
  });
  it("has no edit buttons, only links", () => {
    expect(html(base)).not.toContain("<button");
  });
  it("error state has a retry link", () => {
    const h = renderToStaticMarkup(<AlertRecipientsError message="Chưa tải được danh sách, hãy thử lại." />);
    expect(h).toContain("Thử lại");
    expect(h).toContain('href="/admin/alerts"');
  });
});
