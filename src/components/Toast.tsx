import { useApp } from '../lib/AppData';

export function Toast() {
  const { toastMsg } = useApp();
  if (!toastMsg) return null;
  return (
    <div className="toast" role="status" aria-live="polite">
      {toastMsg}
    </div>
  );
}
