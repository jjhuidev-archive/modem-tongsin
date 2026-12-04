const PRIVACY_ACK_KEY = "modem_tongsin_privacy_ack_v1";

export function hasAcknowledgedPrivacyNotice(): boolean {
  if (typeof window === "undefined") return true;
  try {
    return localStorage.getItem(PRIVACY_ACK_KEY) === "1";
  } catch {
    return true;
  }
}

export function acknowledgePrivacyNotice(): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(PRIVACY_ACK_KEY, "1");
  } catch {
    /* private mode / quota */
  }
}