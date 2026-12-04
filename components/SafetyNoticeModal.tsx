"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { SAFETY_NOTICE_LINES } from "@/lib/safety-copy";
import styles from "@/styles/retro.module.css";

interface SafetyNoticeModalProps {
  open: boolean;
  onAcknowledge: () => void;
}

export function SafetyNoticeModal({ open, onAcknowledge }: SafetyNoticeModalProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Enter" || e.key === "Escape") onAcknowledge();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onAcknowledge]);

  if (!open || !mounted) return null;

  return createPortal(
    <div className={styles.modalOverlay} role="presentation">
      <div
        className={styles.modalWindow}
        role="dialog"
        aria-modal="true"
        aria-labelledby="safety-notice-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className={styles.titleBar}>
          <span id="safety-notice-title">C:\MODEM\SAFETY.TXT</span>
          <div className={styles.titleBarButtons} aria-hidden>
            <span className={styles.titleBtn} />
            <span className={styles.titleBtn} />
            <span className={styles.titleBtn} />
          </div>
        </div>
        <div className={styles.modalBody}>
          <p className={styles.modalIntro}>
            ┌─────────────────────────────┐
            <br />
            │ 이용·개인정보 안내 │
            <br />
            └─────────────────────────────┘
          </p>
          <ul className={styles.safetyNoticeList}>
            {SAFETY_NOTICE_LINES.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
          <p className={styles.modalHint}>
            <Link href="/privacy" className={styles.inlineLink}>
              /privacy
            </Link>{" "}
            전문 보기
          </p>
        </div>
        <div className={styles.modalActions}>
          <button
            type="button"
            className={styles.modalBtnPrimary}
            onClick={onAcknowledge}
          >
            [확인·동의]
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}