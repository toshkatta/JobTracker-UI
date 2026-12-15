// A fixed locale, never the browser's, so every screen groups digits alike.
// Bulgarian groups with a no-break space, and leaves four digits ungrouped.
const salaryFormat = new Intl.NumberFormat('bg-BG', {
  maximumFractionDigits: 0,
});

// `undefined` when none is set, which is not the same as 0.
export function formatSalary(salary: number | null): string | undefined {
  return salary === null ? undefined : salaryFormat.format(salary);
}
