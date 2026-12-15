import { useT } from '@/lib/i18n';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Switch, TextInput, View } from 'react-native';

import { BookingRow } from '@/components/booking-parts';
import { CategoryIcon } from '@/components/category-icon';
import { OfferCard } from '@/components/offer-card';
import { ServiceRow } from '@/components/service-row';
import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Screen } from '@/components/ui/screen';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/state-views';
import { Radius, Spacing } from '@/constants/theme';
import { useAddresses } from '@/features/addresses/hooks';
import { labelName } from '@/features/addresses/labels';
import { jobStatusLabel } from '@/features/bookings/display';
import { useMyBookings, useMyJobs, useOffers } from '@/features/bookings/hooks';
import { useCategories, useServiceSearch } from '@/features/catalog/use-categories';
import { useMyWorkerProfile, useSetAvailability, type WorkerProfile } from '@/features/workers/hooks';
import { useTheme } from '@/hooks/use-theme';
import { toUserMessage } from '@/lib/api/errors';
import { useSession } from '@/lib/auth/use-session';

export default function HomeScreen() {
  const session = useSession();
  const t = useT();
  if (session.status !== 'signedIn') return null;
  const { user } = session;
  const isCustomer = user.roles.includes('CUSTOMER');
  const isWorker = user.roles.includes('WORKER');
  const firstName = user.fullName?.split(' ')[0];

  return (
    <Screen>
      <View style={styles.intro}>
        <ThemedText type="subtitle">{firstName ? `Hi, ${firstName}` : 'Welcome'}</ThemedText>
        <ThemedText themeColor="textSecondary">Home repairs, sorted.</ThemedText>
      </View>

      {!user.fullName ? (
        <Card onPress={() => router.push('/profile')} accessibilityLabel="Add your name">
          <ThemedText type="smallBold">Add your name</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            So workers know who they’re meeting.
          </ThemedText>
        </Card>
      ) : null}

      {isWorker ? <WorkerStatus /> : null}
      {isCustomer ? <CustomerHome /> : null}

      {!isCustomer && !isWorker ? (
        <Card>
          <ThemedText type="smallBold">Admin account</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            Worker approvals and bookings are managed in the HomeFixr admin panel.
          </ThemedText>
        </Card>
      ) : null}

      <View style={styles.links}>
        {isCustomer ? (
          <Button title={t('yourBookings')} variant="secondary" onPress={() => router.push('/bookings')} />
        ) : null}
        {isWorker ? <Button title={t('yourJobs')} variant="secondary" onPress={() => router.push('/jobs')} /> : null}
        {isWorker ? <Button title={t('yourEarnings')} variant="secondary" onPress={() => router.push('/earnings')} /> : null}
        <Button title={t('yourProfile')} variant="secondary" onPress={() => router.push('/profile')} />
        <Button title={t('helpAndSupport')} variant="secondary" onPress={() => router.push('/support')} />
        {isCustomer && !isWorker ? (
          <Button title="Do repairs? Register as a worker" variant="ghost" onPress={() => router.push('/worker/register')} />
        ) : null}
      </View>
    </Screen>
  );
}

function CustomerHome() {
  const [query, setQuery] = useState('');
  const searching = query.trim().length >= 2;
  return (
    <View style={styles.section}>
      {!searching ? <OpenBookings /> : null}
      <SearchField value={query} onChange={setQuery} />
      {searching ? <SearchResults query={query} /> : <CategoryGrid />}
      {!searching ? <AddressSummary /> : null}
    </View>
  );
}

/** The customer's open bookings, newest first; hidden when there are none. */
function OpenBookings() {
  const bookings = useMyBookings('active');
  if (!bookings.data || bookings.data.length === 0) return null;
  return (
    <View style={styles.section}>
      <ThemedText type="smallBold" style={styles.sectionTitle}>
        {bookings.data.length === 1 ? 'Your booking' : 'Your bookings'}
      </ThemedText>
      <View style={styles.list}>
        {bookings.data.slice(0, 3).map((b) => (
          <BookingRow key={b.id} item={b} href={`/bookings/${b.id}`} />
        ))}
      </View>
    </View>
  );
}

function SearchField({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const theme = useTheme();
  const [focused, setFocused] = useState(false);
  return (
    <View
      style={[
        styles.search,
        { borderColor: focused ? theme.primary : theme.border, backgroundColor: theme.backgroundElement },
      ]}>
      <MaterialCommunityIcons name="magnify" size={24} color={theme.textSecondary} />
      <TextInput
        value={value}
        onChangeText={onChange}
        placeholder="What needs fixing? Tap, fan, door…"
        placeholderTextColor={theme.placeholder}
        accessibilityLabel="Search services"
        returnKeyType="search"
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        autoCorrect={false}
        style={[styles.searchInput, { color: theme.text }]}
      />
      {value ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Clear search"
          onPress={() => onChange('')}
          hitSlop={8}
          style={styles.clear}>
          <MaterialCommunityIcons name="close-circle" size={20} color={theme.textSecondary} />
        </Pressable>
      ) : null}
    </View>
  );
}

