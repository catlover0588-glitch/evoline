import formsRaw from "@/data/forms.json";
import { getSpeciesByDexId } from "./data";
import type { FormKind, FormVariant, PokemonType, Stats } from "./types";

const FORMS = formsRaw as unknown as FormVariant[];

export function allForms(): FormVariant[] { return FORMS; }

export function formsForSpecies(dexId: number): FormVariant[] {
  return FORMS.filter((f) => f.baseDexId === dexId);
}

export function getForm(id: string): FormVariant | undefined {
  return FORMS.find((f) => f.id === id);
}

export const FORM_KINDS: FormKind[] = ["regional", "form", "costume", "mega", "gigantamax", "dynamax"];

export const FORM_KIND_LABELS: Record<FormKind, string> = {
  regional: "Regional forms",
  form: "Alternate forms",
  costume: "Costumes",
  mega: "Mega Evolutions",
  gigantamax: "Gigantamax",
  dynamax: "Dynamax",
};

export function formsByKind(): { kind: FormKind; items: FormVariant[] }[] {
  return FORM_KINDS.map((kind) => ({ kind, items: FORMS.filter((f) => f.kind === kind) }))
    .filter((g) => g.items.length > 0);
}

/** Distinct base species that have at least one variant. */
export function speciesWithForms(): number[] {
  return [...new Set(FORMS.map((f) => f.baseDexId))].sort((a, b) => a - b);
}

/**
 * Base stats for a species, honouring a selected form's override.
 * Regional forms in particular have different stats to the base species.
 */
export function statsFor(dexId: number, formId?: string): Stats {
  const form = formId ? getForm(formId) : undefined;
  if (form?.stats) return form.stats;
  return getSpeciesByDexId(dexId)?.stats ?? { attack: 0, defense: 0, stamina: 0 };
}

/** Types for a species, honouring a selected form's override. */
export function typesFor(dexId: number, formId?: string): PokemonType[] {
  const form = formId ? getForm(formId) : undefined;
  if (form?.types?.length) return form.types;
  return getSpeciesByDexId(dexId)?.types ?? [];
}
