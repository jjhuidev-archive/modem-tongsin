import {
  getModerationViolation,
  moderationMessage,
} from "./content-moderation";
import { getPiiViolation, piiMessage } from "./pii-guard";

const URL_PATTERN = /(?:https?:\/\/|www\.)\S+/i;
const PHONE_PATTERN =
  /(?:0\d{1,2}[-\s.]?\d{3,4}[-\s.]?\d{4}|01[016789][-\s.]?\d{3,4}[-\s.]?\d{4})/;

export type ValidationResult =
  | { ok: true }
  | { ok: false; message: string };

const NICKNAME_PATTERN = /^[\p{L}\p{N}_]{2,24}$/u;

function checkModeration(text: string, forNickname: boolean): ValidationResult {
  const hit = getModerationViolation(text);
  if (!hit) return { ok: true };
  return { ok: false, message: moderationMessage(hit, forNickname) };
}

export function validateNickname(nickname: string): ValidationResult {
  const trimmed = nickname.trim();
  if (trimmed.length < 2) {
    return { ok: false, message: "닉네임은 최소 2자 이상입니다." };
  }
  if (trimmed.length > 24) {
    return { ok: false, message: "닉네임은 최대 24자입니다." };
  }
  if (!NICKNAME_PATTERN.test(trimmed)) {
    return {
      ok: false,
      message: "닉네임은 한글·영문·숫자·_(밑줄)만 사용할 수 있습니다.",
    };
  }
  if (URL_PATTERN.test(trimmed) || PHONE_PATTERN.test(trimmed)) {
    return { ok: false, message: "닉네임에 허용되지 않는 형식이 포함되어 있습니다." };
  }
  const pii = getPiiViolation(trimmed);
  if (pii) {
    return { ok: false, message: piiMessage(pii) };
  }
  return checkModeration(trimmed, true);
}

export function validatePostBody(body: string): ValidationResult {
  const trimmed = body.trim();

  if (trimmed.length < 2) {
    return { ok: false, message: "본문은 최소 2자 이상 입력해 주세요." };
  }
  if (trimmed.length > 250) {
    return { ok: false, message: "본문은 최대 250자까지 가능합니다." };
  }
  if (URL_PATTERN.test(trimmed)) {
    return {
      ok: false,
      message: "외부 URL은 보안상 등록할 수 없습니다.",
    };
  }
  if (PHONE_PATTERN.test(trimmed)) {
    return {
      ok: false,
      message: "전화번호 형식의 내용은 등록할 수 없습니다.",
    };
  }

  const pii = getPiiViolation(trimmed);
  if (pii) {
    return { ok: false, message: piiMessage(pii) };
  }

  return checkModeration(trimmed, false);
}