function SearchResults({ query }: { query: string }) {
  const results = useServiceSearch(query);
  if (results.isPending) return <LoadingState label="Searching…" />;
  if (results.isError) return <ErrorState error={results.error} onRetry={() => results.refetch()} />;
  if (results.data.length === 0) {
    return (
      <EmptyState
        title={`Nothing found for “${query.trim()}”`}
        message="Try a simpler word like tap, fan or door, or pick a category."
      />
    );
  }
  return (
    <View style={styles.list}>
      {results.data.map((s) => (
        <ServiceRow key={s.id} service={s} showCategory onPress={() => router.push(`/service/${s.id}`)} />
      ))}
    </View>
  );
}

function CategoryGrid() {
  const theme = useTheme();
  const categories = useCategories();
  if (categories.isPending) return <LoadingState label="Loading services…" />;
  if (categories.isError) return <ErrorState error={categories.error} onRetry={() => categories.refetch()} />;
  return (
    <View style={styles.grid} accessibilityRole="list">
      {categories.data.map((c) => (
        <Pressable
          key={c.id}
          accessibilityRole="button"
          accessibilityLabel={c.name}
          onPress={() => router.push({ pathname: '/category/[id]', params: { id: String(c.id), name: c.name } })}
          style={({ pressed }) => [
            styles.tile,
            { backgroundColor: pressed ? theme.backgroundSelected : theme.backgroundElement },
          ]}>
          <CategoryIcon category={c} size={32} color={theme.primary} />
          <ThemedText type="smallBold" style={styles.tileText} numberOfLines={2}>
            {c.name}
          </ThemedText>
        </Pressable>
      ))}
    </View>
  );
}

function AddressSummary() {
  const addresses = useAddresses();
  const primary = addresses.data?.find((a) => a.isDefault) ?? addresses.data?.[0];

  if (addresses.isPending) return <LoadingState label="Loading your addresses…" />;
  if (addresses.isError) return <ErrorState error={addresses.error} onRetry={() => addresses.refetch()} />;
  if (!primary) {
    return (
      <Card onPress={() => router.push('/addresses/edit')} accessibilityLabel="Add your home address">
        <ThemedText type="smallBold">Add your home address</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          We use it to find workers near you.
        </ThemedText>
      </Card>
    );
  }
  return (
    <Card onPress={() => router.push('/addresses')} accessibilityLabel="Manage saved addresses">
      <ThemedText type="small" themeColor="textSecondary">
        Finding workers near
      </ThemedText>
      <ThemedText type="smallBold">
        {labelName(primary.label)} ·{' '}
        <ThemedText type="small">
          {[primary.line1, primary.line2, primary.city, primary.pincode].filter(Boolean).join(', ')}
        </ThemedText>
      </ThemedText>
      <ThemedText type="small" themeColor="primary">
        {addresses.data!.length > 1 ? `Manage ${addresses.data!.length} addresses` : 'Manage addresses'}
      </ThemedText>
    </Card>
  );
}

const STATUS_COPY: Record<WorkerProfile['verificationStatus'], { title: string; body: string }> = {
  PENDING: {
    title: "We're checking your details",
    body: 'Our team reviews your ID and skills, usually within a day. You can still edit your registration.',
  },
  APPROVED: {
    title: "You're verified",
    body: 'Go online when you can take jobs. Customers nearby see you only while you’re online.',
  },
  REJECTED: {
    title: 'Your registration needs changes',
    body: 'Fix the issue below and submit again.',
  },
};

function WorkerStatus() {
  const theme = useTheme();
  const profile = useMyWorkerProfile();

  if (profile.isPending) return <LoadingState label="Loading your worker profile…" />;
  if (profile.isError) return <ErrorState error={profile.error} onRetry={() => profile.refetch()} />;
  if (!profile.data) return null;

  const { verificationStatus: status, rejectionReason, skills } = profile.data;
  const copy = STATUS_COPY[status];
  const accent = status === 'APPROVED' ? theme.success : status === 'REJECTED' ? theme.danger : theme.primary;

  return (
    <View style={styles.section}>
      <ThemedText type="smallBold" themeColor="textSecondary">
        WORKER
      </ThemedText>
      {status === 'APPROVED' ? <AvailabilityToggle available={profile.data.available} /> : null}
      {status === 'APPROVED' ? <WorkerJobs online={profile.data.available} /> : null}
      <Card style={[styles.statusCard, { borderColor: accent }]}>
        <ThemedText type="smallBold" style={{ color: accent }}>
          {copy.title}
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {copy.body}
        </ThemedText>
        {status === 'REJECTED' && rejectionReason ? (
          <ThemedText type="small">Reason: {rejectionReason}</ThemedText>
        ) : null}
        <ThemedText type="small" themeColor="textSecondary">
          Skills: {skills.map((s) => s.name).join(', ')}
        </ThemedText>
        <Button
          title={status === 'REJECTED' ? 'Fix and resubmit' : 'Edit registration'}
          variant={status === 'REJECTED' ? 'primary' : 'ghost'}
          onPress={() => router.push('/worker/register')}
        />
      </Card>
    </View>
  );
}

