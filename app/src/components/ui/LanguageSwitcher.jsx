import { LANGUAGES } from "../../i18n/translations";
import useTranslation from "../../hooks/useTranslation";

const VARIANTS = {
  dark: {
    root: "border-white/20 bg-primary-900/40",
    active: "bg-white text-primary-800",
    idle: "text-primary-200 hover:text-white",
    ring: "focus-visible:ring-white/70",
  },
  light: {
    root: "border-stone-200 bg-white",
    active: "bg-primary-800 text-white",
    idle: "text-stone-500 hover:text-stone-900",
    ring: "focus-visible:ring-secondary-400",
  },
};

export default function LanguageSwitcher({ variant = "dark", className = "" }) {
  const styles = VARIANTS[variant];
  const { lang, setLang, t } = useTranslation();

  return (
    <div
      role="radiogroup"
      aria-label={t("common.language")}
      className={`inline-flex rounded-lg border p-0.5 text-xs font-semibold ${styles.root} ${className}`}
    >
      {LANGUAGES.map((item) => {
        const active = item.id === lang;
        return (
          <button
            key={item.id}
            type="button"
            role="radio"
            aria-checked={active}
            title={item.name}
            onClick={() => setLang(item.id)}
            className={`rounded-md px-2.5 py-1 transition focus:outline-none focus-visible:ring-2 ${styles.ring} ${
              active ? styles.active : styles.idle
            }`}
          >
            {item.label}
          </button>
        );
      })}
    </div>
  );
}
