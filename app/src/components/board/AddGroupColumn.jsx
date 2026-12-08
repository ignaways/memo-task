import { useRef, useState } from "react";
import { PlusIcon } from "../ui/Icons";
import useTranslation from "../../hooks/useTranslation";

/** Kolom terakhir di board untuk menambah grup baru, dengan outline abu-abu tipis. */
export default function AddGroupColumn({ onAdd }) {
  const { t } = useTranslation();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const submittingRef = useRef(false);

  const reset = () => {
    setEditing(false);
    setName("");
    setError("");
  };

  const submit = async (event) => {
    event.preventDefault();
    if (submittingRef.current) return;
    const value = name.replace(/\s+/g, " ").trim();
    if (!value) return reset();
    submittingRef.current = true;
    setBusy(true);
    setError("");
    try {
      await onAdd(value);
      reset();
    } catch (err) {
      setError(err.message);
    } finally {
      submittingRef.current = false;
      setBusy(false);
    }
  };

  return (
    <div className="w-72 shrink-0 rounded-xl border border-stone-200 p-2.5">
      {editing ? (
        <form onSubmit={submit}>
          <input
            value={name}
            autoFocus
            maxLength={40}
            disabled={busy}
            placeholder={t("board.groupNamePlaceholder")}
            aria-label={t("board.groupName")}
            onChange={(event) => setName(event.target.value)}
            onBlur={(event) => (name.trim() ? submit(event) : reset())}
            onKeyDown={(event) => {
              if (event.key === "Escape") reset();
            }}
            className="w-full rounded-md border border-stone-200 bg-white px-2 py-1.5 text-sm text-stone-900 outline-none focus:border-stone-400"
          />
          {error && <p className="mt-1.5 text-xs text-rose-600">{error}</p>}
        </form>
      ) : (
        <button
          type="button"
          onClick={() => setEditing(true)}
          className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm font-medium text-stone-500 transition hover:bg-stone-100 hover:text-stone-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-secondary-400"
        >
          <PlusIcon size={14} />
          {t("board.addGroup")}
        </button>
      )}
    </div>
  );
}
