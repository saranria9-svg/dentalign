"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { listPatients } from "@/lib/patients";
import { CABINETS } from "@/lib/types";

export default function Home() {
  const [total, setTotal] = useState<number | null>(null);
  const [perCabinet, setPerCabinet] = useState<Record<string, number>>({});

  useEffect(() => {
    const patients = listPatients();
    setTotal(patients.length);
    const counts: Record<string, number> = {};
    for (const cabinet of CABINETS) counts[cabinet] = 0;
    for (const patient of patients) {
      counts[patient.cabinet] = (counts[patient.cabinet] ?? 0) + 1;
    }
    setPerCabinet(counts);
  }, []);

  return (
    <div className="mx-auto max-w-5xl px-6 py-10 md:py-16">
      <div className="mb-10">
        <p className="text-sm font-medium text-blue-600">Cabinet Dentaire</p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight text-slate-900 md:text-4xl">
          Application Aligneurs 3D
        </h1>
        <p className="mt-3 max-w-xl text-slate-500">
          Importez les scans 3Shape de vos patients, visualisez les arcades
          maxillaire et mandibulaire en 3D, et suivez vos dossiers directement
          depuis le cabinet.
        </p>

        <div className="mt-8 flex flex-wrap gap-3">
          <Link
            href="/patients"
            className="inline-flex items-center rounded-full bg-blue-600 px-5 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-blue-700"
          >
            Voir les patients
          </Link>
          <Link
            href="/ajouter-patient"
            className="inline-flex items-center rounded-full bg-white px-5 py-2.5 text-sm font-medium text-slate-700 shadow-sm ring-1 ring-inset ring-slate-200 transition hover:bg-slate-50"
          >
            Ajouter un patient
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-100">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
            Total patients
          </p>
          <p className="mt-2 text-3xl font-semibold text-slate-900">
            {total ?? "—"}
          </p>
        </div>
        {CABINETS.map((cabinet) => (
          <div
            key={cabinet}
            className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-100"
          >
            <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
              {cabinet}
            </p>
            <p className="mt-2 text-3xl font-semibold text-slate-900">
              {perCabinet[cabinet] ?? 0}
            </p>
          </div>
        ))}
      </div>

      <div className="mt-10 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-100">
        <h2 className="text-base font-semibold text-slate-900">
          Comment ça marche
        </h2>
        <ol className="mt-4 space-y-3 text-sm text-slate-600">
          <li className="flex gap-3">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-blue-50 text-xs font-semibold text-blue-600">
              1
            </span>
            Créez une fiche patient depuis « Ajouter un patient ».
          </li>
          <li className="flex gap-3">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-blue-50 text-xs font-semibold text-blue-600">
              2
            </span>
            Ouvrez sa fiche et importez le dossier exporté depuis 3Shape
            (STL, JSON, textures).
          </li>
          <li className="flex gap-3">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-blue-50 text-xs font-semibold text-blue-600">
              3
            </span>
            Les arcades maxillaire et mandibulaire s&apos;affichent
            automatiquement en 3D : tournez, zoomez et basculez entre les
            arcades.
          </li>
        </ol>
      </div>
    </div>
  );
}
