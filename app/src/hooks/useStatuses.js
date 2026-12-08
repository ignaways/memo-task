import { createContext, useContext, useMemo } from "react";
import { createStatusSet } from "../constants/columns";
import useTranslation from "./useTranslation";

export const StatusContext = createContext(null);

/** Membuat helper status dari daftar grup sebuah kategori. */
export function useStatusSet(statuses) {
  const { t } = useTranslation();
  return useMemo(() => createStatusSet(statuses, t), [statuses, t]);
}

/** Helper status kategori yang sedang dibuka (disediakan CategoryBoard). */
export default function useStatuses() {
  const context = useContext(StatusContext);
  const fallback = useStatusSet(null);
  return context ?? fallback;
}
