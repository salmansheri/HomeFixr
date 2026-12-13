import { router, Stack, useLocalSearchParams } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { ServiceRow } from '@/components/service-row';
import { Screen } from '@/components/ui/screen';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/state-views';
import { Spacing } from '@/constants/theme';
import { useCategoryServices } from '@/features/catalog/use-categories';

export default function CategoryScreen() {
  const { id, name } = useLocalSearchParams<{ id: string; name?: string }>();
  const services = useCategoryServices(Number(id));
  const title = name ?? services.data?.[0]?.category.name ?? 'Services';

  return (
    <Screen>
      <Stack.Screen options={{ title }} />
      {services.isPending ? (
        <LoadingState label="Loading services…" />
      ) : services.isError ? (
        <ErrorState error={services.error} onRetry={() => services.refetch()} />
      ) : services.data.length === 0 ? (
        <EmptyState
          title="No services listed yet"
          message="We’re still adding services and prices for this category. Check back soon."
        />
      ) : (
        <View style={styles.list}>
          {services.data.map((s) => (
            <ServiceRow key={s.id} service={s} onPress={() => router.push(`/service/${s.id}`)} />
          ))}
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: { gap: Spacing.two },
});
