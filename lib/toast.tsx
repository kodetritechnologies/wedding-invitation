"use client";

import toast, { Toaster } from "react-hot-toast";

export const notify = {
  success: (message: string) =>
    toast.success(message, {
      duration: 3500,
    }),

  error: (message: string) =>
    toast.error(message, {
      duration: 4500,
    }),

  info: (message: string) =>
    toast(message, {
      duration: 3500,
    }),

  loading: (message: string) => toast.loading(message),

  dismiss: (id?: string) => toast.dismiss(id),
};

export function AppToaster() {
  return (
    <Toaster
      position="top-right"
      gutter={10}
      toastOptions={{
        style: {
          background: "#18181b",
          color: "#f4f4f5",
          border: "1px solid #27272a",
          fontSize: "13px",
          borderRadius: "10px",
          padding: "10px 14px",
        },
        success: {
          iconTheme: {
            primary: "#10b981",
            secondary: "#18181b",
          },
        },
        error: {
          iconTheme: {
            primary: "#f43f5e",
            secondary: "#18181b",
          },
        },
      }}
    />
  );
}
