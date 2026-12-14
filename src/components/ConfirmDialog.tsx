"use client";

import React, { useEffect, useRef } from "react";

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  cancelLabel?: string;
  tone?: "default" | "danger";
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel,
  cancelLabel = "Cancel",
  tone = "default",
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const cancelBtnRef = useRef<HTMLButtonElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (open) {
      previousFocusRef.current = document.activeElement as HTMLElement | null;
      cancelBtnRef.current?.focus();
      const onKeyDown = (e: KeyboardEvent) => {
        if (e.key === "Escape") {
          onCancel();
        }
      };
      window.addEventListener("keydown", onKeyDown);
      return () => {
        window.removeEventListener("keydown", onKeyDown);
        previousFocusRef.current?.focus();
      };
    }
    return undefined;
  }, [open, onCancel]);

  if (!open) {
    return null;
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
      aria-describedby="confirm-dialog-desc"
    >
      <div className="w-full max-w-md rounded-[14px] border border-[#d5e0dd] bg-white p-6 shadow-lg">
        <h2 id="confirm-dialog-title" className="text-xl font-semibold text-[#123b3b]">
          {title}
        </h2>
        <p id="confirm-dialog-desc" className="mt-2 text-base text-[#334b4a]">
          {description}
        </p>
        <div className="mt-6 flex flex-wrap justify-end gap-3">
          <button
            ref={cancelBtnRef}
            type="button"
            onClick={onCancel}
            className="min-h-[44px] rounded-[10px] border border-[#d5e0dd] bg-white px-4 py-2 text-sm font-medium text-[#123b3b] hover:bg-[#f6f8f7]"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={
              tone === "danger"
                ? "min-h-[44px] rounded-[10px] bg-[#b91c1c] px-4 py-2 text-sm font-medium text-white hover:bg-[#991b1b]"
                : "min-h-[44px] rounded-[10px] bg-[#006b5a] px-4 py-2 text-sm font-medium text-white hover:bg-[#005547]"
            }
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
