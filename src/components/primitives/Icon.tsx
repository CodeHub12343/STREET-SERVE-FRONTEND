/**
 * The one icon component for product UI.
 *
 * Emoji were standing in for icons on the landing page (🎉 📦 🔒 …). They render in each phone
 * maker's own style — on Samsung they look nothing like on an iPhone — and some fall back to
 * blank boxes on older Android builds. The client read that as "the icons don't show". These are
 * SVGs from `lucide-react` (already a dependency, tree-shaken per icon), so they look the same on
 * every device and inherit `currentColor`.
 *
 * Names are a closed union: content files refer to icons by name, and a typo is a compile error
 * instead of an empty square in production.
 *
 * Decorative by default (`aria-hidden`). Pass `label` when the icon carries meaning on its own.
 */
import {
  BadgeCheck,
  Bell,
  Briefcase,
  CalendarClock,
  Car,
  CarTaxiFront,
  Coffee,
  Compass,
  Gift,
  Hand,
  Heart,
  IceCreamCone,
  Mailbox,
  Menu,
  Megaphone,
  PackageOpen,
  PartyPopper,
  Popcorn,
  ReceiptText,
  Scale,
  Scissors,
  ShieldCheck,
  Sparkles,
  Sprout,
  Store,
  Tag,
  Truck,
  Warehouse,
  type LucideIcon,
} from 'lucide-react';

export const ICONS = {
  'badge-check': BadgeCheck,
  bell: Bell,
  briefcase: Briefcase,
  car: Car,
  coffee: Coffee,
  compass: Compass,
  'calendar-clock': CalendarClock,
  taxi: CarTaxiFront,
  gift: Gift,
  hand: Hand,
  heart: Heart,
  'ice-cream': IceCreamCone,
  mailbox: Mailbox,
  menu: Menu,
  megaphone: Megaphone,
  'package-open': PackageOpen,
  'party-popper': PartyPopper,
  popcorn: Popcorn,
  receipt: ReceiptText,
  scale: Scale,
  scissors: Scissors,
  'shield-check': ShieldCheck,
  sparkles: Sparkles,
  sprout: Sprout,
  store: Store,
  tag: Tag,
  truck: Truck,
  warehouse: Warehouse,
} as const satisfies Record<string, LucideIcon>;

export type IconName = keyof typeof ICONS;

export interface IconProps {
  name: IconName;
  size?: number;
  /** Accessible name. Omit for decorative icons next to visible text (the common case). */
  label?: string;
  strokeWidth?: number;
  className?: string;
}

export function Icon({ name, size = 20, label, strokeWidth = 1.75, className }: IconProps) {
  const Glyph = ICONS[name];
  return (
    <Glyph
      size={size}
      strokeWidth={strokeWidth}
      className={className}
      focusable={false}
      {...(label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true })}
    />
  );
}
