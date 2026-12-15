"use client";

import { useEffect } from "react";
import { consumeSearchIntent } from "../../domain/search-intent";
import { logEventAction } from "../actions";

// Renders nothing. Records only a term the visitor just submitted from a search box
// (elc-temp#254): a page opened straight on ?search= (crawler, pasted link, refresh) has no
// intent flag and is not counted.
export function TrackSearch({ term, results }: { term: string; results: number }) {
  useEffect(() => {
    if (!consumeSearchIntent(term)) return;
    void logEventAction({
      name: "search",
      searchTerm: term,
      resultCount: results,
      pagePath: window.location.pathname,
    });
  }, [term, results]);
  return null;
}
