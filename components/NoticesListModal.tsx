"use client";

import { useCallback, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { formatNoticeDateKst } from "@/lib/notice-format";
import type { Notice, NoticeListResponse } from "@/lib/types";
import styles from "@/styles/retro.module.css";

interface NoticesListModalProps {
  open: boolean;
  onClose: () => void;
}

export function NoticesListModal({ open, onClose }: NoticesListModalProps) {
  const [mounted, setMounted] = useState(false);
  const [page, setPage] = useState(1);
  const [data, setData] = useState<NoticeListResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => setMounted(true), []);

  const fetchPage = useCallback(async (targetPage: number) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/notices?page=${targetPage}`);
      const json = (await res.json()) as NoticeListResponse & { error?: string };
      if (!res.ok) throw new Error(json.error ?? "공지 조회 실패");
      setData(json);
      setPage(json.page);
    } catch (e) {
      setError(e instanceof Error ? e.message : "공지 조회 실패");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    void fetchPage(1);
  }, [open, fetchPage]);

  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open || !mounted) return null;

  const totalPages = data?.totalPages ?? 1;
  const notices = data?.notices ?? [];

  return createPortal(
    <div
      className={styles.modalOverlay}
      role="presentation"
      onClick={onClose}
    >
      <div
        className={`${styles.modalWindow} ${styles.modalWindowWide}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="notices-modal-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className={styles.titleBar}>
          <span id="notices-modal-title">◈ 공지사항 게시판 ◈</span>
        </div>
        <div className={styles.modalBody}>
          {error ? (
            <p className={styles.noticeModalError}>{error}</p>
          ) : loading && !data ? (
            <p className={styles.modalHint}>공지 목록 불러오는 중…</p>
          ) : notices.length === 0 ? (
            <p className={styles.modalHint}>등록된 공지가 없습니다.</p>
          ) : (
            <ul className={styles.noticeList}>
              {notices.map((n) => (
                <NoticeListItem key={n.id} notice={n} />
              ))}
            </ul>
          )}
        </div>
        <div className={styles.noticePager}>
          <button
            type="button"
            className={styles.modalBtn}
            disabled={loading || page <= 1}
            onClick={() => void fetchPage(page - 1)}
          >
            [◀ 이전]
          </button>
          <span className={styles.noticePagerMeta}>
            {data
              ? `${data.page} / ${data.totalPages} (총 ${data.totalCount}건)`
              : "—"}
          </span>
          <button
            type="button"
            className={styles.modalBtn}
            disabled={loading || page >= totalPages}
            onClick={() => void fetchPage(page + 1)}
          >
            [다음 ▶]
          </button>
        </div>
        <div className={styles.modalActions}>
          <button type="button" className={styles.modalBtnPrimary} onClick={onClose}>
            [닫기]
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}

function NoticeListItem({ notice }: { notice: Notice }) {
  return (
    <li className={styles.noticeListItem}>
      <div className={styles.noticeListHead}>
        {notice.pinned ? (
          <span className={styles.noticePin} aria-label="고정">
            ★
          </span>
        ) : null}
        <span className={styles.noticeListTitle}>{notice.title}</span>
        <time className={styles.noticeListDate} dateTime={notice.created_at}>
          {formatNoticeDateKst(notice.created_at)}
        </time>
      </div>
      <p className={styles.noticeListBody}>{notice.body}</p>
    </li>
  );
}