import { cn } from "@runsheet/ui/lib/utils";
import {
  type CSSProperties,
  type ReactNode,
  useEffect,
  useRef,
  useState,
} from "react";

type FadeInProps = {
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
};

/**
 * Scroll-reveal wrapper (progressive enhancement). Content is fully visible without JS;
 * once JS opts in (`.js` on <html>) the `.fade` element starts hidden and reveals when
 * scrolled into view. Respects `prefers-reduced-motion` via the CSS in styles.css.
 */
export function FadeIn({ children, className, style }: FadeInProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    document.documentElement.classList.add("js");
    const el = ref.current;
    if (!el) return;
    if (!("IntersectionObserver" in window)) {
      setShown(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setShown(true);
            observer.disconnect();
          }
        }
      },
      { rootMargin: "0px 0px -10% 0px", threshold: 0.08 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      className={cn("fade", shown && "in", className)}
      style={style}
    >
      {children}
    </div>
  );
}
