/** DOS/BBS 스타일 전역 단축키 — 입력 중인 문자 키는 막지 않음 */
export function isTextEntryTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  if (tag === "TEXTAREA") return true;
  if (tag === "SELECT") return true;
  if (tag === "INPUT") {
    const type = (target as HTMLInputElement).type;
    return type !== "button" && type !== "submit" && type !== "reset";
  }
  return target.isContentEditable;
}

export function focusAndSelect(el: HTMLElement | null | undefined) {
  if (!el) return;
  el.focus();
  if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) {
    el.select();
  }
}

/** 메시지 입력 — 포커스만, 선택·아웃라인 없이 커서를 끝에 둠 */
export function focusTextareaAtCaret(
  el: HTMLTextAreaElement | null | undefined
) {
  if (!el) return;
  el.focus({ preventScroll: true });
  const pos = el.value.length;
  el.setSelectionRange(pos, pos);
}

const ROW_ATTR = "data-dos-row";
const ITEM_ATTR = "data-dos-nav-item";
const COL_ATTR = "data-dos-col";
const CROSS_ATTR = "data-dos-cross";
const DEFAULT_CROSS = "toolbar";
const DOWN_ATTR = "data-dos-down";
const COMPOSER_ROOT_ATTR = "data-dos-composer";
const CHANNEL_SEARCH_ATTR = "data-channel-search";
const CHANNEL_HITS_ATTR = "data-channel-hits";

type DosColumn = "channel" | "main";

type ArrowKey = "ArrowLeft" | "ArrowRight" | "ArrowUp" | "ArrowDown";

function isNavItemDisabled(el: HTMLElement): boolean {
  if (
    el instanceof HTMLButtonElement ||
    el instanceof HTMLInputElement ||
    el instanceof HTMLTextAreaElement ||
    el instanceof HTMLSelectElement
  ) {
    return el.disabled;
  }
  return el.getAttribute("aria-disabled") === "true";
}

function rowFocusables(row: Element): HTMLElement[] {
  return [...row.querySelectorAll<HTMLElement>(`[${ITEM_ATTR}]`)].filter(
    (el) => !isNavItemDisabled(el)
  );
}

function allDosRows(): HTMLElement[] {
  return [...document.querySelectorAll<HTMLElement>(`[${ROW_ATTR}]`)];
}

function getDosColumn(el: HTMLElement): DosColumn | null {
  const col = el.closest(`[${COL_ATTR}]`)?.getAttribute(COL_ATTR);
  if (col === "channel" || col === "main") return col;
  return null;
}

function findPairedRow(paneCol: DosColumn, cross: string): HTMLElement | null {
  const pane = document.querySelector(`[${COL_ATTR}="${paneCol}"]`);
  if (!pane) return null;
  const matched = pane.querySelector<HTMLElement>(
    `[${ROW_ATTR}][${CROSS_ATTR}="${cross}"]`
  );
  if (matched) return matched;
  if (paneCol === "main") {
    return pane.querySelector<HTMLElement>(`[${ROW_ATTR}]`);
  }
  return pane.querySelector<HTMLElement>(
    `[${ROW_ATTR}][${CROSS_ATTR}="${DEFAULT_CROSS}"]`
  );
}

/** 채널 패널 ↔ 메인 툴바(→ / ←) */
function crossColumnMove(
  current: HTMLElement,
  toRight: boolean
): HTMLElement | null {
  const col = getDosColumn(current);
  if (!col) return null;
  if (toRight && col !== "channel") return null;
  if (!toRight && col !== "main") return null;

  const row = current.closest<HTMLElement>(`[${ROW_ATTR}]`);
  if (!row) return null;

  const cross = row.getAttribute(CROSS_ATTR) ?? DEFAULT_CROSS;
  const targetCol: DosColumn = toRight ? "main" : "channel";
  const targetRow = findPairedRow(targetCol, cross);
  if (!targetRow) return null;

  const fromItems = rowFocusables(row);
  const toItems = rowFocusables(targetRow);
  if (toItems.length === 0) return null;

  const idx = fromItems.indexOf(current);
  const targetIdx = Math.min(Math.max(idx, 0), toItems.length - 1);
  return toItems[targetIdx] ?? null;
}

function findComposerNavItem(): HTMLElement | null {
  const root = document.querySelector(`[${COMPOSER_ROOT_ATTR}]`);
  if (!root) return null;
  for (const row of root.querySelectorAll<HTMLElement>(`[${ROW_ATTR}]`)) {
    const items = rowFocusables(row);
    if (items[0]) return items[0];
  }
  return null;
}

function resolveDownShortcut(row: HTMLElement): HTMLElement | null {
  const target = row.getAttribute(DOWN_ATTR);
  if (target === "composer") return findComposerNavItem();
  return null;
}

