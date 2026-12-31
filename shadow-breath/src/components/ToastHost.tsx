import '../styles/editorial-notifications.css';

export interface AppToast {
  id: number;
  message: string;
  tone?: 'default' | 'gold' | 'warn';
}

export function ToastHost({ toasts }: { toasts: AppToast[] }) {
  if (toasts.length === 0) return null;
  return (
    <div className="toast-host" role="status" aria-live="polite" aria-atomic="false">
      {toasts.slice(-2).map((toast) => (
        <div
          key={toast.id}
          className={`toast-item ${toast.tone ? `is-${toast.tone}` : ''}`}
        >
          {toast.message}
        </div>
      ))}
    </div>
  );
}
