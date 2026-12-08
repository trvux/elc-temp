// @vitest-environment jsdom
import { describe, expect, it } from "vitest";

import { cleanPastedHtml } from "../clean-pasted-html";

const WORD = `<html xmlns:o="urn:schemas-microsoft-com:office:office"><body><!--StartFragment--><p class=MsoNormal style="margin:0cm;font-size:11pt"><b><span style="font-size:14.0pt;color:#C00000">Tiêu đề</span></b><o:p></o:p></p><p class=MsoNormal><span style="font-family:'Times New Roman'">Có <i>nghiêng</i> và <a href="https://example.com/x" style="color:blue">liên kết</a>.</span></p><!--EndFragment--></body></html>`;

describe("cleanPastedHtml", () => {
  const out = cleanPastedHtml(WORD);
  it("bỏ style, class, thẻ <o:p> và chú thích của Word", () => {
    expect(out).not.toMatch(/style=|class=|<o:p|<!--/);
  });
  it("giữ chữ, đậm, nghiêng và liên kết", () => {
    expect(out).toContain("Tiêu đề");
    expect(out).toMatch(/<b>.*Tiêu đề.*<\/b>/);
    expect(out).toContain("<i>nghiêng</i>");
    expect(out).toContain('href="https://example.com/x"');
  });
  it("HTML bình thường đi qua không đổi nội dung", () => {
    expect(cleanPastedHtml("<p>Xin <strong>chào</strong></p>")).toBe(
      "<p>Xin <strong>chào</strong></p>",
    );
  });
});
