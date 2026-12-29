import {
  BookOpen,
  Bot,
  Briefcase,
  Building2,
  CalendarCheck,
  CalendarDays,
  Code,
  Database,
  Gauge,
  Globe,
  Handshake,
  HeartPulse,
  House,
  Layers,
  LayoutTemplate,
  LifeBuoy,
  Mail,
  RefreshCw,
  Shield,
  ShieldCheck,
  ShoppingCart,
  SlidersHorizontal,
  Smartphone,
  Users,
  Workflow,
  Wrench,
  type LucideIcon,
} from 'lucide-react';
import type { NavIconName } from '../../data/homepageData';

/**
 * Single-source Lucide icon registry for primary navigation, category tiles,
 * mega-menu service links, mobile drawer accordions, and the consultation CTA.
 * All icon keys are verified against the installed lucide-react package.
 */
export const NAV_ICON_COMPONENTS: Record<NavIconName, LucideIcon> = {
  house: House,
  layers: Layers,
  users: Users,
  'book-open': BookOpen,
  mail: Mail,
  'calendar-check': CalendarCheck,
  globe: Globe,
  briefcase: Briefcase,
  shield: Shield,
  'building-2': Building2,
  'layout-template': LayoutTemplate,
  'refresh-cw': RefreshCw,
  'shopping-cart': ShoppingCart,
  'sliders-horizontal': SlidersHorizontal,
  bot: Bot,
  workflow: Workflow,
  code: Code,
  'calendar-days': CalendarDays,
  database: Database,
  'shield-check': ShieldCheck,
  wrench: Wrench,
  gauge: Gauge,
  'life-buoy': LifeBuoy,
  'heart-pulse': HeartPulse,
  smartphone: Smartphone,
  handshake: Handshake,
};

export function getNavIcon(name?: NavIconName): LucideIcon {
  if (!name) return Layers;
  return NAV_ICON_COMPONENTS[name] ?? Layers;
}
