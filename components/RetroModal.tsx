"use client";

import { useCallback, useEffect, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import styles from "@/styles/retro.module.css";

type ConfirmOptions = {
  title?: string;
  confirmLabel?: string;
  cancelLabel?: string;
};

type AlertOptions = {
  title?: string;
  okLabel?: string;
};

type PendingConfirm = {
  kind: "confirm" | "alert";
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  okLabel?: string;
  resolve: (value: boolean) => void;
};

function ModalView({
  request,
  onClose,
}: {
  request: PendingConfirm;
  onClose: (result: boolean) => void;
}) {
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        onClose(request.kind === "confirm" ? false : true);
      }
      if (e.key === "Enter" && request.kind === "alert") {
        onClose(true);
      }
      if (request.kind === "confirm") {
        const k = e.key.toLowerCase();
        if (k === "y") onClose(true);
        if (k === "n") onClose(false);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, request.kind]);

  return (
    <div
      className={styles.modalOverlay}
      role="presentation"
      onClick={() => onClose(request.kind === "confirm" ? false : true)}
    >
      <div
        className={styles.modalWindow}
        role="dialog"
        aria-modal="true"
        aria-labelledby="retro-modal-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className={styles.titleBar}>
          <span id="retro-modal-title">{request.title}</span>
          <div className={styles.titleBarButtons} aria-hidden>
            <span className={styles.titleBtn} />
            <span className={styles.titleBtn} />
            <span className={styles.titleBtn} />
          </div>
        </div>
        <div className={styles.modalBody}>
          <pre className={styles.modalMessage}>{request.message}</pre>
        </div>
        <div className={styles.modalActions}>
          {request.kind === "confirm" ? (
            <>
              <button
                type="button"
                className={styles.modalBtnPrimary}
                autoFocus
                onClick={() => onClose(true)}
              >
                [{request.confirmLabel ?? "예(Y)"}]
              </button>
              <button
                type="button"
                className={styles.modalBtn}
                onClick={() => onClose(false)}
              >
                [{request.cancelLabel ?? "아니오(N)"}]
              </button>
            </>
          ) : (
            <button
              type="button"
              className={styles.modalBtnPrimary}
              autoFocus
              onClick={() => onClose(true)}
            >
              [{request.okLabel ?? "확인(Enter)"}]
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export function useRetroModal() {
  const [pending, setPending] = useState<PendingConfirm | null>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  const close = useCallback((result: boolean) => {
    setPending((p) => {
      p?.resolve(result);
      return null;
    });
  }, []);

  const confirm = useCallback((message: string, options?: ConfirmOptions) => {
    return new Promise<boolean>((resolve) => {
      setPending({
        kind: "confirm",
        title: options?.title ?? "═══ 확인 ═══",
        message,
        confirmLabel: options?.confirmLabel,
        cancelLabel: options?.cancelLabel,
        resolve,
      });
    });
  }, []);

  const alert = useCallback((message: string, options?: AlertOptions) => {
    return new Promise<void>((resolve) => {
      setPending({
        kind: "alert",
        title: options?.title ?? "═══ 알림 ═══",
        message,
        okLabel: options?.okLabel,
        resolve: (ok) => {
          if (ok) resolve();
        },
      });
    });
  }, []);

  const ModalHost: ReactNode =
    mounted && pending
      ? createPortal(
          <ModalView request={pending} onClose={close} />,
          document.body
        )
      : null;

  return { confirm, alert, ModalHost, modalOpen: pending !== null };
}