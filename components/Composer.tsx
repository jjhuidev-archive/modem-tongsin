"use client";

import {
  useCallback,
  useRef,
  useState,
  type KeyboardEvent,
  type RefObject,
} from "react";
import { POST_TTL_HOURS } from "@/lib/post-ttl";
import { useDosBlockCaret } from "@/lib/use-dos-block-caret";
import { focusTextareaAtCaret } from "@/lib/dos-keyboard";
import { validatePostBody } from "@/lib/validation";
import styles from "@/styles/retro.module.css";

function keepComposerFocus(el: HTMLTextAreaElement | null) {
  if (!el) return;
  const focus = () => focusTextareaAtCaret(el);
  requestAnimationFrame(() => {
    focus();
    window.setTimeout(focus, 0);
  });
}

interface ComposerProps {
  onSubmit: (body: string) => Promise<string | null>;
  disabled?: boolean;
  textareaRef?: RefObject<HTMLTextAreaElement | null>;
}

export function Composer({ onSubmit, disabled, textareaRef }: ComposerProps) {
  const [body, setBody] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [focused, setFocused] = useState(false);
  const localTextareaRef = useRef<HTMLTextAreaElement | null>(null);
  const submitLock = useRef(false);

  const setTextareaRef = useCallback(
    (node: HTMLTextAreaElement | null) => {
      localTextareaRef.current = node;
      if (textareaRef) {
        textareaRef.current = node;
      }
    },
    [textareaRef]
  );

  const showDosCursor = !disabled && !sending && focused;
  const { caret, scheduleMeasure } = useDosBlockCaret(
    localTextareaRef,
    body,
    showDosCursor
  );

  const len = body.length;
  const counterClass =
    len > 250 ? `${styles.counter} ${styles.counterWarn}` : styles.counter;

  async function handleSubmit() {
    if (submitLock.current || sending || disabled) return;

    const validation = validatePostBody(body);
    if (!validation.ok) {
      setError(validation.message);
      return;
    }

    submitLock.current = true;
    setSending(true);
    setError(null);
    const payload = body;
    try {
      const err = await onSubmit(payload);
      keepComposerFocus(localTextareaRef.current);
      if (err) {
        setError(err);
        return;
      }
      setBody("");
      keepComposerFocus(localTextareaRef.current);
    } finally {
      submitLock.current = false;
      setSending(false);
    }
  }

  function onKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      if (e.nativeEvent.isComposing) return;
      e.preventDefault();
      void handleSubmit();
      return;
    }
    scheduleMeasure();
  }

  return (
    <div className={styles.composerWrap}>
      <div
        className={styles.commandLine}
        data-dos-row
        data-dos-cross="composer"
      >
        <span className={styles.commandPrefix}>메시지 &gt;</span>
        <span className={styles.commandEntry}>
          <span className={styles.commandInputShell}>
          <textarea
            ref={setTextareaRef}
            className={styles.commandInput}
            data-dos-nav-item
            value={body}
            onChange={(e) => {
              setBody(e.target.value);
              scheduleMeasure();
            }}
            onKeyDown={onKeyDown}
            onKeyUp={() => scheduleMeasure()}
            onClick={() => scheduleMeasure()}
            onSelect={() => scheduleMeasure()}
            onScroll={() => scheduleMeasure()}
            onFocus={() => {
              setFocused(true);
              scheduleMeasure();
            }}
            onBlur={() => {
              setFocused(false);
              scheduleMeasure();
            }}
            placeholder={
              showDosCursor
                ? undefined
                : "메시지 입력 (최대 250자)  F6"
            }
            disabled={disabled}
            readOnly={sending}
            maxLength={280}
            rows={1}
            aria-label="게시글 입력"
            aria-keyshortcuts="F6"
            spellCheck={false}
          />
          {showDosCursor ? (
            <span
              className={styles.dosCursorBlock}
              aria-hidden
              style={{
                top: caret.top,
                left: caret.left,
                height: caret.height,
              }}
            >
              █
            </span>
          ) : null}
          </span>
        </span>
      </div>
      <div className={styles.composerMeta} data-dos-row>
        <span className={styles.composerSafetyNote}>
          개인정보·상세주소·GPS 좌표 금지
        </span>
        <span className={styles.ttlNote}>만료 {POST_TTL_HOURS}시간 후</span>
        <span className={counterClass}>{len}/250</span>
        <button
          type="button"
          className={styles.inlineBtn}
          data-dos-nav-item
          onMouseDown={(e) => e.preventDefault()}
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