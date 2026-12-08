import { CATEGORY_ICONS } from "../../constants/categoryIcons";

/** Ikon task: preset (garis, warna mengikuti teks) atau emoji. Tanpa ikon, tampilkan `fallback` jika ada. */
export default function TaskIcon({ icon, size = 16, fallback = null, className = "" }) {
  if (!icon) return fallback;
  const preset = CATEGORY_ICONS.find((item) => item.id === icon);
  if (preset) {
    const Icon = preset.Icon;
    return (
      <span aria-hidden="true" className={`inline-flex shrink-0 items-center justify-center ${className}`}>
        <Icon size={size} />
      </span>
    );
  }
  return (
    <span
      aria-hidden="true"
      className={`inline-flex shrink-0 items-center justify-center leading-none ${className}`}
      style={{ fontSize: size, width: size * 1.15, height: size * 1.15 }}
    >
      {icon}
    </span>
  );
}
