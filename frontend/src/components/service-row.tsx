import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { MinTouchTarget, Radius, Spacing } from '@/constants/theme';
import { formatPrice, priceUnitLabel } from '@/features/catalog/display';
import type { ServiceItem } from '@/features/catalog/use-categories';
import { useTheme } from '@/hooks/use-theme';

/** A tappable service with its base price. `showCategory` adds the category name (search results). */
export function ServiceRow({
  service,
  onPress,
  showCategory = false,
}: {
  service: ServiceItem;
  onPress: () => void;
  showCategory?: boolean;
}) {
  const theme = useTheme();
  const price = `${formatPrice(service.basePrice)} ${priceUnitLabel(service.priceUnit)}`;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${service.name}, from ${price}`}
      onPress={onPress}
      style={({ pressed }) => [
        styles.row,
        { borderColor: theme.border, backgroundColor: pressed ? theme.backgroundElement : theme.background },
      ]}>
      <View style={styles.text}>
        {showCategory ? (
          <ThemedText type="small" themeColor="textSecondary">
            {service.category.name}
          </ThemedText>
        ) : null}
        <ThemedText type="smallBold" style={styles.name}>
          {service.name}
        </ThemedText>
        {service.description ? (
          <ThemedText type="small" themeColor="textSecondary" numberOfLines={2}>
            {service.description}
          </ThemedText>
        ) : null}
        <ThemedText type="small">
          From <ThemedText type="smallBold">{formatPrice(service.basePrice)}</ThemedText>{' '}
          <ThemedText type="small" themeColor="textSecondary">
            {priceUnitLabel(service.priceUnit)}
          </ThemedText>
        </ThemedText>
      </View>
      <MaterialCommunityIcons name="chevron-right" size={24} color={theme.textSecondary} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: MinTouchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    padding: Spacing.three,
    borderWidth: 1,
    borderRadius: Radius.lg,
    borderCurve: 'continuous',
  },
  text: { flex: 1, gap: Spacing.half },
  name: { fontSize: 16, lineHeight: 22 },
});
