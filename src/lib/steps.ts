/** Pasos del formulario de un episodio. Los 4 primeros forman el «modo rápido». */
export const STEPS = [
  { key: 'cuando', label: 'Cuándo' },
  { key: 'intensidad', label: 'Intensidad' },
  { key: 'donde', label: 'Dónde' },
  { key: 'medicacion', label: 'Medicación' },
  { key: 'sintomas', label: 'Síntomas' },
  { key: 'causas', label: 'Causas' },
  { key: 'alivio', label: 'Alivio' },
  { key: 'notas', label: 'Notas' },
] as const;

export type StepKey = (typeof STEPS)[number]['key'];

/** Número de pasos del modo rápido (Cuándo, Intensidad, Dónde, Medicación). */
export const QUICK_STEPS = 4;

export function stepIndex(param: string | null): number {
  const i = STEPS.findIndex((s) => s.key === param);
  return i < 0 ? 0 : i;
}
