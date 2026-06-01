import { useEffect, useEffectEvent, useState } from "react";

/** matchMedia subscription. Seeds synchronously from `matchMedia(query).matches`
 *  on the client so the first paint already reflects the real viewport (no
 *  desktop deep-link flash); the `typeof window` guard degrades to `false` under
 *  SSR. Updates on changes thereafter.
 *  For the established 768px breakpoint specifically, prefer the
 *  existing `useIsMobile` hook to keep `sidebar.tsx` and consumers
 *  aligned on a single breakpoint definition. */
export const useMediaQuery = (query: string): boolean => {
  const [matches, setMatches] = useState(() =>
    typeof window !== "undefined" && typeof window.matchMedia === "function"
      ? window.matchMedia(query).matches
      : false,
  );

  const onChange = useEffectEvent((mql: MediaQueryList) => {
    setMatches(mql.matches);
  });

  useEffect(() => {
    const mql = window.matchMedia(query);
    onChange(mql);
    const listener = () => onChange(mql);
    mql.addEventListener("change", listener);
    return () => mql.removeEventListener("change", listener);
  }, [query]);

  return matches;
};
