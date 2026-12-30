import { getCustomerToken } from "../hooks/useCustomerSession";
import { createIdempotencyKey as createUuid } from "./inventoryHelpers";

const apiBase = (process.env.REACT_APP_API_URL || "").replace(/\/+$/, "");
const visitorKey = "kidoedu_vid";
const uuidPattern = /^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i;
let visitorId;
let activeUntil = 0;

function getVisitorId() {
  if (visitorId) return visitorId;
  try {
    const stored = localStorage.getItem(visitorKey);
    if (uuidPattern.test(stored)) {
      visitorId = stored;
      return visitorId;
    }
    visitorId = createUuid();
    localStorage.setItem(visitorKey, visitorId);
  } catch {
    visitorId ||= createUuid();
  }
  return visitorId;
}

async function send(endpoint, data) {
  const headers = { "Content-Type": "application/json" };
  try {
    const token = getCustomerToken();
    if (token) headers.Authorization = `Bearer ${token}`;
  } catch {
    // Vẫn ghi nhận khách vãng lai khi localStorage bị chặn.
  }

  try {
    await fetch(`${apiBase}/tracking/${endpoint}`, {
      method: "POST",
      keepalive: true,
      headers,
      body: JSON.stringify({ visitorId: getVisitorId(), ...data }),
    });
  } catch {
    // Lỗi tracking không được làm gián đoạn thao tác mua hàng.
  }
}

export function trackProductClick(product) {
  send("clicks", { product });
}

function handleClick(event) {
  if (event.button !== (event.type === "auxclick" ? 1 : 0)) return;
  const link = event.target.closest?.("a[href]");
  if (!link || link.origin !== window.location.origin) return;
  const match = link.pathname.match(/^\/productdetail\/([^/]+)\/?$/i);
  if (!match) return;
  try {
    trackProductClick(decodeURIComponent(match[1]));
  } catch {
    // Bỏ qua đường dẫn mã hóa sai.
  }
}

export function startTracking(pathname) {
  if (/^\/admin(?:\/|$)/i.test(pathname)) return;

  const visitId = createUuid();
  const path = pathname.slice(0, 300);
  const controller = new AbortController();
  const { signal } = controller;
  let visible = !document.hidden;
  let cursor = performance.now();
  let elapsed = 0;
  let lastSent = -1;

  function accumulate(now) {
    if (visible) elapsed += Math.max(0, Math.min(now, activeUntil) - cursor);
    cursor = now;
  }

  function onActivity() {
    if (!visible) return;
    const now = performance.now();
    accumulate(now);
    activeUntil = now + 60000;
  }

  function flush() {
    accumulate(performance.now());
    const activeSeconds = Math.min(14400, Math.floor(elapsed / 1000));
    if (activeSeconds === lastSent) return;
    send("visits", { visitId, path, activeSeconds });
    lastSent = activeSeconds;
  }

  function onVisibility(event) {
    flush();
    visible = event.type !== "pagehide" && !document.hidden;
  }

  const capture = { capture: true, passive: true, signal };
  document.addEventListener("click", handleClick, capture);
  document.addEventListener("auxclick", handleClick, capture);
  for (const type of ["scroll", "mousemove", "mousedown", "keydown", "touchstart", "touchmove"]) {
    document.addEventListener(type, onActivity, capture);
  }
  document.addEventListener("visibilitychange", onVisibility, { signal });
  window.addEventListener("pagehide", onVisibility, { signal });
  window.addEventListener("pageshow", onVisibility, { signal });

  // StrictMode dọn effect thử trước khi microtask đầu tiên chạy.
  queueMicrotask(() => {
    if (!signal.aborted) flush();
  });
  const timer = setInterval(flush, 15000);
  return () => {
    controller.abort();
    clearInterval(timer);
    if (lastSent >= 0) flush();
  };
}
