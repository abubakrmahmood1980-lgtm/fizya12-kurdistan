import { playClick } from './soundEngine';

const TV_MODE_STORAGE_KEY = 'fizya12_tv_mode_v1';

export function detectSmartTvEnvironment(): boolean {
  if (typeof window === 'undefined') return false;

  // 1. Native Android TV APK container always forces TV Leanback mode
  try {
    if (window.fizyaTV?.isTV?.()) return true;
  } catch {
    // ignore
  }

  // 2. Explicit URL query (?tv=1 or ?tv=0)
  try {
    const params = new URLSearchParams(window.location.search);
    const q = params.get('tv');
    if (q === '1' || q === 'true') return true;
    if (q === '0' || q === 'false') return false;
  } catch {
    // ignore
  }

  // 3. User-saved preference
  try {
    const saved = window.localStorage.getItem(TV_MODE_STORAGE_KEY);
    if (saved === '1') return true;
    if (saved === '0') return false;
  } catch {
    // ignore
  }

  // 4. Smart TV User-Agent heuristics (Android TV, Google TV, Samsung Tizen, LG webOS, Fire TV, Apple TV, Bravia)
  const ua = typeof navigator !== 'undefined' ? navigator.userAgent || '' : '';
  return /SmartTV|Tizen|Web0S|webOS|BRAVIA|GoogleTV|Android TV|AFT[A-Z0-9]|MIBOX|SHIELD|HbbTV|Viera|NetCast|AppleTV|CrKey|TV Safari/i.test(
    ua
  );
}

export function saveTvModePreference(enabled: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(TV_MODE_STORAGE_KEY, enabled ? '1' : '0');
  } catch {
    // ignore
  }
}

export interface TvNavigationOptions {
  onBack: () => boolean;
  onCycleTheme: () => void;
  onToggleTools: () => void;
  getSoundEnabled: () => boolean;
}

const FOCUSABLE_SELECTOR = [
  'button:not([disabled])',
  'a[href]',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
  '[role="button"]:not([aria-disabled="true"])',
].join(',');

function isElementVisible(el: HTMLElement): boolean {
  if (!el.isConnected) return false;
  const style = window.getComputedStyle(el);
  if (style.display === 'none' || style.visibility === 'hidden' || style.opacity === '0') {
    return false;
  }
  const rect = el.getBoundingClientRect();
  return rect.width >= 6 && rect.height >= 6;
}

function getActiveScopeRoot(): ParentNode {
  const modalSelectors = [
    '.diagram-lightbox',
    '.lightbox-overlay',
    '.settings-popover',
    '.audio-popover',
    '.study-tools-drawer',
    '.tools-drawer',
  ];
  for (const sel of modalSelectors) {
    const found = document.querySelector<HTMLElement>(sel);
    if (found && isElementVisible(found)) {
      return found;
    }
  }
  return document;
}

function getVisibleFocusables(): HTMLElement[] {
  const root = getActiveScopeRoot();
  const list = Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR));
  return list.filter((el) => {
    if (el.closest('.no-tv-focus') || el.closest('.mobile-bottom-nav')) return false;
    return isElementVisible(el);
  });
}

function isEditableInput(el: Element | null): boolean {
  if (!el) return false;
  const tag = el.tagName.toLowerCase();
  if (tag === 'textarea') return true;
  if (tag === 'input') {
    const type = (el as HTMLInputElement).type?.toLowerCase() || 'text';
    return !['button', 'submit', 'checkbox', 'radio', 'range'].includes(type);
  }
  return (el as HTMLElement).isContentEditable;
}

type Direction = 'ArrowUp' | 'ArrowDown' | 'ArrowLeft' | 'ArrowRight';

