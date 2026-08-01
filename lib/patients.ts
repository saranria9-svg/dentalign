"use client";

import type { NewPatientInput, Patient } from "./types";

export type { Cabinet, NewPatientInput, Patient } from "./types";
export { CABINETS } from "./types";

const STORAGE_KEY = "mad:patients:v1";

function isBrowser(): boolean {
  return typeof window !== "undefined";
}

function readAll(): Patient[] {
  if (!isBrowser()) return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed as Patient[];
  } catch (error) {
    console.error("Impossible de lire les patients enregistrés :", error);
    return [];
  }
}

function writeAll(patients: Patient[]): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(patients));
  } catch (error) {
    console.error("Impossible d'enregistrer les patients :", error);
  }
}

function generateId(): string {
  if (isBrowser() && "randomUUID" in window.crypto) {
    return window.crypto.randomUUID();
  }
  return `p_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

/** Returns all patients, sorted alphabetically by last name then first name. */
export function listPatients(): Patient[] {
  return readAll().sort((a, b) => {
    const byNom = a.nom.localeCompare(b.nom, "fr", { sensitivity: "base" });
    if (byNom !== 0) return byNom;
    return a.prenom.localeCompare(b.prenom, "fr", { sensitivity: "base" });
  });
}

export function getPatient(id: string): Patient | undefined {
  return readAll().find((p) => p.id === id);
}

export function addPatient(input: NewPatientInput): Patient {
  const now = new Date().toISOString();
  const patient: Patient = {
    ...input,
    id: generateId(),
    createdAt: now,
    updatedAt: now,
  };
  const all = readAll();
  all.push(patient);
  writeAll(all);
  return patient;
}

export function updatePatient(
  id: string,
  updates: Partial<NewPatientInput>
): Patient | undefined {
  const all = readAll();
  const index = all.findIndex((p) => p.id === id);
  if (index === -1) return undefined;
  const updated: Patient = {
    ...all[index],
    ...updates,
    updatedAt: new Date().toISOString(),
  };
  all[index] = updated;
  writeAll(all);
  return updated;
}

export function deletePatient(id: string): void {
  writeAll(readAll().filter((p) => p.id !== id));
}