/** Current jobs first (they need action), then open job requests with their countdowns. */
function WorkerJobs({ online }: { online: boolean }) {
  const jobs = useMyJobs('active');
  const offers = useOffers();
  const current = jobs.data ?? [];
  const open = offers.data ?? [];
  return (
    <>
      {current.length > 0 ? (
        <View style={styles.section}>
          <ThemedText type="smallBold" style={styles.sectionTitle}>
            {current.length === 1 ? 'Current job' : 'Current jobs'}
          </ThemedText>
          <View style={styles.list}>
            {current.map((j) => (
              <BookingRow key={j.id} item={j} href={`/jobs/${j.id}`} statusText={jobStatusLabel(j.status)} />
            ))}
          </View>
        </View>
      ) : null}
      {open.length > 0 ? (
        <View style={styles.section}>
          <ThemedText type="smallBold" style={styles.sectionTitle}>
            {open.length === 1 ? 'New job request' : `${open.length} new job requests`}
          </ThemedText>
          <View style={styles.list}>
            {open.map((o) => (
              <OfferCard key={o.bookingId} offer={o} />
            ))}
          </View>
        </View>
      ) : online && current.length === 0 && offers.isSuccess ? (
        <ThemedText type="small" themeColor="textSecondary">
          No job requests right now. New requests from customers near you show up here.
        </ThemedText>
      ) : null}
    </>
  );
}

function AvailabilityToggle({ available }: { available: boolean }) {
  const theme = useTheme();
  const setAvailability = useSetAvailability();
  const toggle = () => setAvailability.mutate(!available);
  return (
    <View style={styles.section}>
      <Pressable
        accessibilityRole="switch"
        accessibilityLabel="Available for jobs"
        accessibilityState={{ checked: available, busy: setAvailability.isPending }}
        onPress={toggle}
        style={({ pressed }) => [
          styles.availability,
          {
            borderColor: available ? theme.success : theme.border,
            backgroundColor: pressed ? theme.backgroundSelected : theme.backgroundElement,
          },
        ]}>
        <View style={[styles.dot, { backgroundColor: available ? theme.success : theme.placeholder }]} />
        <View style={styles.flex}>
          <ThemedText style={styles.availabilityTitle}>{available ? 'You’re online' : 'You’re offline'}</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            {available ? 'Customers nearby can see you.' : 'Customers can’t see you. Go online to get jobs.'}
          </ThemedText>
        </View>
        <Switch
          value={available}
          onValueChange={toggle}
          disabled={setAvailability.isPending}
          trackColor={{ true: theme.success, false: theme.backgroundSelected }}
          importantForAccessibility="no-hide-descendants"
          accessibilityElementsHidden
        />
      </Pressable>
      {setAvailability.isError ? (
        <ThemedText type="small" style={{ color: theme.danger }}>
          {toUserMessage(setAvailability.error)}
        </ThemedText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  intro: { gap: Spacing.one },
  section: { gap: Spacing.two },
  sectionTitle: { fontSize: 18, lineHeight: 24 },
  links: { gap: Spacing.two },
  statusCard: { borderWidth: 1 },
  flex: { flex: 1 },
  list: { gap: Spacing.two },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    minHeight: 56,
    paddingHorizontal: Spacing.three,
    borderWidth: 2,
    borderRadius: Radius.full,
  },
  // The pill's border shows focus, so drop the browser's own outline on web.
  searchInput: { flex: 1, fontSize: 16, minHeight: 56, outlineWidth: 0 },
  clear: { minWidth: 32, minHeight: 32, alignItems: 'center', justifyContent: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  tile: {
    flexGrow: 1,
    flexBasis: '30%',
    minHeight: 104,
    padding: Spacing.three,
    borderRadius: Radius.lg,
    borderCurve: 'continuous',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.two,
  },
  tileText: { textAlign: 'center' },
  availability: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    minHeight: 72,
    padding: Spacing.three,
    borderWidth: 2,
    borderRadius: Radius.lg,
    borderCurve: 'continuous',
  },
  availabilityTitle: { fontSize: 18, lineHeight: 24, fontWeight: 700 },
  dot: { width: 12, height: 12, borderRadius: 6 },
});
