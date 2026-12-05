// Mirrors elc-go's internal/event/domain.EventName — a fixed, typed
// taxonomy modeled on Google Analytics 4's recommended events (verb_noun),
// not arbitrary strings. See elc-go's migration doc comment for why that
// distinction matters (the previous implementation drifted into
// meaningless names like `scroll_50`).
type EventName = "view_item" | "generate_lead" | "qualify_lead" | "search";

export type EntityType = "product" | "project" | "service";

export interface CreateEventInput {
  name: EventName;
  entityType?: EntityType;
  entityId?: string;
  pagePath?: string;
  // "search" only.
  searchTerm?: string;
  resultCount?: number;
}

// One row of the staff report (GET /admin/search-terms).
export interface SearchTerm {
  term: string;
  // The listing page searched: a search only covers that page.
  pagePath: string;
  searches: number;
  zeroResults: number;
  lastResults: number;
  lastAt: string;
}
