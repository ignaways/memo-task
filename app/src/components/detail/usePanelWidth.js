import { useCallback, useEffect, useState } from "react";

const STORAGE_KEY = "memo-board.detail-width";
const DESKTOP_QUERY = "(min-width: 1024px)";
export const MIN_WIDTH = 360;
// Ruang minimum yang disisakan untuk sidebar (256px) dan board di sebelah kiri panel.
const RESERVED_LEFT = 256 + 320;

const defaultWidth = () => Math.round(Math.min(760, window.innerWidth * 0.46));

export const clampWidth = (width) => {
  const max = Math.max(MIN_WIDTH, window.innerWidth - RESERVED_LEFT);
  return Math.round(Math.min(Math.max(width, MIN_WIDTH), max));
};

const readWidth = () => {
  try {
    const stored = Number(localStorage.getItem(STORAGE_KEY));
    if (stored > 0) return clampWidth(stored);
  } catch {
    // Penyimpanan tidak tersedia; pakai lebar default.
  }
  return clampWidth(defaultWidth());
};

const storeWidth = (width) => {
  try {
    localStorage.setItem(STORAGE_KEY, String(width));
  } catch {
    // Lebar tetap berlaku selama halaman terbuka.
  }
};

/** Lebar panel detail di desktop. Diatur manual dengan menyeret tepi kiri panel, diingat per browser. */
export default function usePanelWidth() {
  const [width, setWidth] = useState(readWidth);
  const [isDesktop, setIsDesktop] = useState(() => window.matchMedia(DESKTOP_QUERY).matches);

  useEffect(() => {
    const media = window.matchMedia(DESKTOP_QUERY);
    const handleMedia = () => setIsDesktop(media.matches);
    const handleResize = () => setWidth((prev) => clampWidth(prev));
    media.addEventListener("change", handleMedia);
    window.addEventListener("resize", handleResize);
    return () => {
      media.removeEventListener("change", handleMedia);
      window.removeEventListener("resize", handleResize);
    };
  }, []);

  const resize = useCallback((next) => setWidth(clampWidth(next)), []);
  const commit = useCallback((next) => storeWidth(clampWidth(next)), []);

  return { width, isDesktop, resize, commit };
}
