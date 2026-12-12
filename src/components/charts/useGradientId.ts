import { useId } from 'react';

/** SVG-safe unique id prefix (React ids contain characters that break `url(#…)`). */
export function useGradientId(prefix: string): string {
  return `${prefix}-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
}
