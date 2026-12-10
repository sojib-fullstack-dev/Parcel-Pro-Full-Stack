"use client";

import { Toaster as SonnerToaster } from "sonner";

/**
 * Global toast renderer. Mounted once in the root layout.
 */
export function Toaster() {
  return (
    <SonnerToaster
      position="top-right"
      richColors
      closeButton
      toastOptions={{ duration: 4000 }}
    />
  );
}