/** 같은 줄(←→) · 줄 간(↑↓) 포커스 이동 */
export function moveDosFocus(
  current: HTMLElement,
  key: ArrowKey
): HTMLElement | null {
  const row = current.closest<HTMLElement>(`[${ROW_ATTR}]`);
  if (!row) return null;

  const items = rowFocusables(row);
  const idx = items.indexOf(current);
  if (idx < 0) return null;

  const horizontal = key === "ArrowLeft" || key === "ArrowRight";
  const delta = key === "ArrowLeft" || key === "ArrowUp" ? -1 : 1;

  if (horizontal) {
    const next = items[idx + delta];
    if (next) return next;
    const crossed = crossColumnMove(current, delta > 0);
    if (crossed) return crossed;
    if (delta < 0) return items[items.length - 1] ?? null;
    return items[0] ?? null;
  }

  if (delta > 0) {
    const shortcut = resolveDownShortcut(row);
    if (shortcut) return shortcut;
  }

  const rows = allDosRows();
  const rowIdx = rows.indexOf(row);
  if (rowIdx < 0) return null;

  const targetRowIdx = rowIdx + delta;
  if (targetRowIdx < 0 || targetRowIdx >= rows.length) return null;

  const targetItems = rowFocusables(rows[targetRowIdx]!);
  if (targetItems.length === 0) return null;

  const col = Math.min(idx, targetItems.length - 1);
  return targetItems[col] ?? null;
}

export function firstDosNavItem(): HTMLElement | null {
  const composer = findComposerNavItem();
  if (composer) return composer;
  for (const row of allDosRows()) {
    const items = rowFocusables(row);
    if (items[0]) return items[0];
  }
  return null;
}

function channelSearchHasHits(el: HTMLElement): boolean {
  const root = el.closest(`[${CHANNEL_SEARCH_ATTR}]`);
  if (!root) return false;
  return root.querySelector(`[${CHANNEL_HITS_ATTR}] li`) !== null;
}

function isInertFocusContainer(el: Element): boolean {
  if (el === document.body || el === document.documentElement) return true;
  return !el.matches(
    "button, a[href], input, select, textarea, [tabindex]:not([tabindex='-1'])"
  );
}

/** 현재 포커스된 DOS 메뉴 항목 (없으면 null) */
export function getCurrentDosNavItem(): HTMLElement | null {
  const active = document.activeElement;
  if (!(active instanceof HTMLElement)) return null;
  if (active.hasAttribute(ITEM_ATTR) && !isNavItemDisabled(active)) {
    return active;
  }
  const wrapped = active.closest<HTMLElement>(`[${ITEM_ATTR}]`);
  if (wrapped && !isNavItemDisabled(wrapped)) return wrapped;
  return null;
}

/** 방향키로 DOS 포커스 링을 돌릴지 (e.target 말고 activeElement 기준) */
export function shouldHandleDosArrows(key: ArrowKey): boolean {
  const active = document.activeElement;

  if (!(active instanceof HTMLElement) || isInertFocusContainer(active)) {
    return true;
  }

  if (active instanceof HTMLTextAreaElement) {
    return key === "ArrowUp" || key === "ArrowDown";
  }

  if (active instanceof HTMLSelectElement) {
    return key === "ArrowLeft" || key === "ArrowRight";
  }

  if (active instanceof HTMLInputElement) {
    if (active.type === "search") {
      if (
        channelSearchHasHits(active) &&
        (key === "ArrowUp" || key === "ArrowDown")
      ) {
        return false;
      }
      return true;
    }
    if (active.classList.contains("idInput")) return false;
    if (isTextEntryTarget(active)) return false;
  }

  if (isTextEntryTarget(active) && !active.hasAttribute(ITEM_ATTR)) {
    return false;
  }

  if (active.hasAttribute(ITEM_ATTR) || active.closest(`[${ROW_ATTR}]`)) {
    return true;
  }

  return true;
}

export function handleDosArrowKey(
  e: KeyboardEvent,
  onMoved?: (el: HTMLElement) => void
): boolean {
  const key = e.key;
  if (
    key !== "ArrowLeft" &&
    key !== "ArrowRight" &&
    key !== "ArrowUp" &&
    key !== "ArrowDown"
  ) {
    return false;
  }

  const arrow = key as ArrowKey;

  if (!shouldHandleDosArrows(arrow)) return false;

  let current = getCurrentDosNavItem();

  if (!current) {
    const first = firstDosNavItem();
    if (!first) return false;
    e.preventDefault();
    const next = moveDosFocus(first, arrow);
    const landed = next && next !== first ? next : first;
    landed.focus();
    onMoved?.(landed);
    return true;
  }

  const next = moveDosFocus(current, arrow);
  if (!next || next === current) return false;

  e.preventDefault();
  next.focus();
  onMoved?.(next);
  return true;
}