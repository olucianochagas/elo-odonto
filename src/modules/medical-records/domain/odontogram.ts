import type {
  DentitionType,
  OdontogramCondition,
  OdontogramStatus,
  ToothSurface,
} from "@/shared/types/database";

export const PERMANENT_QUADRANTS = {
  upperRight: [18, 17, 16, 15, 14, 13, 12, 11],
  upperLeft: [21, 22, 23, 24, 25, 26, 27, 28],
  lowerRight: [48, 47, 46, 45, 44, 43, 42, 41],
  lowerLeft: [31, 32, 33, 34, 35, 36, 37, 38],
} as const;

export const DECIDUOUS_QUADRANTS = {
  upperRight: [55, 54, 53, 52, 51],
  upperLeft: [61, 62, 63, 64, 65],
  lowerRight: [85, 84, 83, 82, 81],
  lowerLeft: [71, 72, 73, 74, 75],
} as const;

export const PERMANENT_TEETH: readonly number[] = [
  ...PERMANENT_QUADRANTS.upperRight,
  ...PERMANENT_QUADRANTS.upperLeft,
  ...PERMANENT_QUADRANTS.lowerRight,
  ...PERMANENT_QUADRANTS.lowerLeft,
];

export const DECIDUOUS_TEETH: readonly number[] = [
  ...DECIDUOUS_QUADRANTS.upperRight,
  ...DECIDUOUS_QUADRANTS.upperLeft,
  ...DECIDUOUS_QUADRANTS.lowerRight,
  ...DECIDUOUS_QUADRANTS.lowerLeft,
];

export const TOOTH_SURFACES: readonly ToothSurface[] = [
  "whole",
  "M",
  "D",
  "V",
  "L",
  "P",
  "O",
  "I",
] as const;

export const SURFACE_LABELS_PT_BR: Record<ToothSurface, string> = {
  whole: "Dente inteiro",
  M: "Mesial (M)",
  D: "Distal (D)",
  V: "Vestibular (V)",
  L: "Lingual (L)",
  P: "Palatina (P)",
  O: "Oclusal (O)",
  I: "Incisal (I)",
};

export interface ConditionMeta {
  value: OdontogramCondition;
  label: string;
  shortCode: string;
  fillClass: string;
  badgeClass: string;
}

export const ODONTOGRAM_CONDITIONS: readonly ConditionMeta[] = [
  {
    value: "healthy",
    label: "Hígido",
    shortCode: "H",
    fillClass: "fill-card",
    badgeClass: "bg-muted text-foreground",
  },
  {
    value: "caries",
    label: "Cárie",
    shortCode: "C",
    fillClass: "fill-red-500/80 dark:fill-red-500/75",
    badgeClass: "bg-red-100 text-red-900 dark:bg-red-950 dark:text-red-200",
  },
  {
    value: "restoration",
    label: "Restauração",
    shortCode: "R",
    fillClass: "fill-sky-500/80 dark:fill-sky-500/75",
    badgeClass: "bg-sky-100 text-sky-900 dark:bg-sky-950 dark:text-sky-200",
  },
  {
    value: "missing",
    label: "Ausente",
    shortCode: "A",
    fillClass: "fill-slate-400/70 dark:fill-slate-600/80",
    badgeClass: "bg-slate-200 text-slate-800 dark:bg-slate-800 dark:text-slate-200",
  },
  {
    value: "implant",
    label: "Implante",
    shortCode: "IM",
    fillClass: "fill-teal-600/80 dark:fill-teal-500/80",
    badgeClass: "bg-teal-100 text-teal-900 dark:bg-teal-950 dark:text-teal-200",
  },
  {
    value: "endodontics",
    label: "Endodontia (Canal)",
    shortCode: "EN",
    fillClass: "fill-purple-500/80 dark:fill-purple-500/75",
    badgeClass:
      "bg-purple-100 text-purple-900 dark:bg-purple-950 dark:text-purple-200",
  },
  {
    value: "prosthesis",
    label: "Prótese / Coroa",
    shortCode: "PR",
    fillClass: "fill-amber-500/80 dark:fill-amber-500/75",
    badgeClass:
      "bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200",
  },
  {
    value: "fracture",
    label: "Fratura",
    shortCode: "FR",
    fillClass: "fill-orange-500/85 dark:fill-orange-500/80",
    badgeClass:
      "bg-orange-100 text-orange-900 dark:bg-orange-950 dark:text-orange-200",
  },
  {
    value: "extraction_indicated",
    label: "Extração indicada",
    shortCode: "EX",
    fillClass: "fill-rose-700/85 dark:fill-rose-600/80",
    badgeClass: "bg-rose-100 text-rose-900 dark:bg-rose-950 dark:text-rose-200",
  },
  {
    value: "sealant",
    label: "Selante",
    shortCode: "SL",
    fillClass: "fill-emerald-500/80 dark:fill-emerald-500/75",
    badgeClass:
      "bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200",
  },
] as const;

export const ODONTOGRAM_STATUS_LABELS_PT_BR: Record<OdontogramStatus, string> =
  {
    existing: "Existente",
    planned: "Planejado",
    completed: "Concluído",
  };

export function isValidFdiTooth(
  toothFdi: number,
  dentition: DentitionType,
): boolean {
  if (!Number.isInteger(toothFdi)) return false;
  return dentition === "permanent"
    ? PERMANENT_TEETH.includes(toothFdi)
    : DECIDUOUS_TEETH.includes(toothFdi);
}

export function isUpperTooth(toothFdi: number): boolean {
  const quadrant = Math.floor(toothFdi / 10);
  return quadrant === 1 || quadrant === 2 || quadrant === 5 || quadrant === 6;
}

export function getConditionMeta(condition: OdontogramCondition): ConditionMeta {
  return (
    ODONTOGRAM_CONDITIONS.find((item) => item.value === condition) ??
    ODONTOGRAM_CONDITIONS[0]
  );
}

export function getSurfaceLabelPtBr(surface: ToothSurface): string {
  return SURFACE_LABELS_PT_BR[surface];
}

export interface OdontogramEntryItem {
  id: string;
  toothFdi: number;
  dentition: DentitionType;
  surface: ToothSurface;
  condition: OdontogramCondition;
  status: OdontogramStatus;
  notes: string | null;
  recordedAt: string;
  supersededAt?: string | null;
}

export type ToothSurfaceStateMap = Partial<Record<ToothSurface, OdontogramEntryItem>>;
export type OdontogramStateMap = Record<number, ToothSurfaceStateMap>;

export function buildOdontogramState(
  entries: OdontogramEntryItem[],
): OdontogramStateMap {
  const activeEntries = entries
    .filter((entry) => !entry.supersededAt)
    .sort(
      (a, b) =>
        new Date(a.recordedAt).getTime() - new Date(b.recordedAt).getTime(),
    );

  const state: OdontogramStateMap = {};

  for (const entry of activeEntries) {
    if (!state[entry.toothFdi]) {
      state[entry.toothFdi] = {};
    }
    state[entry.toothFdi][entry.surface] = entry;
  }

  return state;
}
