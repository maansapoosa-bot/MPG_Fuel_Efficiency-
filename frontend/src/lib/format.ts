/** Shared formatting helpers */

export const MPG_TO_KML = 2.35215;

export function mpgToKml(mpg: number): number {
  return Math.round((mpg / MPG_TO_KML) * 100) / 100;
}

export function fmtMpg(v: number): string {
  return v.toFixed(1);
}

export function fmtKml(v: number): string {
  return v.toFixed(2);
}

export function fmtCurrency(v: number, symbol = '$'): string {
  return `${symbol}${v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function fmtNumber(v: number, decimals = 0): string {
  return v.toLocaleString('en-US', { maximumFractionDigits: decimals });
}

export function fmtPct(v: number, decimals = 1): string {
  return `${v.toFixed(decimals)}%`;
}

export function efficiencyLabel(mpg: number): { label: string; cls: string } {
  if (mpg >= 40) return { label: 'Excellent', cls: 'badge-green' };
  if (mpg >= 30) return { label: 'Good',      cls: 'badge-green' };
  if (mpg >= 22) return { label: 'Average',   cls: 'badge-amber' };
  if (mpg >= 15) return { label: 'Below avg', cls: 'badge-amber' };
  return              { label: 'Poor',       cls: 'badge-red'   };
}

/** Recharts tooltip style object — reuse everywhere */
export const TT_STYLE = {
  contentStyle: {
    background: '#fff',
    border: '1px solid #e2e0da',
    borderRadius: 6,
    fontSize: 12,
    color: '#1a1a1a',
    padding: '6px 10px',
    boxShadow: '0 2px 8px rgba(0,0,0,.08)',
  },
  cursor: { stroke: '#e2e0da' },
};
