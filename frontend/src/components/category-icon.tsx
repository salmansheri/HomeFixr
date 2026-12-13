import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';

import { categoryIcon } from '@/features/catalog/display';
import type { Category } from '@/features/catalog/use-categories';

const isValid = (name: string) => Object.hasOwn(MaterialCommunityIcons.glyphMap, name);

export function CategoryIcon({ category, size = 28, color }: { category: Category; size?: number; color: string }) {
  return <MaterialCommunityIcons name={categoryIcon(category, isValid)} size={size} color={color} />;
}
