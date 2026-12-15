/**
 * Lucide icons, bundled locally and tree-shaken: only the icons listed here are
 * shipped. Icons are decorative (aria-hidden); every control has a text label.
 */
import {
  Check,
  ChevronDown,
  Copy,
  Dices,
  Download,
  Eraser,
  Eye,
  EyeOff,
  Languages,
  Lock,
  Monitor,
  Moon,
  RefreshCw,
  RotateCcw,
  Share,
  ShieldCheck,
  SlidersHorizontal,
  SquarePlus,
  Sun,
  TriangleExclamationPoint,
  User,
  WholeWord,
  X,
  createElement,
  type IconNode,
} from 'lucide';

const ICONS = {
  check: Check,
  'chevron-down': ChevronDown,
  copy: Copy,
  dices: Dices,
  download: Download,
  eraser: Eraser,
  eye: Eye,
  'eye-off': EyeOff,
  languages: Languages,
  lock: Lock,
  monitor: Monitor,
  moon: Moon,
  'refresh-cw': RefreshCw,
  'rotate-ccw': RotateCcw,
  share: Share,
  'shield-check': ShieldCheck,
  'sliders-horizontal': SlidersHorizontal,
  'square-plus': SquarePlus,
  sun: Sun,
  'triangle-alert': TriangleExclamationPoint,
  user: User,
  'whole-word': WholeWord,
  x: X,
} satisfies Record<string, IconNode>;

export type IconName = keyof typeof ICONS;

/** Replaces the content of `host` with the requested icon. */
export function setIcon(host: Element, name: IconName): void {
  const node = ICONS[name];
  const svg = createElement(node, { 'aria-hidden': 'true', focusable: 'false' });
  host.replaceChildren(svg);
  host.setAttribute('data-icon', name);
}

/** Renders every `[data-icon]` placeholder found under `root`. */
export function hydrateIcons(root: ParentNode = document): void {
  for (const host of root.querySelectorAll('[data-icon]')) {
    const name = host.getAttribute('data-icon');
    if (name && Object.hasOwn(ICONS, name)) setIcon(host, name as IconName);
  }
}
