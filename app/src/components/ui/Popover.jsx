import { useEffect, useRef } from "react";

// Dropdown sederhana yang menempel di bawah trigger. Menutup saat klik di luar atau Escape.
export default function Popover({ open, onClose, trigger, children, align = "left", className = "" }) {
  const rootRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;

    const handlePointer = (event) => {
      if (!rootRef.current?.contains(event.target)) onClose();
    };
    // Capture + stopPropagation supaya Escape hanya menutup popover, bukan panel di belakangnya.
    const handleKey = (event) => {
      if (event.key !== "Escape") return;
      event.stopPropagation();
      onClose();
    };

    document.addEventListener("mousedown", handlePointer);
    window.addEventListener("keydown", handleKey, true);
    return () => {
      document.removeEventListener("mousedown", handlePointer);
      window.removeEventListener("keydown", handleKey, true);
    };
  }, [open, onClose]);

  return (
    <div ref={rootRef} className="relative">
      {trigger}
      {open && (
        <div
          className={`animate-fade-in absolute top-full z-50 mt-1 rounded-xl border border-stone-200 bg-white p-1.5 shadow-xl ${
            align === "right" ? "right-0" : "left-0"
          } ${className}`}
        >
          {children}
        </div>
      )}
    </div>
  );
}
