import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// Lỗi trên iPhone thật (13/12/2026, ảnh của chủ dự án): video không tự chạy và hiện điều khiển gốc của iOS, nút Tạm dừng/Phát không khớp trạng thái video,
// nút lệch số đo Rex, chữ cam ở ô 03 đứng yên. Khoá bằng test vì Chromium trên máy dev không tái hiện được.
const css = readFileSync("shared/styles/rex.css", "utf8");
const qw = readFileSync("shared/components/rex/home/quote-window.tsx", "utf8");
const reel = readFileSync("shared/components/rex/home/word-reel.tsx", "utf8");

describe("video ô 02 trên iPhone", () => {
  it("trạng thái nút lấy từ sự kiện thật của video, bắt đầu 'paused' cho tới khi video báo đang chạy", () => {
    expect(qw).toMatch(/useState<"playing" \| "paused" \| "ended">\("paused"\)/);
    expect(qw).toMatch(/onPlaying=\{\(\) => \{ setReady\(true\); setState\("playing"\); \}\}/);
    expect(qw).toMatch(/onPause=/);
    expect(qw).toMatch(/onEnded=/);
  });
  it("không cho iOS hiện điều khiển gốc: video không nhận chạm, ẩn các phần -webkit-media-controls", () => {
    expect(css).toMatch(/\.stage-video \{ pointer-events: none; \}/);
    expect(css).toMatch(/stage-video::-webkit-media-controls-start-playback-button/);
    expect(qw).toMatch(/disablePictureInPicture/);
    // Video chỉ chạy trong pane, không bao giờ bung ra trình phát gốc (kể cả trình duyệt trong Zalo/Messenger): playsinline + webkit-playsinline, không có controls/fullscreen.
    expect(qw).toMatch(/\bplaysInline\b/);
    expect(qw).toMatch(/"webkit-playsinline": "true"/);
    expect(qw).not.toMatch(/\bcontrols\b/);
    expect(qw).toMatch(/disableRemotePlayback/);
  });
  it("nút Tạm dừng/Phát đúng số đo Rex: cùng token với nút của hàng ba pane (28px, icon 15px, cách mép clamp(14px,1.6vw,22px))", () => {
    const rule = css.split("\n").find((l) => l.includes(".stage-toggle {"))!;
    expect(rule).toMatch(/right: var\(--cards-btn-inset\); bottom: var\(--cards-btn-inset\)/);
    expect(rule).toMatch(/width: var\(--cards-btn\); height: var\(--cards-btn\)/);
    expect(rule).toMatch(/backdrop-filter: blur\(14px\) saturate\(1\.6\)/);
    expect(css).toMatch(/--cards-btn: 1\.75rem/);
    expect(css).toMatch(/--cards-btn-icon: 0\.9375rem/);
    expect(css).toMatch(/--cards-btn-inset: clamp\(14px, 1\.6vw, 22px\)/);
  });
});

describe("chữ cam ô 03 trên điện thoại", () => {
  it("chỉ con trỏ chuột mới tạm dừng (chạm hoặc vuốt qua ô không làm chữ đứng yên mãi)", () => {
    expect(reel).not.toMatch(/onMouseEnter|onMouseLeave/);
    expect(reel).toMatch(/onPointerEnter=\{\(e\) => \{ if \(e\.pointerType === "mouse"\) setPaused\(true\)/);
    expect(reel).toMatch(/onPointerLeave=\{\(e\) => \{ if \(e\.pointerType === "mouse"\) setPaused\(false\)/);
  });
});
