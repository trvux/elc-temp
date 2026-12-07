import * as React from "react"

const MOBILE_BREAKPOINT = 768
const QUERY = `(max-width: ${MOBILE_BREAKPOINT - 1}px)`

// useSyncExternalStore thay useState+useEffect (react-hooks/set-state-in-effect): không setState trong effect, không lệch giữa máy chủ và trình duyệt.
export function useIsMobile() {
  return React.useSyncExternalStore(
    (cb) => { const mql = window.matchMedia(QUERY); mql.addEventListener("change", cb); return () => mql.removeEventListener("change", cb) },
    () => window.matchMedia(QUERY).matches,
    () => false,
  )
}
