// Whole seconds only; the header's HTTP-date form is not one the API sends.
const WHOLE_SECONDS = /^\d+$/;

export function parseRetryAfter(value: string | null): number | undefined {
  if (value === null || !WHOLE_SECONDS.test(value)) {
    return undefined;
  }
  const seconds = Number(value);
  // Zero leaves nothing to wait for.
  return seconds > 0 ? seconds : undefined;
}

const SECONDS_PER_MINUTE = 60;

// Rounded up, so the wait shown never ends before the API's does.
export function formatWait(seconds: number): string {
  if (seconds < SECONDS_PER_MINUTE) {
    return countOf({ amount: seconds, unit: 'second' });
  }
  return countOf({
    amount: Math.ceil(seconds / SECONDS_PER_MINUTE),
    unit: 'minute',
  });
}

function countOf({ amount, unit }: { amount: number; unit: string }) {
  return amount === 1 ? `1 ${unit}` : `${amount} ${unit}s`;
}
