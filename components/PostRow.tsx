"use client";

import { formatRelativeTime, formatRemainingTime } from "@/lib/time";
import type { Post } from "@/lib/types";
import styles from "@/styles/retro.module.css";

interface PostRowProps {
  post: Post;
  index: number;
  reported: boolean;
  onReport: (id: string) => void;
  reporting: boolean;
}

export function PostRow({
  post,
  index,
  reported,
  onReport,
  reporting,
}: PostRowProps) {
  const now = Date.now();

  return (
    <li className={styles.postRow}>
      <div className={styles.postMeta}>
        <span className={styles.postNo}>{String(index).padStart(2, "0")}</span>
        <span className={styles.nick}>{post.author_nickname}</span>
        <span>{formatRelativeTime(post.created_at, now)}</span>
        <span>{formatRemainingTime(post.expires_at, now)}</span>
        <button
          type="button"
          className={`${styles.inlineBtn} ${styles.reportBtn}`}
          disabled={reported || reporting}
          onClick={() => onReport(post.id)}
        >
          {reported ? "[신고완료]" : "[신고]"}
        </button>
      </div>
      <div className={styles.postBody}>{post.body}</div>
    </li>
  );
}