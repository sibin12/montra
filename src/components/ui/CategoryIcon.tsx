import {
  Baby,
  Banknote,
  Bike,
  BookOpen,
  Briefcase,
  Bus,
  Car,
  CircleDot,
  Clapperboard,
  Coffee,
  Dumbbell,
  Fuel,
  Gift,
  GraduationCap,
  HeartPulse,
  Home,
  Landmark,
  Laptop,
  PawPrint,
  PiggyBank,
  Plane,
  Repeat,
  Shirt,
  ShoppingBag,
  ShoppingBasket,
  Smartphone,
  Sparkles,
  Store,
  TrendingUp,
  Undo2,
  Utensils,
  Wifi,
  Wrench,
  Zap,
  type LucideIcon,
} from 'lucide-react';
import type { Category } from '@/types';
import { paletteFor } from '@/utils/palette';
import { cn } from './cn';

/** Icons offered for categories. Keys are stored in the database. */
export const CATEGORY_ICONS: Record<string, LucideIcon> = {
  utensils: Utensils,
  coffee: Coffee,
  'shopping-basket': ShoppingBasket,
  'shopping-bag': ShoppingBag,
  shirt: Shirt,
  bus: Bus,
  car: Car,
  bike: Bike,
  fuel: Fuel,
  plane: Plane,
  home: Home,
  zap: Zap,
  wifi: Wifi,
  smartphone: Smartphone,
  'heart-pulse': HeartPulse,
  dumbbell: Dumbbell,
  clapperboard: Clapperboard,
  'graduation-cap': GraduationCap,
  'book-open': BookOpen,
  gift: Gift,
  baby: Baby,
  'paw-print': PawPrint,
  repeat: Repeat,
  wrench: Wrench,
  laptop: Laptop,
  sparkles: Sparkles,
  briefcase: Briefcase,
  store: Store,
  'trending-up': TrendingUp,
  landmark: Landmark,
  'piggy-bank': PiggyBank,
  banknote: Banknote,
  undo: Undo2,
  'circle-dot': CircleDot,
};

export function CategoryIcon({
  category,
  size = 'md',
  className,
}: {
  category: Pick<Category, 'icon' | 'color'> | undefined;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}) {
  const Icon = (category && CATEGORY_ICONS[category.icon]) || CircleDot;
  const tile = paletteFor(category?.color ?? 'stone').tile;
  const box = size === 'sm' ? 'size-8 rounded-lg' : size === 'lg' ? 'size-11 rounded-2xl' : 'size-10 rounded-xl';
  const icon = size === 'sm' ? 'size-4' : 'size-[18px]';
  return (
    <span className={cn('inline-flex shrink-0 items-center justify-center ring-1 ring-inset ring-black/[0.03] dark:ring-white/[0.04]', box, tile, className)} aria-hidden>
      <Icon className={icon} strokeWidth={2} />
    </span>
  );
}
