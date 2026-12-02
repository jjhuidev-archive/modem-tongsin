"use client";

import { useCallback, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { generateNickname } from "@/lib/client-session";
import { getRegionShortName } from "@/lib/bjdong-client";
import styles from "@/styles/retro.module.css";

interface RandomNicknameModalProps {
  open: boolean;
  regionCode: string;
  onClose: () => void;
  onApply: (nickname: string) => void;
}

export function RandomNicknameModal({
  open,
  regionCode,
  onClose,
  onApply,
}: RandomNicknameModalProps) {
  const [preview, setPreview] = useState("");
  const [mounted, setMounted] = useState(false);
  const [shortPrefix, setShortPrefix] = useState<string | undefined>();

  useEffect(() => setMounted(true), []);

  const roll = useCallback(
    (prefix?: string) => {
      setPreview(generateNickname(regionCode, prefix ?? shortPrefix));
    },
    [regionCode, shortPrefix]
  );

  useEffect(() => {
    if (!open) return;
    let live = true;
    void getRegionShortName(regionCode).then((short) => {
      if (!live) return;
      setShortPrefix(short);
      setPreview(generateNickname(regionCode, short));
    });
    return () => {
      live = false;
    };
  }, [open, regionCode]);

  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open || !mounted) return null;

  return createPortal(
    <div
      className={styles.modalOverlay}
      role="presentation"
      onClick={onClose}
    >
      <div
        className={styles.modalWindow}
        role="dialog"
        aria-modal="true"
        aria-labelledby="random-nick-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className={styles.titleBar}>
          <span id="random-nick-title">C:\MODEM\RANDOM.EXE</span>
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
            │ 랜덤 익명 ID 미리보기 │
            <br />
            └─────────────────────────────┘
          </p>
          <div className={styles.modalNickBox}>
            <span className={styles.modalNickLabel}>ID=</span>
            <span className={styles.modalNickPreview}>{preview || "…"}</span>
          </div>
          <p className={styles.modalHint}>
            [변경]으로 다른 조합을 받아보세요.
            <br />
            마음에 들면 [적용]을 누르세요.
          </p>
        </div>
        <div className={styles.modalActions}>
          <button
            type="button"
            className={styles.modalBtn}
            onClick={() => roll()}
          >
            [변경]
          </button>
          <button
            type="button"
            className={styles.modalBtnPrimary}
            onClick={() => {
              if (preview) onApply(preview);
              onClose();
            }}
          >
            [적용]
          </button>
          <button type="button" className={styles.modalBtn} onClick={onClose}>
            [취소]
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}