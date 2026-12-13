import type MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import type { ComponentProps } from 'react';

import type { Category, ServiceItem } from './use-categories';

type IconName = ComponentProps<typeof MaterialCommunityIcons>['name'];

const ICON_BY_SLUG: Record<string, IconName> = {
  plumber: 'pipe-wrench',
  electrician: 'flash',
  carpenter: 'hammer-screwdriver',
};

/** The category's icon: the admin-set Material Community Icons name if valid, else one picked by slug. */
export function categoryIcon(category: Category, isValid: (name: string) => boolean): IconName {
  if (category.icon && isValid(category.icon)) return category.icon as IconName;
  return ICON_BY_SLUG[category.slug] ?? 'tools';
}

const inr = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 });

/** 199 → "₹199", 249.5 → "₹249.5" */
export function formatPrice(amount: number): string {
  return `₹${inr.format(amount)}`;
}

export function priceUnitLabel(unit: ServiceItem['priceUnit']): string {
  return unit === 'HOUR' ? 'per hour' : 'per visit';
}
