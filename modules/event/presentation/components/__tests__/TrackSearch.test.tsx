import { act, StrictMode, type ReactElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const logEventAction = vi.fn(async (_input: unknown) => undefined);
vi.mock("../../actions", () => ({ logEventAction: (input: unknown) => logEventAction(input) }));

import { TrackSearch } from "../TrackSearch";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let root: Root | undefined;
let host: HTMLElement | undefined;
const mount = (el: ReactElement) => {
  host = document.createElement("div");
  document.body.appendChild(host);
  root = createRoot(host);
  act(() => root!.render(el));
};
const rerender = (el: ReactElement) => act(() => root!.render(el));

beforeEach(() => logEventAction.mockClear());
afterEach(() => {
  act(() => root?.unmount());
  host?.remove();
  root = host = undefined;
});

// Chế độ strict của React (máy dev) chạy hiệu ứng hai lần cho cùng một lần hiện: lượt tìm bị ghi đôi,
// trang /admin/search-terms đếm gấp đôi. Mỗi lần hiện chỉ được ghi một dòng.
describe("TrackSearch ghi một lượt tìm một lần", () => {
  it("dưới StrictMode: một lần hiện, một dòng ghi", () => {
    mount(
      <StrictMode>
        <TrackSearch term="daikin" results={117} />
      </StrictMode>,
    );
    expect(logEventAction).toHaveBeenCalledTimes(1);
    expect(logEventAction).toHaveBeenCalledWith(expect.objectContaining({ name: "search", searchTerm: "daikin", resultCount: 117 }));
  });

  it("đổi từ khoá thì ghi thêm một dòng cho từ khoá mới", () => {
    mount(
      <StrictMode>
        <TrackSearch term="daikin" results={117} />
      </StrictMode>,
    );
    rerender(
      <StrictMode>
        <TrackSearch term="lg" results={9} />
      </StrictMode>,
    );
    expect(logEventAction).toHaveBeenCalledTimes(2);
    expect(logEventAction).toHaveBeenLastCalledWith(expect.objectContaining({ searchTerm: "lg", resultCount: 9 }));
  });

  it("cùng từ khoá nhưng số kết quả đổi (lọc lại): ghi thêm một dòng", () => {
    mount(<TrackSearch term="daikin" results={117} />);
    rerender(<TrackSearch term="daikin" results={40} />);
    expect(logEventAction).toHaveBeenCalledTimes(2);
  });
});
