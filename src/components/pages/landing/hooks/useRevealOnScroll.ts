import { useEffect, useRef } from "react";

export const useRevealOnScroll = <T extends HTMLElement = HTMLDivElement>(
  threshold = 0.15,
): React.RefObject<T | null> => {
  const ref = useRef<T>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry?.isIntersecting) {
          el.classList.add("lp-reveal--visible");
          observer.unobserve(el);
        }
      },
      { threshold },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [threshold]);

  return ref;
};
