"use client";

import {
  Toast,
  ToastClose,
  ToastDescription,
  ToastProvider,
  ToastTitle,
  ToastViewport,
} from "@/components/ui/toast";
import { useT } from "@/lib/i18n/client";
import { useToast } from "@/components/ui/use-toast";

export function Toaster() {
  const t = useT();
  const { toasts } = useToast();

  return (
    <ToastProvider swipeDirection="down" duration={5000}>
      {toasts.map(function ({ id, title, description, action, ...props }) {
        return (
          <Toast key={id} {...props}>
            <div className="grid gap-1">
              {title && <ToastTitle>{t(title)}</ToastTitle>}
              {description && (
                <ToastDescription className="text-foreground">
                  {t(description)}
                </ToastDescription>
              )}
            </div>
            {action}
            <ToastClose />
          </Toast>
        );
      })}
      <ToastViewport />
    </ToastProvider>
  );
}
