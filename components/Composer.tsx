"use client";

import { useState, type KeyboardEvent } from "react";
import { POST_TTL_HOURS } from "@/lib/post-ttl";
import { validatePostBody } from "@/lib/validation";
import styles from "@/styles/retro.module.css";

interface ComposerProps {
  onSubmit: (body: string) => Promise<string | null>;
  disabled?: boolean;
}

export function Composer({ onSubmit, disabled }: ComposerProps) {
  const [body, setBody] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  const len = body.length;
  const counterClass =
    len > 250 ? `${styles.counter} ${styles.counterWarn}` : styles.counter;

  async function handleSubmit() {
    const validation = validatePostBody(body);
    if (!validation.ok) {
      setError(validation.message);
      return;
    }

    setSending(true);
    setError(null);
    const err = await onSubmit(body);
    setSending(false);
    if (err) {
      setError(err);
      return;
    }
    setBody("");
  }

  function onKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      void handleSubmit();
    }
  }

  return (
    <div className={styles.composerWrap}>
      <div className={styles.promptRow}>
        <span className={styles.prompt}>&gt;</span>
        <textarea
          className={styles.textarea}
          value={body}
          onChange={(e) => setBody(e.target.value)}
          onKeyDown={onKeyDown}
          placeholder="메시지 입력… (Enter 전송, Shift+Enter 줄바꿈)"
          disabled={disabled || sending}
          maxLength={280}
          aria-label="게시글 입력"
        />
      </div>
      <div className={styles.composerMeta}>
        <span className={styles.ttlNote}>만료 {POST_TTL_HOURS}시간 후</span>
        <span className={counterClass}>{len}/250</span>
        <button
          type="button"
          className={styles.inlineBtn}
          onClick={() => void handleSubmit()}
          disabled={disabled || sending}
        >
          [전송(Enter)]
        </button>
      </div>
      {error ? <p className={styles.error}>! {error}</p> : null}
    </div>
  );
}