"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent, type ReactNode } from "react";
import { addPatient } from "@/lib/patients";
import { CABINETS, type Cabinet } from "@/lib/types";

interface FormState {
  nom: string;
  prenom: string;
  age: string;
  traitement: string;
  praticien: string;
  cabinet: Cabinet;
  notes: string;
}

const INITIAL_STATE: FormState = {
  nom: "",
  prenom: "",
  age: "",
  traitement: "",
  praticien: "",
  cabinet: CABINETS[0],
  notes: "",
};

export default function AjouterPatientPage() {
  const router = useRouter();
  const [form, setForm] = useState<FormState>(INITIAL_STATE);
  const [errors, setErrors] = useState<Partial<Record<keyof FormState, string>>>(
    {}
  );

  function update<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function validate(): boolean {
    const nextErrors: Partial<Record<keyof FormState, string>> = {};
    if (!form.nom.trim()) nextErrors.nom = "Le nom est obligatoire.";
    if (!form.prenom.trim()) nextErrors.prenom = "Le prénom est obligatoire.";
    if (form.age.trim() && Number.isNaN(Number(form.age))) {
      nextErrors.age = "L'âge doit être un nombre.";
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!validate()) return;

    const patient = addPatient({
      nom: form.nom.trim(),
      prenom: form.prenom.trim(),
      age: form.age.trim() ? Number(form.age) : null,
      traitement: form.traitement.trim(),
      praticien: form.praticien.trim(),
      cabinet: form.cabinet,
      notes: form.notes.trim(),
    });

    router.push(`/patients/${patient.id}`);
  }

  return (
    <div className="mx-auto max-w-2xl px-6 py-10">
      <Link
        href="/patients"
        className="text-sm font-medium text-slate-500 hover:text-slate-700"
      >
        ← Retour aux patients
      </Link>

      <h1 className="mt-4 text-2xl font-semibold tracking-tight text-slate-900">
        Ajouter un patient
      </h1>
      <p className="mt-1 text-sm text-slate-500">
        Ces informations sont enregistrées uniquement sur cet appareil.
      </p>

      <form
        onSubmit={handleSubmit}
        className="mt-8 space-y-5 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-100"
        noValidate
      >
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <Field label="Nom" error={errors.nom}>
            <input
              type="text"
              value={form.nom}
              onChange={(e) => update("nom", e.target.value)}
              className={inputClass(!!errors.nom)}
              placeholder="Dupont"
            />
          </Field>
          <Field label="Prénom" error={errors.prenom}>
            <input
              type="text"
              value={form.prenom}
              onChange={(e) => update("prenom", e.target.value)}
              className={inputClass(!!errors.prenom)}
              placeholder="Marie"
            />
          </Field>
          <Field label="Âge" error={errors.age}>
            <input
              type="number"
              min={0}
              max={120}
              value={form.age}
              onChange={(e) => update("age", e.target.value)}
              className={inputClass(!!errors.age)}
              placeholder="35"
            />
          </Field>
          <Field label="Cabinet">
            <select
              value={form.cabinet}
              onChange={(e) => update("cabinet", e.target.value as Cabinet)}
              className={inputClass(false)}
            >
              {CABINETS.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Traitement">
            <input
              type="text"
              value={form.traitement}
              onChange={(e) => update("traitement", e.target.value)}
              className={inputClass(false)}
              placeholder="Aligneurs"
            />
          </Field>
          <Field label="Praticien">
            <input
              type="text"
              value={form.praticien}
              onChange={(e) => update("praticien", e.target.value)}
              className={inputClass(false)}
              placeholder="Dr Sivaprakasam"
            />
          </Field>
        </div>

        <Field label="Notes">
          <textarea
            value={form.notes}
            onChange={(e) => update("notes", e.target.value)}
            rows={3}
            className={inputClass(false)}
            placeholder="Notes cliniques, remarques..."
          />
        </Field>

        <div className="flex justify-end gap-3 pt-2">
          <Link
            href="/patients"
            className="rounded-full px-5 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-slate-100"
          >
            Annuler
          </Link>
          <button
            type="submit"
            className="rounded-full bg-blue-600 px-5 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-blue-700"
          >
            Enregistrer
          </button>
        </div>
      </form>
    </div>
  );
}

function inputClass(hasError: boolean): string {
  return `w-full rounded-xl border-0 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 ring-1 ring-inset placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
    hasError
      ? "ring-red-300 focus:ring-red-500"
      : "ring-slate-200 focus:ring-blue-500"
  }`;
}

function Field({
  label,
  error,
  children,
}: {
  label: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-medium text-slate-600">
        {label}
      </span>
      {children}
      {error && <span className="mt-1 block text-xs text-red-600">{error}</span>}
    </label>
  );
}
