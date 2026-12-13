"use client";

import { useEffect, useRef } from "react";
import { logEventAction } from "../actions";

// Renders nothing. Runs in the browser like TrackView, so crawlers that do not
// execute scripts are not counted.
// Chế độ strict của React (máy dev) chạy hiệu ứng hai lần cho một lần hiện; ref giữ nguyên qua lần chạy lại đó,
// nên nhớ cặp (từ khoá, số kết quả) đã ghi để mỗi lượt tìm chỉ ghi một dòng.
export function TrackSearch({ term, results }: { term: string; results: number }) {
  const logged = useRef<string | null>(null);
  useEffect(() => {
    const key = `${term}\u0000${results}`;
    if (logged.current === key) return;
    logged.current = key;
    void logEventAction({
      name: "search",
      searchTerm: term,
      resultCount: results,
      pagePath: window.location.pathname,
    });
  }, [term, results]);
  return null;
}
