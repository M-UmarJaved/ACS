import { useEffect } from 'react';

/**
 * Adds the `is-visible` class to every `.reveal` element inside the page as it
 * scrolls into view. Call once per page component; pass a dependency that
 * changes when the page content changes.
 */
export default function useReveal(dep) {
    useEffect(() => {
        const nodes = document.querySelectorAll('.reveal:not(.is-visible)');
        if (!('IntersectionObserver' in window)) {
            nodes.forEach((n) => n.classList.add('is-visible'));
            return undefined;
        }
        const io = new IntersectionObserver(
            (entries) => {
                entries.forEach((entry) => {
                    if (entry.isIntersecting) {
                        entry.target.classList.add('is-visible');
                        io.unobserve(entry.target);
                    }
                });
            },
            { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
        );
        nodes.forEach((n) => io.observe(n));
        return () => io.disconnect();
    }, [dep]);
}
