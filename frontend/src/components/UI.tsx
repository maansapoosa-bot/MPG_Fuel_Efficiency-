import type { ReactNode, CSSProperties } from 'react';
import { AlertTriangle, Info, CheckCircle } from 'lucide-react';

export const ChartTooltipStyle = {
  contentStyle: {
    background: '#1c1c1c',
    border: '1px solid #2e2e2e',
    borderRadius: 6, fontSize: 12, color: '#f0f0f0',
    padding: '6px 10px',
    boxShadow: '0 4px 16px rgba(0,0,0,.5)',
  },
  cursor: { stroke: '#3a3a3a', strokeDasharray: '3 3' },
};

export function PageContent({ children, style }: { children: ReactNode; style?: CSSProperties }) {
  return <div className="inner-page" style={style}>{children}</div>;
}

export function PageHeader({ title, subtitle, actions }: {
  title: string; subtitle?: string; actions?: ReactNode;
}) {
  return (
    <div className="page-header" style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '1rem' }}>
      <div>
        <h1>{title}</h1>
        {subtitle && <p style={{ marginTop: '0.25rem', color: 'var(--text-muted)' }}>{subtitle}</p>}
      </div>
      {actions && <div style={{ display: 'flex', gap: '0.5rem', flexShrink: 0, marginTop: '0.25rem' }}>{actions}</div>}
    </div>
  );
}

export function Card({ children, style, className = '' }: {
  children: ReactNode; style?: CSSProperties; className?: string;
}) {
  return <div className={'card ' + className} style={style}>{children}</div>;
}

export function StatBlock({ label, value, delta, sub, accent }: {
  label: string; value: string; delta?: string; sub?: string; accent?: boolean;
}) {
  return (
    <div className="stat-block">
      <div className="stat-label">{label}</div>
      <div className="stat-value" style={accent ? { color: 'var(--orange)' } : undefined}>{value}</div>
      {delta && <div className={'stat-delta ' + (delta.startsWith('+') ? 'up' : 'down')} style={{ fontSize: '0.775rem', fontWeight: 500, color: delta.startsWith('+') ? 'var(--green)' : 'var(--red)' }}>{delta}</div>}
      {sub && <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '0.1rem' }}>{sub}</div>}
    </div>
  );
}

export function InfoRow({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className="info-row">
      <span className="lbl">{label}</span>
      <span className="val" style={strong ? { color: 'var(--orange)', fontWeight: 600 } : undefined}>{value}</span>
    </div>
  );
}

export function ProgressBar({ pct, color }: { pct: number; color?: string }) {
  return (
    <div className="progress-track">
      <div className="progress-fill" style={{ width: Math.min(100, Math.max(0, pct)) + '%', background: color ?? 'var(--orange)' }} />
    </div>
  );
}

type AlertType = 'warn' | 'error' | 'success' | 'info';
const ACLS: Record<AlertType, string> = { warn: 'alert-amber', error: 'alert-red', success: 'alert-green', info: 'alert-info' };
const AICON = (type: AlertType): ReactNode => {
  if (type === 'success') return <CheckCircle  size={15} style={{ flexShrink: 0, marginTop: 1 }} />;
  if (type === 'info')    return <Info         size={15} style={{ flexShrink: 0, marginTop: 1 }} />;
  return                         <AlertTriangle size={15} style={{ flexShrink: 0, marginTop: 1 }} />;
};
export function Alert({ type = 'info', children }: { type?: AlertType; children: ReactNode }) {
  return <div className={'alert ' + ACLS[type]}>{AICON(type)}<span>{children}</span></div>;
}

export function Field({ label, hint, error, required, children }: {
  label: string; hint?: string; error?: string; required?: boolean; children: ReactNode;
}) {
  return (
    <div className="field">
      <label className="field-label">
        {label}{required && <span style={{ color: 'var(--red)', marginLeft: 2 }}>*</span>}
      </label>
      {children}
      {hint && !error && <span className="field-hint">{hint}</span>}
      {error && <span className="field-error">{error}</span>}
    </div>
  );
}

export function Spinner({ size = 'sm' }: { size?: 'sm' | 'lg' }) {
  return <span className={'spinner' + (size === 'lg' ? ' spinner-lg' : '')} />;
}

export function LoadingScreen({ message = 'Loading...' }: { message?: string }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh', flexDirection: 'column', gap: '1rem', background: 'var(--bg)' }}>
      <Spinner size="lg" />
      <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>{message}</p>
    </div>
  );
}

export function ErrorScreen({ title, message, action }: {
  title: string; message: string; action?: ReactNode;
}) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh', flexDirection: 'column', gap: '1rem', padding: '2rem', textAlign: 'center', background: 'var(--bg)' }}>
      <AlertTriangle size={36} style={{ color: 'var(--orange)' }} />
      <h2>{title}</h2>
      <p style={{ maxWidth: 400, color: 'var(--text-muted)' }}>{message}</p>
      {action}
    </div>
  );
}

export function Badge({ children, cls = 'badge-neutral' }: { children: ReactNode; cls?: string }) {
  return <span className={'badge ' + cls}>{children}</span>;
}

export function Divider({ margin }: { margin?: string }) {
  return <hr className="divider" style={margin ? { margin } : undefined} />;
}

export function EmptyState({ icon, message, action }: {
  icon: ReactNode; message: string; action?: ReactNode;
}) {
  return (
    <div className="empty-state">
      {icon}<p>{message}</p>{action}
    </div>
  );
}
