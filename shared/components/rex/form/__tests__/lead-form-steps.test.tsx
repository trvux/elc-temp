import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import { BranchSelectStep } from "@/modules/inquiry/presentation/components/steps/BranchSelectStep";
import { ChoiceStep } from "@/modules/inquiry/presentation/components/steps/ChoiceStep";
import { PickerLayout } from "@/modules/inquiry/presentation/components/steps/PickerLayout";
import { ConsentNotice } from "@/modules/inquiry/presentation/components/ConsentNotice";
import { AreaStep } from "@/modules/inquiry/presentation/components/steps/AreaStep";
import { AttachmentStep } from "@/modules/inquiry/presentation/components/steps/AttachmentStep";
import { BriefStep } from "@/modules/inquiry/presentation/components/steps/BriefStep";

const ROOT = join(__dirname, "../../../../..");
const DIR = join(ROOT, "modules/inquiry/presentation/components");
const FILES = [
  "LeadFormScreen.tsx",
  "ConsentNotice.tsx",
  ...readdirSync(join(DIR, "steps")).filter((f) => f.endsWith(".tsx")).map((f) => `steps/${f}`),
];

describe("/form toàn màn: nguồn không còn cờ cũ", () => {
  for (const f of FILES) {
    const src = readFileSync(join(DIR, f), "utf8");
    it(`${f}: không chữ trắng cố định, không nền ảnh, không màu thẳng, không Phosphor`, () => {
      expect(src).not.toMatch(/text-white|border-white|bg-white|drop-shadow/);
      expect(src).not.toMatch(/bg-\[#|bg-blue-|typeform-bg/);
      expect(src).not.toMatch(/@phosphor-icons/);
      expect(src).not.toMatch(/\[[0-9.]+(px|rem|dvh)\]/);
    });
  }
  it("ô bẫy (honeypot) ẩn thật, không thành ô cuối mà khách phải cuộn tới", () => {
    const src = readFileSync(join(DIR, "LeadFormScreen.tsx"), "utf8");
    expect(src).toMatch(/className="invisible absolute" aria-hidden="true"[\s\S]{0,200}lead-form-website/);
  });
  it("không dùng gạch ngang dài trong chữ giao diện", () => {
    for (const f of FILES) {
      const src = readFileSync(join(DIR, f), "utf8");
      const code = src.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "").replace(/\s\/\/ .*$/gm, "");
      expect(code).not.toContain("—");
    }
  });
});

describe("/form toàn màn: các bước render theo token", () => {
  const noop = vi.fn();
  const area = { region: "", other: false, address: "" };
  const cases: Array<[string, React.ReactElement]> = [
    ["branch", <BranchSelectStep key="b" onSelect={noop} />],
    ["choice", <ChoiceStep key="c" question="Quy mô?" options={[{ value: "a", label: "Nhỏ" }]} onSelect={noop} />],
    ["picker", <PickerLayout key="p" question="Chọn" skipLabel="Bỏ qua" onSkip={noop}>x</PickerLayout>],
    ["area", <AreaStep key="a" question="Ở đâu?" value={area} onChange={noop} />],
    ["attach", <AttachmentStep key="t" question="Bản vẽ" files={[]} onChange={noop} onBusyChange={noop} />],
    ["brief", <BriefStep key="f" fields={[{ key: "k", label: "Diện tích", kind: "text" } as never]} answers={{}} onChange={noop} onUnknownAll={noop} />],
  ];
  for (const [name, el] of cases) {
    it(`${name}: đúng một h1 và dùng token`, () => {
      const h = renderToStaticMarkup(el);
      expect(h.match(/<h1/g)).toHaveLength(1);
      expect(h).toContain("text-foreground");
      expect(h).not.toMatch(/white/);
    });
  }
  it("lời đồng ý có liên kết chính sách, chữ theo token", () => {
    const h = renderToStaticMarkup(<ConsentNotice />);
    expect(h).toContain("<a ");
    expect(h).not.toMatch(/white/);
  });
});
