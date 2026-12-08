import { useRef, useState } from "react";
import { MIN_WIDTH } from "./usePanelWidth";
import useTranslation from "../../hooks/useTranslation";

const DRAG_THRESHOLD = 3;
const KEYBOARD_STEP = 24;

/** Pegangan di tepi kiri panel detail, seperti Notion: seret untuk mengubah lebar, klik untuk menutup. */
export default function PanelResizeHandle({ width, onResize, onCommit, onClose }) {
  const { t } = useTranslation();
  const dragRef = useRef(null);
  const [dragging, setDragging] = useState(false);

  const handlePointerDown = (event) => {
    if (event.button !== 0) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    dragRef.current = { startX: event.clientX, startWidth: width, moved: false, lastWidth: width };
  };

  const handlePointerMove = (event) => {
    const drag = dragRef.current;
    if (!drag) return;
    const dx = event.clientX - drag.startX;
    if (!drag.moved && Math.abs(dx) < DRAG_THRESHOLD) return;
    if (!drag.moved) {
      drag.moved = true;
      setDragging(true);
      document.body.style.userSelect = "none";
      document.body.style.cursor = "col-resize";
    }
    // Panel ada di kanan: menyeret ke kiri membuatnya lebih lebar.
    drag.lastWidth = drag.startWidth - dx;
    onResize(drag.lastWidth);
  };

  const finish = (cancelled = false) => {
    const drag = dragRef.current;
    if (!drag) return;
    dragRef.current = null;
    document.body.style.userSelect = "";
    document.body.style.cursor = "";
    setDragging(false);

    if (drag.moved) {
      onCommit(drag.lastWidth);
      return;
    }
    if (!cancelled) onClose();
  };

  const handleKeyDown = (event) => {
    const step = { ArrowLeft: KEYBOARD_STEP, ArrowRight: -KEYBOARD_STEP }[event.key];
    if (step) {
      event.preventDefault();
      onResize(width + step);
      onCommit(width + step);
    } else if (event.key === "Enter") {
      event.preventDefault();
      onClose();
    }
  };

  return (
    <div
      role="separator"
      aria-orientation="vertical"
      aria-label={t("detail.resize")}
      aria-valuenow={width}
      aria-valuemin={MIN_WIDTH}
      tabIndex={0}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={() => finish()}
      onPointerCancel={() => finish(true)}
      onKeyDown={handleKeyDown}
      className="group absolute inset-y-0 -left-1.5 z-10 w-3 cursor-col-resize touch-none focus:outline-none"
    >
      <span
        className={`absolute inset-y-0 left-1/2 w-0.5 -translate-x-1/2 transition-colors ${
          dragging ? "bg-secondary-400" : "bg-transparent group-hover:bg-stone-300 group-focus-visible:bg-secondary-400"
        }`}
      />
      {!dragging && (
        <span
          role="tooltip"
          className="pointer-events-none absolute top-1/2 right-full mr-2 hidden -translate-y-1/2 whitespace-nowrap rounded-md bg-stone-900 px-2 py-1 text-[11px] leading-snug text-stone-300 shadow-lg group-hover:block"
        >
          <span className="font-semibold text-white">{t("detail.handleClose")}</span> {t("detail.handleCloseHint")}
          <br />
          <span className="font-semibold text-white">{t("detail.handleResize")}</span> {t("detail.handleResizeHint")}
        </span>
      )}
    </div>
  );
}
