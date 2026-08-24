export const CABINETS = ["Nanteuil", "Bussy-Saint-Georges", "Serris"] as const;

export type Cabinet = (typeof CABINETS)[number];

export interface Patient {
  id: string;
  nom: string;
  prenom: string;
  age: number | null;
  traitement: string;
  praticien: string;
  cabinet: Cabinet;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export type NewPatientInput = Omit<Patient, "id" | "createdAt" | "updatedAt">;
