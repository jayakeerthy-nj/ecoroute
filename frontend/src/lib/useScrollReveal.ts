import { useEffect } from 'react';

/**
 * Arms [data-reveal] elements within the document so they animate smoothly into view
 * on scroll using IntersectionObserver. Content remains visible if reduced motion is
 * preferred or IntersectionObserver is unavailable.
 */
export function useScrollReveal(key: string) {
  useEffect(() => {
    if (
      typeof window === 'undefined' ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
      !('IntersectionObserver' in window)
    ) {
      return;
    }

    const elements = Array.from(document.querySelectorAll<HTMLElement>('[data-reveal]'));
    if (elements.length === 0) return;

    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.setAttribute('data-revealed', 'true');
            io.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.12, rootMargin: '0px 0px -40px 0px' },
    );

    for (const el of elements) {
      const rect = el.getBoundingClientRect();
      if (rect.top < window.innerHeight * 0.92) {
        el.setAttribute('data-revealed', 'true');
      } else {
        el.setAttribute('data-reveal-armed', 'true');
        io.observe(el);
      }
    }

    return () => io.disconnect();
  }, [key]);
}
