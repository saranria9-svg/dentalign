import type { Cabinet } from "@/lib/types";

const CABINET_STYLES: Record<Cabinet, string> = {
  Nanteuil: "bg-blue-50 text-blue-700 ring-blue-600/20",
  "Bussy-Saint-Georges": "bg-violet-50 text-violet-700 ring-violet-600/20",
  Serris: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
};

export default function CabinetBadge({ cabinet }: { cabinet: Cabinet }) {
  const style =
    CABINET_STYLES[cabinet] ?? "bg-slate-100 text-slate-600 ring-slate-500/20";

  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset ${style}`}
    >
      {cabinet}
    </span>
  );
}
