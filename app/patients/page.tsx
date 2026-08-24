"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import CabinetBadge from "@/components/Badge";
import ConfirmDialog from "@/components/ConfirmDialog";
import EmptyState from "@/components/EmptyState";
import { formatDate, initials } from "@/lib/format";
import { deletePatient, listPatients } from "@/lib/patients";
import { deleteScan } from "@/lib/db";
import { CABINETS, type Patient } from "@/lib/types";

const FILTERS = ["Tous", ...CABINETS] as const;

export default function PatientsPage() {
  const [patients, setPatients] = useState<Patient[]>([]);
  const [recherche, setRecherche] = useState("");
  const [cabinet, setCabinet] = useState<(typeof FILTERS)[number]>("Tous");
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    setPatients(listPatients());
    setLoaded(true);
  }, []);

  const filtered = useMemo(() => {
    const query = recherche.trim().toLowerCase();
    return patients.filter((p) => {
      const matchesQuery =
        query.length === 0 ||
        p.nom.toLowerCase().includes(query) ||
        p.prenom.toLowerCase().includes(query);
      const matchesCabinet = cabinet === "Tous" || p.cabinet === cabinet;
      return matchesQuery && matchesCabinet;
    });
  }, [patients, recherche, cabinet]);

  async function confirmDelete() {
    if (!pendingDeleteId) return;
    deletePatient(pendingDeleteId);
    await deleteScan(pendingDeleteId);
    setPatients(listPatients());
    setPendingDeleteId(null);
  }

  const patientToDelete = patients.find((p) => p.id === pendingDeleteId);

  return (
    <div className="mx-auto max-w-5xl px-6 py-10">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Patients
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {patients.length} patient{patients.length > 1 ? "s" : ""}{" "}
            enregistré{patients.length > 1 ? "s" : ""}
          </p>
        </div>
        <Link
          href="/ajouter-patient"
          className="inline-flex items-center rounded-full bg-blue-600 px-5 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-blue-700"
        >
          + Ajouter un patient
        </Link>
      </div>

      <div className="mb-6 flex flex-wrap gap-3">
        <input
          type="text"
          placeholder="Rechercher un patient..."
          value={recherche}
          onChange={(e) => setRecherche(e.target.value)}
          className="w-full max-w-xs rounded-full border-0 bg-white px-4 py-2.5 text-sm shadow-sm ring-1 ring-inset ring-slate-200 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
        <select
          value={cabinet}
          onChange={(e) =>
            setCabinet(e.target.value as (typeof FILTERS)[number])
          }
          className="rounded-full border-0 bg-white px-4 py-2.5 text-sm shadow-sm ring-1 ring-inset ring-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          {FILTERS.map((f) => (
            <option key={f} value={f}>
              {f}
            </option>
          ))}
        </select>
      </div>

      {loaded && patients.length === 0 && (
        <EmptyState
          icon={<span>🦷</span>}
          title="Aucun patient pour le moment"
          description="Ajoutez votre premier patient pour commencer à importer ses scans 3D."
          action={
            <Link
              href="/ajouter-patient"
              className="inline-flex items-center rounded-full bg-blue-600 px-5 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-blue-700"
            >
              Ajouter un patient
            </Link>
          }
        />
      )}

      {loaded && patients.length > 0 && filtered.length === 0 && (
        <EmptyState
          title="Aucun résultat"
          description="Aucun patient ne correspond à votre recherche."
        />
      )}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {filtered.map((p) => (
          <div
            key={p.id}
            className="group flex items-center justify-between gap-3 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-100 transition hover:shadow-md"
          >
            <Link
              href={`/patients/${p.id}`}
              className="flex min-w-0 flex-1 items-center gap-3"
            >
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-blue-50 text-sm font-semibold text-blue-700">
                {initials(p.nom, p.prenom)}
              </span>
              <span className="min-w-0">
                <span className="block truncate text-sm font-medium text-slate-900">
                  {p.prenom} {p.nom}
                </span>
                <span className="mt-1 flex flex-wrap items-center gap-2">
                  <CabinetBadge cabinet={p.cabinet} />
                  <span className="text-xs text-slate-400">
                    {formatDate(p.createdAt)}
                  </span>
                </span>
              </span>
            </Link>
            <button
              type="button"
              onClick={() => setPendingDeleteId(p.id)}
              className="shrink-0 rounded-full p-2 text-slate-300 opacity-0 transition hover:bg-red-50 hover:text-red-500 group-hover:opacity-100"
              aria-label={`Supprimer ${p.prenom} ${p.nom}`}
              title="Supprimer"
            >
              ✕
            </button>
          </div>
        ))}
      </div>

      <ConfirmDialog
        open={pendingDeleteId !== null}
        title="Supprimer ce patient ?"
        description={
          patientToDelete
            ? `${patientToDelete.prenom} ${patientToDelete.nom} et ses scans 3D seront définitivement supprimés.`
            : undefined
        }
        confirmLabel="Supprimer"
        destructive
        onConfirm={confirmDelete}
        onCancel={() => setPendingDeleteId(null)}
      />
    </div>
  );
}
