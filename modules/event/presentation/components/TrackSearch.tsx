"use client";

import { useEffect } from "react";
import { logEventAction } from "../actions";

// Renders nothing. Runs in the browser like TrackView, so crawlers that do not
// execute scripts are not counted.
export function TrackSearch({ term, results }: { term: string; results: number }) {
  useEffect(() => {
    void logEventAction({
      name: "search",
      searchTerm: term,
      resultCount: results,
      pagePath: window.location.pathname,
    });
  }, [term, results]);
  return null;
}
