import { router } from 'expo-router';
import { Alert, Platform, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Screen } from '@/components/ui/screen';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/state-views';
import { Radius, Spacing } from '@/constants/theme';
import { type Address, useAddresses, useDeleteAddress, useMakeDefaultAddress } from '@/features/addresses/hooks';
import { labelName } from '@/features/addresses/labels';
import { useTheme } from '@/hooks/use-theme';
import { toUserMessage } from '@/lib/api/errors';

const MAX_ADDRESSES = 10;

export default function AddressesScreen() {
  const addresses = useAddresses();
  const atLimit = (addresses.data?.length ?? 0) >= MAX_ADDRESSES;

  return (
    <Screen
      footer={
        <>
          <Button title="Add address" size="lg" disabled={atLimit} onPress={() => router.push('/addresses/edit')} />
          {atLimit ? (
            <ThemedText type="small" themeColor="textSecondary">
              You can save up to {MAX_ADDRESSES} addresses. Delete one to add another.
            </ThemedText>
          ) : null}
        </>
      }>
      {addresses.isPending ? (
        <LoadingState label="Loading your addresses…" />
      ) : addresses.isError ? (
        <ErrorState error={addresses.error} onRetry={() => addresses.refetch()} />
      ) : addresses.data.length === 0 ? (
        <EmptyState title="No saved addresses" message="Add your home address so we can find workers near you." />
      ) : (
        addresses.data.map((a) => <AddressCard key={a.id} address={a} />)
      )}
    </Screen>
  );
}

function AddressCard({ address }: { address: Address }) {
  const theme = useTheme();
  const makeDefault = useMakeDefaultAddress();
  const remove = useDeleteAddress();

  function confirmDelete() {
    const doDelete = () =>
      remove.mutate(address.id, {
        onError: (e) => Alert.alert("Couldn't delete", toUserMessage(e)),
      });
    if (Platform.OS === 'web') {
      doDelete();
      return;
    }
    Alert.alert('Delete this address?', [address.line1, address.city].join(', '), [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: doDelete },
    ]);
  }

  return (
    <Card>
      <View style={styles.header}>
        <ThemedText type="smallBold">{labelName(address.label)}</ThemedText>
        {address.isDefault ? (
          <View style={[styles.badge, { backgroundColor: theme.backgroundSelected }]}>
            <ThemedText type="small">Default</ThemedText>
          </View>
        ) : null}
      </View>
      <ThemedText type="small" themeColor="textSecondary">
        {[address.line1, address.line2, address.landmark && `Near ${address.landmark}`, address.city, address.pincode]
          .filter(Boolean)
          .join(', ')}
      </ThemedText>
      <View style={styles.actions}>
        <Button
          title="Edit"
          variant="ghost"
          onPress={() => router.push({ pathname: '/addresses/edit', params: { id: address.id } })}
          style={styles.action}
        />
        {!address.isDefault ? (
          <Button
            title="Make default"
            variant="ghost"
            loading={makeDefault.isPending}
            onPress={() => makeDefault.mutate(address.id)}
            style={styles.action}
          />
        ) : null}
        <Button title="Delete" variant="ghost" loading={remove.isPending} onPress={confirmDelete} style={styles.action} />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  badge: { paddingHorizontal: Spacing.two, borderRadius: Radius.sm },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  action: { flexGrow: 1 },
});
