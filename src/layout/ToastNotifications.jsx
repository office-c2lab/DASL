import { CircleAlert, CircleCheck, Info, TriangleAlert } from 'lucide-react';
import { Toaster } from 'sonner';

export default function ToastNotifications() {
  return (
    <Toaster
      position="top-right"
      offset={{ top: 24, right: 24, bottom: 24, left: 24 }}
      mobileOffset={{ top: 16, right: 16, bottom: 16, left: 16 }}
      duration={4000}
      containerAriaLabel="알림"
      icons={{
        success: <CircleCheck size={20} className="text-success" aria-hidden="true" />,
        error: <CircleAlert size={20} className="text-error" aria-hidden="true" />,
        warning: <TriangleAlert size={20} className="text-warning" aria-hidden="true" />,
        info: <Info size={20} className="text-primary" aria-hidden="true" />,
      }}
      toastOptions={{
        unstyled: true,
        classNames: {
          toast:
            'flex w-full items-center gap-3 rounded-xl bg-surface p-4 text-sm text-text shadow-lg shadow-navy/10',
          title: 'font-medium',
          icon: 'shrink-0',
        },
      }}
    />
  );
}
