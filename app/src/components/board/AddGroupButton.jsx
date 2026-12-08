import { useRef, useState } from "react";
import Popover from "../ui/Popover";
import { PlusIcon } from "../ui/Icons";
import useTranslation from "../../hooks/useTranslation";

/** Tombol "+ Tambah grup" bergaris putus-putus di toolbar board; nama grup diisi lewat popover. */
export default function AddGroupButton({ onAdd }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const submittingRef = useRef(false);

  const close = () => {
    setOpen(false);
    setName("");
    setError("");
  };

  const submit = async (event) => {
    event.preventDefault();
    if (submittingRef.current) return;
    const value = name.replace(/\s+/g, " ").trim();
    if (!value) return close();
    submittingRef.current = true;
    setBusy(true);
    setError("");
    try {
      await onAdd(value);
      close();
    } catch (err) {
      setError(err.message);
    } finally {
      submittingRef.current = false;
      setBusy(false);
    }
  };

  return (
    <Popover
      open={open}
      onClose={close}
      align="right"
      className="w-64 p-3"
      trigger={
        <button
          type="button"
          onClick={() => (open ? close() : setOpen(true))}
          aria-haspopup="dialog"
          aria-expanded={open}
          className={`inline-flex h-8 items-center gap-2 rounded-lg border border-dashed px-3 text-sm font-medium transition focus:outline-none focus-visible:ring-2 focus-visible:ring-secondary-400 ${
            open
              ? "border-stone-400 bg-stone-50 text-stone-800"
              : "border-stone-300 text-stone-500 hover:border-stone-400 hover:bg-stone-50 hover:text-stone-800"
          }`}
        >
          <PlusIcon size={14} />
          {t("board.addGroup")}
        </button>
      }
    >
      <form onSubmit={submit}>
        <label htmlFor="new-group-name" className="block text-[11px] font-medium text-stone-500">
          {t("board.groupName")}
        </label>
        <input
          id="new-group-name"
          value={name}
          autoFocus
          maxLength={40}
          disabled={busy}
          placeholder={t("board.groupNamePlaceholder")}
          onChange={(event) => setName(event.target.value)}
          className="mt-1 w-full rounded-md border border-stone-200 bg-white px-2 py-1.5 text-sm text-stone-900 outline-none focus:border-stone-400"
        />
        {error && <p className="mt-1.5 text-xs text-rose-600">{error}</p>}
      </form>
    </Popover>
  );
}
