"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const NAV_ITEMS = [
  { href: "/", label: "Tableau de bord", icon: "⌂" },
  { href: "/patients", label: "Patients", icon: "☰" },
  { href: "/ajouter-patient", label: "Ajouter un patient", icon: "＋" },
];

export default function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="hidden w-64 shrink-0 flex-col border-r border-slate-200 bg-white/80 px-4 py-6 backdrop-blur md:flex">
      <div className="mb-8 flex items-center gap-2 px-2">
        <span className="text-2xl">🦷</span>
        <div>
          <p className="text-sm font-semibold text-slate-900">
            Cabinet Dentaire
          </p>
          <p className="text-xs text-slate-500">Aligneurs &amp; Suivi 3D</p>
        </div>
      </div>

      <nav className="flex flex-1 flex-col gap-1">
        {NAV_ITEMS.map((item) => {
          const isActive =
            item.href === "/"
              ? pathname === "/"
              : pathname === item.href || pathname.startsWith(`${item.href}/`);

          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                isActive
                  ? "bg-blue-600 text-white shadow-sm"
                  : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              }`}
            >
              <span aria-hidden className="text-base">
                {item.icon}
              </span>
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="rounded-xl bg-slate-50 px-3 py-3 text-xs text-slate-400">
        Données enregistrées localement sur cet appareil.
      </div>
    </aside>
  );
}
