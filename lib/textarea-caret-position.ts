/** textarea 삽입 위치의 픽셀 좌표 (textarea 로컬, scroll 반영) */

const MIRROR_PROPS = [
  "direction",
  "boxSizing",
  "width",
  "height",
  "overflowX",
  "overflowY",
  "borderTopWidth",
  "borderRightWidth",
  "borderBottomWidth",
  "borderLeftWidth",
  "borderStyle",
  "paddingTop",
  "paddingRight",
  "paddingBottom",
  "paddingLeft",
  "fontStyle",
  "fontVariant",
  "fontWeight",
  "fontStretch",
  "fontSize",
  "fontSizeAdjust",
  "lineHeight",
  "fontFamily",
  "textAlign",
  "textTransform",
  "textIndent",
  "textDecoration",
  "letterSpacing",
  "wordSpacing",
  "tabSize",
] as const;

let mirror: HTMLDivElement | null = null;

function getMirror(): HTMLDivElement {
  if (mirror?.isConnected) return mirror;
  mirror = document.createElement("div");
  mirror.setAttribute("aria-hidden", "true");
  mirror.id = "modem-tongsin-textarea-caret-mirror";
  document.body.appendChild(mirror);
  return mirror;
}

export type CaretCoordinates = {
  top: number;
  left: number;
  height: number;
};

export function measureTextareaCaret(
  element: HTMLTextAreaElement,
  position: number
): CaretCoordinates {
  const div = getMirror();
  const style = div.style;
  const computed = window.getComputedStyle(element);

  style.whiteSpace = "pre-wrap";
  style.wordWrap = "break-word";
  style.position = "absolute";
  style.top = "0";
  style.left = "-9999px";
  style.visibility = "hidden";

  const computedMap = computed as unknown as Record<string, string>;
  const styleMap = style as unknown as Record<string, string>;
  for (const prop of MIRROR_PROPS) {
    styleMap[prop] = computedMap[prop] ?? "";
  }

  style.overflow = "hidden";
  style.width = computed.width;
  style.height = "auto";

  const value = element.value;
  div.textContent = value.slice(0, position);
  const span = document.createElement("span");
  span.textContent = value.slice(position) || ".";
  div.appendChild(span);

  const borderTop = parseInt(computed.borderTopWidth, 10) || 0;
  const borderLeft = parseInt(computed.borderLeftWidth, 10) || 0;
  let height = parseFloat(computed.lineHeight);
  if (!Number.isFinite(height) || height <= 0) {
    height = span.offsetHeight;
  }

  return {
    top: span.offsetTop + borderTop - element.scrollTop,
    left: span.offsetLeft + borderLeft - element.scrollLeft,
    height,
  };
}