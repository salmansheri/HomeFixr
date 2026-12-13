import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { MinTouchTarget, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export type ChipOption<T extends string | number> = { value: T; label: string };

/** Single- or multi-select pill buttons, e.g. address label or worker skills. */
export function ChipGroup<T extends string | number>({
  options,
  selected,
  onToggle,
  multiple = false,
  label,
}: {
  options: ChipOption<T>[];
  selected: T[];
  onToggle: (value: T) => void;
  multiple?: boolean;
  label?: string;
}) {
  const theme = useTheme();
  return (
    <View style={styles.group}>
      {label ? <ThemedText type="smallBold">{label}</ThemedText> : null}
      <View style={styles.row} accessibilityRole={multiple ? undefined : 'radiogroup'}>
        {options.map((o) => {
          const on = selected.includes(o.value);
          return (
            <Pressable
              key={String(o.value)}
              accessibilityRole={multiple ? 'checkbox' : 'radio'}
              accessibilityState={multiple ? { checked: on } : { selected: on }}
              accessibilityLabel={o.label}
              onPress={() => onToggle(o.value)}
              style={({ pressed }) => [
                styles.chip,
                {
                  borderColor: on ? theme.primary : theme.border,
                  backgroundColor: on ? theme.primary : pressed ? theme.backgroundSelected : theme.background,
                },
              ]}>
              <ThemedText type="smallBold" style={{ color: on ? theme.onPrimary : theme.text }}>
                {o.label}
              </ThemedText>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  group: { gap: Spacing.one },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  chip: {
    minHeight: MinTouchTarget,
    paddingHorizontal: Spacing.three,
    borderWidth: 1,
    borderRadius: Radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