function findSpatialNeighbor(
  current: HTMLElement,
  candidates: HTMLElement[],
  dir: Direction
): HTMLElement | null {
  const cur = current.getBoundingClientRect();
  const cx = cur.left + cur.width / 2;
  const cy = cur.top + cur.height / 2;

  let best: HTMLElement | null = null;
  let bestScore = Number.POSITIVE_INFINITY;

  for (const el of candidates) {
    if (el === current) continue;
    const r = el.getBoundingClientRect();
    const tx = r.left + r.width / 2;
    const ty = r.top + r.height / 2;

    const dx = tx - cx;
    const dy = ty - cy;

    let primary = 0;
    let ortho = 0;
    let inCone = false;

    if (dir === 'ArrowUp') {
      inCone = dy < -4 && r.bottom <= cur.bottom + 8;
      primary = -dy;
      ortho = Math.abs(dx);
    } else if (dir === 'ArrowDown') {
      inCone = dy > 4 && r.top >= cur.top - 8;
      primary = dy;
      ortho = Math.abs(dx);
    } else if (dir === 'ArrowLeft') {
      inCone = dx < -4 && r.right <= cur.right + 8;
      primary = -dx;
      ortho = Math.abs(dy);
    } else if (dir === 'ArrowRight') {
      inCone = dx > 4 && r.left >= cur.left - 8;
      primary = dx;
      ortho = Math.abs(dy);
    }

    if (!inCone) continue;

    // Slight bonus for overlapping along the orthogonal axis so vertical/horizontal lists feel natural
    const overlapBonus =
      dir === 'ArrowUp' || dir === 'ArrowDown'
        ? r.left < cur.right && r.right > cur.left
          ? 0.55
          : 1
        : r.top < cur.bottom && r.bottom > cur.top
          ? 0.55
          : 1;

    const score = (primary + ortho * 2.4) * overlapBonus;
    if (score < bestScore) {
      bestScore = score;
      best = el;
    }
  }

  return best;
}

function applyTvFocus(el: HTMLElement, playSound: boolean): void {
  document.querySelectorAll('.tv-focused').forEach((node) => node.classList.remove('tv-focused'));
  el.classList.add('tv-focused');
  el.focus({ preventScroll: true });
  try {
    el.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'nearest' });
  } catch {
    el.scrollIntoView();
  }
  if (playSound) {
    playClick(true);
  }
}

function tryClickNumberShortcut(digit: number): boolean {
  const idx = digit - 1;
  if (idx < 0 || idx > 3) return false;

  // Prefer active visible checkpoint / quiz / exam option buttons
  const optionGroups = [
    '.checkpoint-opt',
    '.blitz-opt-btn',
    '.exam-option-btn',
    '[data-tv-choice]',
  ];

  for (const sel of optionGroups) {
    const visible = Array.from(document.querySelectorAll<HTMLElement>(sel)).filter(isElementVisible);
    if (visible.length >= 2 && visible[idx]) {
      visible[idx].click();
      applyTvFocus(visible[idx], false);
      return true;
    }
  }
  return false;
}

/**
 * Mounts full 10-foot Smart TV D-Pad Spatial Navigation & Remote Control shortcuts.
 * Returns a cleanup teardown function.
 */
