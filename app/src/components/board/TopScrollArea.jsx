import { useEffect, useRef, useState } from "react";

/**
 * Area scroll horizontal dengan scrollbar tipis di atas konten. Scrollbar bawah disembunyikan,
 * posisi keduanya disinkronkan. Scrollbar atas hanya muncul jika konten lebih lebar dari container.
 */
export default function TopScrollArea({ children, className = "" }) {
  const barRef = useRef(null);
  const contentRef = useRef(null);
  const syncing = useRef(false);
  const [size, setSize] = useState({ scroll: 0, client: 0 });

  useEffect(() => {
    const content = contentRef.current;
    if (!content) return undefined;
    const measure = () =>
      setSize((prev) =>
        prev.scroll === content.scrollWidth && prev.client === content.clientWidth
          ? prev
          : { scroll: content.scrollWidth, client: content.clientWidth }
      );
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(content);
    Array.from(content.children).forEach((child) => observer.observe(child));
    return () => observer.disconnect();
  }, [children]);

  const sync = (from, to) => {
    if (syncing.current) {
      syncing.current = false;
      return;
    }
    if (!to || to.scrollLeft === from.scrollLeft) return;
    syncing.current = true;
    to.scrollLeft = from.scrollLeft;
  };

  const overflowing = size.scroll > size.client + 1;

  return (
    <div className={className}>
      <div
        ref={barRef}
        aria-hidden="true"
        onScroll={(event) => sync(event.currentTarget, contentRef.current)}
        className={`scrollbar-slim overflow-x-auto overflow-y-hidden transition-opacity ${
          overflowing ? "mb-3 h-2 opacity-100" : "h-0 opacity-0"
        }`}
      >
        <div style={{ width: size.scroll, height: 1 }} />
      </div>
      <div ref={contentRef} onScroll={(event) => sync(event.currentTarget, barRef.current)} className="scrollbar-none overflow-x-auto">
        {children}
      </div>
    </div>
  );
}
