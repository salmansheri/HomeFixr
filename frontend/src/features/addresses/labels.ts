import type { Address } from './hooks';

export const ADDRESS_LABELS: { value: Address['label']; label: string }[] = [
  { value: 'HOME', label: 'Home' },
  { value: 'WORK', label: 'Work' },
  { value: 'OTHER', label: 'Other' },
];

export function labelName(label: Address['label']): string {
  return ADDRESS_LABELS.find((l) => l.value === label)?.label ?? label;
}
