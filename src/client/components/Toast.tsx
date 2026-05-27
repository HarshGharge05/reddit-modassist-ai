type ToastVariant = 'success' | 'error';

export type ToastMessage = {
  id: number;
  title: string;
  description: string;
  variant: ToastVariant;
};

type ToastProps = {
  toast: ToastMessage | null;
  onDismiss: () => void;
};

export const Toast = ({ toast, onDismiss }: ToastProps) => {
  if (!toast) return null;

  const variantStyles =
    toast.variant === 'success'
      ? 'border-emerald-400/40 bg-emerald-950/90 text-emerald-50'
      : 'border-rose-400/40 bg-rose-950/90 text-rose-50';

  return (
    <button
      type="button"
      onClick={onDismiss}
      className={`animate-toast fixed top-5 right-5 z-50 w-[calc(100%-2.5rem)] max-w-sm rounded-2xl border px-5 py-4 text-left shadow-2xl backdrop-blur ${variantStyles}`}
    >
      <div className="flex items-start gap-3">
        <span className="text-2xl">{toast.variant === 'success' ? '✅' : '⚠️'}</span>
        <div>
          <p className="font-bold">{toast.title}</p>
          <p className="mt-1 text-sm opacity-85">{toast.description}</p>
        </div>
      </div>
    </button>
  );
};
