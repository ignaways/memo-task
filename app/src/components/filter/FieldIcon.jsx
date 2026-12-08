import { CalendarIcon, FlagIcon, TargetIcon } from "../ui/Icons";

export default function FieldIcon({ field, size = 13 }) {
  if (field === "status") return <TargetIcon size={size} className="shrink-0" />;
  if (field === "priority") return <FlagIcon size={size} className="shrink-0" />;
  if (field === "startDate" || field === "deadline") return <CalendarIcon size={size} className="shrink-0" />;
  return (
    <span aria-hidden="true" className="w-[13px] shrink-0 text-center text-[11px] font-bold leading-none">
      {field === "tags" ? "#" : "Aa"}
    </span>
  );
}
