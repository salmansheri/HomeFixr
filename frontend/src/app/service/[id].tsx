import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { WorkerAvatar } from '@/components/worker-avatar';
import { Card } from '@/components/ui/card';
import { Screen } from '@/components/ui/screen';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/state-views';
import { MinTouchTarget, Radius, Spacing } from '@/constants/theme';
import { useAddresses, type Address } from '@/features/addresses/hooks';
import { labelName } from '@/features/addresses/labels';
import { formatPrice, priceUnitLabel } from '@/features/catalog/display';
import { useService, type ServiceItem } from '@/features/catalog/use-categories';
import { experienceLabel, ratingLabel, useNearbyWorkers, type NearbyWorker } from '@/features/workers/directory';
import { useTheme } from '@/hooks/use-theme';

export default function ServiceScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const service = useService(Number(id));

  if (service.isPending) return <Screen><LoadingState label="Loading service…" /></Screen>;
  if (service.isError) {
    return (
      <Screen>
        <ErrorState error={service.error} onRetry={() => service.refetch()} />
      </Screen>
    );
  }
  return (
    <Screen>
      <Stack.Screen options={{ title: service.data.category.name }} />
      <ServiceHeader service={service.data} />
      <NearbyWorkers service={service.data} />
    </Screen>
  );
}

function ServiceHeader({ service }: { service: ServiceItem }) {
  return (
    <View style={styles.header}>
      <ThemedText type="subtitle" style={styles.title}>
        {service.name}
      </ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        Base price
      </ThemedText>
      <ThemedText style={styles.priceLine}>
        <ThemedText style={styles.price}>{formatPrice(service.basePrice)}</ThemedText>{' '}
        <ThemedText themeColor="textSecondary">{priceUnitLabel(service.priceUnit)}</ThemedText>
      </ThemedText>
      {service.description ? <ThemedText themeColor="textSecondary">{service.description}</ThemedText> : null}
    </View>
  );
}

function NearbyWorkers({ service }: { service: ServiceItem }) {
  const addresses = useAddresses();
  const address = addresses.data?.find((a) => a.isDefault) ?? addresses.data?.[0] ?? null;
  const workers = useNearbyWorkers(service.id, address);

  return (
    <View style={styles.section}>
      <ThemedText type="smallBold" style={styles.sectionTitle}>
        Verified workers near you
      </ThemedText>

      {addresses.isPending ? (
        <LoadingState label="Loading your address…" />
      ) : addresses.isError ? (
        <ErrorState error={addresses.error} onRetry={() => addresses.refetch()} />
      ) : !address ? (
        <Card onPress={() => router.push('/addresses/edit')} accessibilityLabel="Add your address">
          <ThemedText type="smallBold">Add your address to see workers</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            We show workers whose service area covers your home.
          </ThemedText>
        </Card>
      ) : (
        <>
          <AddressLine address={address} />
          {workers.isPending ? (
            <LoadingState label="Finding workers near you…" />
          ) : workers.isError ? (
            <ErrorState error={workers.error} onRetry={() => workers.refetch()} />
          ) : workers.data.length === 0 ? (
            <EmptyState
              title="No one is available right now"
              message="No verified worker for this service is online near this address. Try again later, or check another address."
            />
          ) : (
            <View style={styles.list}>
              {workers.data.map((w) => (
                <WorkerRow key={w.workerId} worker={w} />
              ))}
            </View>
          )}
        </>
      )}

      <Card>
        <ThemedText type="smallBold">Booking opens soon</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          You’ll be able to book this service here. Your request will go to verified workers nearby.
        </ThemedText>
      </Card>
    </View>
  );
}

function AddressLine({ address }: { address: Address }) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Searching near ${labelName(address.label)}. Change address`}
      onPress={() => router.push('/addresses')}
      style={({ pressed }) => [styles.addressLine, pressed && { backgroundColor: theme.backgroundElement }]}>
      <MaterialCommunityIcons name="map-marker-outline" size={20} color={theme.textSecondary} />
      <ThemedText type="small" themeColor="textSecondary" numberOfLines={1} style={styles.flex}>
        Near <ThemedText type="smallBold">{labelName(address.label)}</ThemedText> · {address.line1}, {address.city}
      </ThemedText>
      <ThemedText type="smallBold" themeColor="primary">
        Change
      </ThemedText>
    </Pressable>
  );
}

function WorkerRow({ worker }: { worker: NearbyWorker }) {
  const theme = useTheme();
  const name = worker.fullName ?? 'HomeFixr worker';
  const rating = ratingLabel(worker.ratingAverage, worker.ratingCount);
  const rated = worker.ratingCount > 0;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${name}, ${worker.distanceKm} kilometres away, ${rated ? `rated ${rating}` : 'new on HomeFixr'}, ${experienceLabel(worker.experienceYears)} experience`}
      onPress={() => router.push(`/worker/${worker.workerId}`)}
      style={({ pressed }) => [
        styles.workerRow,
        { borderColor: theme.border, backgroundColor: pressed ? theme.backgroundElement : theme.background },
      ]}>
      <WorkerAvatar name={worker.fullName} photoId={worker.profilePhotoId} />
      <View style={styles.flex}>
        <ThemedText type="smallBold" style={styles.workerName} numberOfLines={1}>
          {name}
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {experienceLabel(worker.experienceYears)} experience
        </ThemedText>
        <View style={styles.meta}>
          <View style={styles.metaItem}>
            <MaterialCommunityIcons name={rated ? 'star' : 'star-outline'} size={16} color={theme.text} />
            <ThemedText type="small">{rating}</ThemedText>
          </View>
          <View style={styles.metaItem}>
            <MaterialCommunityIcons name="map-marker-distance" size={16} color={theme.text} />
            <ThemedText type="small">{worker.distanceKm.toFixed(1)} km</ThemedText>
          </View>
        </View>
      </View>
      <MaterialCommunityIcons name="chevron-right" size={24} color={theme.textSecondary} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  header: { gap: Spacing.one },
  priceLine: { marginTop: -Spacing.one, marginBottom: Spacing.two },
  title: { fontSize: 28, lineHeight: 34 },
  price: { fontSize: 22, lineHeight: 28, fontWeight: 700, fontVariant: ['tabular-nums'] },
  section: { gap: Spacing.three },
  sectionTitle: { fontSize: 18, lineHeight: 24 },
  list: { gap: Spacing.two },
  addressLine: {
    minHeight: MinTouchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingHorizontal: Spacing.two,
    marginHorizontal: -Spacing.two,
    borderRadius: Radius.md,
  },
  workerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    padding: Spacing.three,
    borderWidth: 1,
    borderRadius: Radius.lg,
    borderCurve: 'continuous',
  },
  workerName: { fontSize: 16, lineHeight: 22 },
  meta: { flexDirection: 'row', gap: Spacing.three, marginTop: Spacing.one },
  metaItem: { flexDirection: 'row', alignItems: 'center', gap: Spacing.one },
});
