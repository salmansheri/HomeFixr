import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { Stack, useLocalSearchParams } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { AuthImage } from '@/components/auth-image';
import { ThemedText } from '@/components/themed-text';
import { WorkerAvatar } from '@/components/worker-avatar';
import { Screen } from '@/components/ui/screen';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/state-views';
import { Radius, Spacing } from '@/constants/theme';
import { experienceLabel, usePublicWorker, type PublicWorker } from '@/features/workers/directory';
import { useTheme } from '@/hooks/use-theme';

export default function WorkerProfileScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const worker = usePublicWorker(id);

  return (
    <Screen>
      <Stack.Screen options={{ title: worker.data?.fullName ?? 'Worker' }} />
      {worker.isPending ? (
        <LoadingState label="Loading profile…" />
      ) : worker.isError ? (
        <ErrorState error={worker.error} onRetry={() => worker.refetch()} />
      ) : (
        <Profile worker={worker.data} />
      )}
    </Screen>
  );
}

const verifiedDate = new Intl.DateTimeFormat('en-IN', { month: 'long', year: 'numeric' });

function Profile({ worker }: { worker: PublicWorker }) {
  const theme = useTheme();
  const rated = worker.ratingAverage != null && worker.ratingCount > 0;

  return (
    <>
      <View style={styles.identity}>
        <WorkerAvatar name={worker.fullName} photoId={worker.profilePhotoId} size={88} />
        <View style={styles.flex}>
          <ThemedText style={styles.name}>{worker.fullName ?? 'HomeFixr worker'}</ThemedText>
          <View style={styles.verified}>
            <MaterialCommunityIcons name="check-decagram" size={18} color={theme.success} />
            <ThemedText type="small" style={{ color: theme.success }}>
              ID verified by HomeFixr
              {worker.verifiedAt ? ` · ${verifiedDate.format(new Date(worker.verifiedAt))}` : ''}
            </ThemedText>
          </View>
          <ThemedText type="small" themeColor={worker.available ? 'text' : 'textSecondary'}>
            {worker.available ? 'Available now' : 'Not taking jobs right now'}
          </ThemedText>
        </View>
      </View>

      <View style={[styles.facts, { borderColor: theme.border }]}>
        <Fact label="Rating" value={rated ? worker.ratingAverage!.toFixed(1) : 'New'} icon={rated ? 'star' : 'star-outline'} />
        <View style={[styles.divider, { backgroundColor: theme.border }]} />
        <Fact label="Experience" value={experienceLabel(worker.experienceYears)} icon="briefcase-outline" />
      </View>

      <Section title="Skills">
        <View style={styles.skills}>
          {worker.skills.map((s) => (
            <View key={s.id} style={[styles.skill, { backgroundColor: theme.backgroundElement }]}>
              <ThemedText type="smallBold">{s.name}</ThemedText>
            </View>
          ))}
        </View>
      </Section>

      {worker.bio ? (
        <Section title="About">
          <ThemedText>{worker.bio}</ThemedText>
        </Section>
      ) : null}

      {worker.photoIds.length > 0 ? (
        <Section title="Work photos">
          <View style={styles.photos}>
            {worker.photoIds.map((photoId, i) => (
              <View key={photoId} style={[styles.photo, { backgroundColor: theme.backgroundElement }]}>
                <AuthImage
                  fileId={photoId}
                  style={StyleSheet.absoluteFill}
                  accessibilityLabel={`Work photo ${i + 1} of ${worker.photoIds.length}`}
                />
              </View>
            ))}
          </View>
        </Section>
      ) : null}

      <Section title={rated ? `Reviews (${worker.ratingCount})` : 'Reviews'}>
        <EmptyState
          title={rated ? 'Written reviews are coming soon' : 'No reviews yet'}
          message="Customers can review a worker after a completed job."
        />
      </Section>
    </>
  );
}

function Fact({
  label,
  value,
  icon,
}: {
  label: string;
  value: string;
  icon: 'star' | 'star-outline' | 'briefcase-outline';
}) {
  const theme = useTheme();
  return (
    <View style={styles.fact} accessible accessibilityLabel={`${label}: ${value}`}>
      <ThemedText type="small" themeColor="textSecondary">
        {label}
      </ThemedText>
      <View style={styles.factValue}>
        <MaterialCommunityIcons name={icon} size={20} color={theme.text} />
        <ThemedText style={styles.factText}>{value}</ThemedText>
      </View>
    </View>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={styles.section}>
      <ThemedText style={styles.sectionTitle} accessibilityRole="header">
        {title}
      </ThemedText>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, gap: Spacing.one },
  identity: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  name: { fontSize: 24, lineHeight: 30, fontWeight: 700 },
  verified: { flexDirection: 'row', alignItems: 'center', gap: Spacing.one },
  facts: {
    flexDirection: 'row',
    borderWidth: 1,
    borderRadius: Radius.lg,
    borderCurve: 'continuous',
    paddingVertical: Spacing.three,
  },
  fact: { flex: 1, alignItems: 'center', gap: Spacing.one },
  factValue: { flexDirection: 'row', alignItems: 'center', gap: Spacing.one },
  factText: { fontSize: 18, lineHeight: 24, fontWeight: 700 },
  divider: { width: StyleSheet.hairlineWidth },
  section: { gap: Spacing.two },
  sectionTitle: { fontSize: 18, lineHeight: 24, fontWeight: 700 },
  skills: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  skill: { paddingHorizontal: Spacing.three, paddingVertical: Spacing.two, borderRadius: Radius.full },
  photos: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  photo: { width: '31.5%', aspectRatio: 1, borderRadius: Radius.md, overflow: 'hidden' },
});
