"use client";

import { formatRelativeTime, formatRemainingTime } from "@/lib/time";
import type { Post } from "@/lib/types";
import styles from "@/styles/retro.module.css";

interface PostRowProps {
  post: Post;
  reported: boolean;
  onReport: (id: string) => void;
  reporting: boolean;
}

export function PostRow({
  post,
  reported,
  onReport,
  reporting,
}: PostRowProps) {
  const now = Date.now();

  return (
    <li className={styles.postRow} data-dos-row>
      <span className={styles.postTime}>
        {formatRelativeTime(post.created_at, now)}
      </span>
      <span className={styles.nick}>{post.author_nickname}</span>
      <span className={styles.postSep}>{">"}</span>
      <span className={styles.postBody}>{post.body}</span>
      <span className={styles.postMetaExtra}>
        ({formatRemainingTime(post.expires_at, now)})
      </span>
      <button
        type="button"
        data-dos-nav-item
        className={`${styles.inlineBtn} ${styles.reportBtn}`}
        disabled={reported || reporting}
        onClick={() => onReport(post.id)}
      >
        {reported ? "[신고완료]" : "[신고]"}
      </button>
    </li>
  );
}