export function initTvSpatialNavigation(options: TvNavigationOptions): () => void {
  const scrollContainer = (): HTMLElement | null =>
    document.querySelector<HTMLElement>('.content-area, .content-scroll');

  const ensureFocus = (): HTMLElement | null => {
    const active = document.activeElement as HTMLElement | null;
    if (active && active !== document.body && isElementVisible(active)) {
      return active;
    }
    const preferred =
      document.querySelector<HTMLElement>('.hero-pro .btn-primary') ||
      document.querySelector<HTMLElement>('.content-area button:not([disabled])') ||
      document.querySelector<HTMLElement>('.sidebar .nav-item.active') ||
      getVisibleFocusables()[0] ||
      null;
    if (preferred) {
      applyTvFocus(preferred, false);
    }
    return preferred;
  };

  const handleKeyName = (key: string, fromNativeBridge = false): boolean => {
    const active = document.activeElement as HTMLElement | null;
    const editing = isEditableInput(active);

    // Back / Escape key
    if (
      key === 'Escape' ||
      key === 'Back' ||
      key === 'BrowserBack' ||
      key === 'GoBack' ||
      key === 'XF86Back' ||
      (key === 'Backspace' && !editing)
    ) {
      if (editing && active) {
        active.blur();
        return true;
      }
      return options.onBack();
    }

    // D-Pad directional movement
    if (key === 'ArrowUp' || key === 'ArrowDown' || key === 'ArrowLeft' || key === 'ArrowRight') {
      if (editing && (key === 'ArrowLeft' || key === 'ArrowRight')) {
        return false; // Let user move caret in search/notes inputs
      }
      if (active?.tagName.toLowerCase() === 'input' && (active as HTMLInputElement).type === 'range') {
        if (key === 'ArrowLeft' || key === 'ArrowRight') return false;
      }

      const candidates = getVisibleFocusables();
      if (candidates.length === 0) return false;

      const current = active && candidates.includes(active) ? active : ensureFocus();
      if (!current) return false;

      const next = findSpatialNeighbor(current, candidates, key);
      if (next) {
        applyTvFocus(next, options.getSoundEnabled());
        return true;
      }

      // Smooth page scroll when reaching top/bottom edge of content with Up/Down
      const scroller = scrollContainer();
      if (scroller && (key === 'ArrowDown' || key === 'ArrowUp')) {
        scroller.scrollBy({
          top: key === 'ArrowDown' ? 280 : -280,
          behavior: 'smooth',
        });
        return true;
      }
      return false;
    }

    // OK / Select / Enter
    if (key === 'Enter' || key === 'DPAD_CENTER' || (key === ' ' && !editing && fromNativeBridge)) {
      const target = active && active !== document.body ? active : ensureFocus();
      if (!target) return false;
      if (editing && key === 'Enter') {
        return false;
      }
      if (fromNativeBridge || target.tagName.toLowerCase() !== 'button') {
        target.click();
        return true;
      }
      return false;
    }

    // Remote Number Shortcuts (when not typing)
    if (!editing) {
      if (key === '0') {
        options.onCycleTheme();
        return true;
      }
      if (key === 'Menu' || key === 'ContextMenu') {
        options.onToggleTools();
        return true;
      }
      if (key === '1' || key === '2' || key === '3' || key === '4') {
        return tryClickNumberShortcut(Number(key));
      }
    }

    return false;
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const key = e.key;
    if (
      key === 'ArrowUp' ||
      key === 'ArrowDown' ||
      key === 'ArrowLeft' ||
      key === 'ArrowRight' ||
      key === 'Escape' ||
      key === 'BrowserBack' ||
      key === 'GoBack' ||
      key === '0' ||
      key === '1' ||
      key === '2' ||
      key === '3' ||
      key === '4' ||
      (key === 'Backspace' && !isEditableInput(document.activeElement))
    ) {
      const handled = handleKeyName(key, false);
      if (handled) {
        e.preventDefault();
      }
    }
  };

  const onFocusIn = (e: FocusEvent) => {
    const target = e.target as HTMLElement | null;
    if (!target || target === document.body) return;
    document.querySelectorAll('.tv-focused').forEach((node) => node.classList.remove('tv-focused'));
    target.classList.add('tv-focused');
  };

  window.__fizyaTvKey = (keyName: string): boolean => handleKeyName(keyName, true);

  window.addEventListener('keydown', onKeyDown);
  document.addEventListener('focusin', onFocusIn);

  // Initial focus for remote users
  const initTimer = window.setTimeout(() => {
    ensureFocus();
  }, 180);

  return () => {
    window.clearTimeout(initTimer);
    window.removeEventListener('keydown', onKeyDown);
    document.removeEventListener('focusin', onFocusIn);
    delete window.__fizyaTvKey;
    document.querySelectorAll('.tv-focused').forEach((node) => node.classList.remove('tv-focused'));
  };
}
