import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { LocationPicker } from '@/components/location/location-picker';
import type { Coords } from '@/components/location/use-current-location';
import { PhotoField, type PhotoState, Thumb } from '@/components/photo-slot';
import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ChipGroup } from '@/components/ui/chip';
import { Input } from '@/components/ui/input';
import { Screen } from '@/components/ui/screen';
import { ErrorState, LoadingState } from '@/components/ui/state-views';
import { Spacing } from '@/constants/theme';
import { useCategories } from '@/features/catalog/use-categories';
import { pickImage } from '@/features/files/pick-image';
import { type FileKind, uploadImage } from '@/features/files/upload';
import { useMyWorkerProfile, useRegisterWorker, type WorkerProfile } from '@/features/workers/hooks';
import { useTheme } from '@/hooks/use-theme';
import { fieldError, toUserMessage } from '@/lib/api/errors';
import { useSession } from '@/lib/auth/use-session';

const RADIUS_OPTIONS = [3, 5, 8, 10, 15].map((km) => ({ value: km, label: `${km} km` }));
const MAX_WORK_PHOTOS = 6;

export default function WorkerRegisterScreen() {
  const profile = useMyWorkerProfile();
  const categories = useCategories();
  if (profile.isPending || categories.isPending) return <LoadingState label="Loading…" />;
  if (profile.isError) return <ErrorState error={profile.error} onRetry={() => profile.refetch()} />;
  if (categories.isError) return <ErrorState error={categories.error} onRetry={() => categories.refetch()} />;
  return (
    <RegistrationForm
      existing={profile.data}
      categories={categories.data.map((c) => ({ value: c.id, label: c.name }))}
    />
  );
}

function uploaded(id: string | null | undefined): PhotoState {
  return id ? { kind: 'uploaded', fileId: id } : { kind: 'empty' };
}

function RegistrationForm({
  existing,
  categories,
}: {
  existing: WorkerProfile | null;
  categories: { value: number; label: string }[];
}) {
  const theme = useTheme();
  const session = useSession();
  const register = useRegisterWorker();
  const user = session.status === 'signedIn' ? session.user : null;

  const [fullName, setFullName] = useState(existing?.fullName ?? user?.fullName ?? '');
  const [skills, setSkills] = useState<number[]>(existing?.skills.map((s) => s.id) ?? []);
  const [experience, setExperience] = useState(existing ? String(existing.experienceYears) : '');
  const [bio, setBio] = useState(existing?.bio ?? '');
  const [base, setBase] = useState<Coords | null>(
    existing ? { latitude: existing.baseLatitude, longitude: existing.baseLongitude } : null,
  );
  const [radius, setRadius] = useState(existing?.serviceRadiusKm ?? 8);
  const [idDoc, setIdDoc] = useState<PhotoState>(uploaded(existing?.idDocumentId));
  const [profilePhoto, setProfilePhoto] = useState<PhotoState>(uploaded(existing?.profilePhotoId));
  const [workPhotos, setWorkPhotos] = useState<PhotoState[]>(existing?.photoIds.map((id) => uploaded(id)) ?? []);
  const [triedSubmit, setTriedSubmit] = useState(false);

  async function pickAndUpload(kind: FileKind, source: 'camera' | 'library', set: (s: PhotoState) => void) {
    const asset = await pickImage(source);
    if (!asset) return;
    set({ kind: 'uploading', localUri: asset.uri });
    try {
      const file = await uploadImage(kind, asset);
      set({ kind: 'uploaded', fileId: file.id, localUri: asset.uri });
    } catch (e) {
      set({ kind: 'failed', localUri: asset.uri, message: toUserMessage(e) });
    }
  }

  function addWorkPhoto(source: 'camera' | 'library') {
    const index = workPhotos.length;
    pickAndUpload('WORK_PHOTO', source, (s) =>
      setWorkPhotos((list) => {
        const next = [...list];
        next[index] = s;
        return next;
      }),
    );
  }

  const years = Number(experience);
  const errors = {
    fullName: fullName.trim().length < 2 ? 'Enter your full name as on your ID.' : undefined,
    skills: skills.length === 0 ? 'Choose at least one skill.' : undefined,
    experience:
      experience === '' || !Number.isInteger(years) || years < 0 || years > 60
        ? 'Enter your years of experience (0 to 60).'
        : undefined,
    base: !base ? 'Set where you usually start work.' : undefined,
    idDoc: idDoc.kind !== 'uploaded' ? 'Upload a photo of your Aadhaar, voter ID or driving licence.' : undefined,
  };
  const busy = [idDoc, profilePhoto, ...workPhotos].some((p) => p.kind === 'uploading');
  const show = (key: keyof typeof errors) => (triedSubmit ? errors[key] : undefined);

  function submit() {
    setTriedSubmit(true);
    if (Object.values(errors).some(Boolean) || !base || idDoc.kind !== 'uploaded' || busy) return;
    register.mutate(
      {
        fullName: fullName.trim(),
        bio: bio.trim() || undefined,
        experienceYears: years,
        categoryIds: skills,
        baseLatitude: base.latitude,
        baseLongitude: base.longitude,
        serviceRadiusKm: radius,
        idDocumentId: idDoc.fileId,
        profilePhotoId: profilePhoto.kind === 'uploaded' ? profilePhoto.fileId : undefined,
        photoIds: workPhotos.flatMap((p) => (p.kind === 'uploaded' ? [p.fileId] : [])),
      },
      { onSuccess: () => router.replace('/') },
    );
  }

  return (
    <Screen
      footer={
        <>
          <Button
            title={existing ? 'Save changes' : 'Submit for verification'}
            size="lg"
            loading={register.isPending}
            disabled={busy}
            onPress={submit}
          />
          {register.isError ? (
            <ThemedText type="small" style={{ color: theme.danger }}>
              {toUserMessage(register.error)}
            </ThemedText>
          ) : triedSubmit && Object.values(errors).some(Boolean) ? (
            <ThemedText type="small" style={{ color: theme.danger }}>
              Some details are missing. Check the fields marked in red.
            </ThemedText>
          ) : null}
        </>
      }>
      {existing?.verificationStatus === 'REJECTED' && existing.rejectionReason ? (
        <Card style={{ backgroundColor: theme.dangerBackground }}>
          <ThemedText type="smallBold" style={{ color: theme.danger }}>
            Changes needed
          </ThemedText>
          <ThemedText type="small">{existing.rejectionReason}</ThemedText>
        </Card>
      ) : !existing ? (
        <ThemedText themeColor="textSecondary">
          Tell us about your work. Our team checks your ID before customers can see you, usually within a day.
        </ThemedText>
      ) : null}

      <Input
        label="Full name (as on your ID)"
        value={fullName}
        onChangeText={setFullName}
        autoComplete="name"
        error={show('fullName') ?? fieldError(register.error, 'fullName')}
      />

      <View style={styles.block}>
        <ChipGroup
          label="What work do you do?"
          multiple
          options={categories}
          selected={skills}
          onToggle={(id) => setSkills((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]))}
        />
        {show('skills') ? <ErrorText text={errors.skills!} /> : null}
      </View>

      <Input
        label="Years of experience"
        value={experience}
        onChangeText={(t) => setExperience(t.replace(/\D/g, '').slice(0, 2))}
        keyboardType="number-pad"
        maxLength={2}
        style={styles.short}
        error={show('experience')}
      />

      <Input
        label="About your work (optional)"
        value={bio}
        onChangeText={setBio}
        multiline
        maxLength={500}
        placeholder="e.g. Leak repair, tap and tank fitting, bathroom plumbing"
        style={styles.bio}
      />

      <View style={styles.block}>
        <ThemedText type="smallBold">Where do you start work?</ThemedText>
        <LocationPicker value={base} onChange={setBase} hint="Drag the map to your home or shop." />
        {show('base') ? <ErrorText text={errors.base!} /> : null}
      </View>

      <ChipGroup
        label="How far will you travel for a job?"
        options={RADIUS_OPTIONS}
        selected={[radius]}
        onToggle={setRadius}
      />

      <PhotoField
        label="ID document"
        hint="Aadhaar, voter ID or driving licence. Only HomeFixr staff can see it."
        state={idDoc}
        onPick={(src) => pickAndUpload('ID_DOCUMENT', src, setIdDoc)}
        error={show('idDoc')}
      />

      <PhotoField
        label="Your photo (optional)"
        hint="A clear photo of your face helps customers trust you."
        state={profilePhoto}
        onPick={(src) => pickAndUpload('PROFILE_PHOTO', src, setProfilePhoto)}
        onRemove={() => setProfilePhoto({ kind: 'empty' })}
      />

      <View style={styles.block}>
        <ThemedText type="smallBold">Photos of your work (optional)</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          Up to {MAX_WORK_PHOTOS} photos of jobs you’ve done.
        </ThemedText>
        {workPhotos.length > 0 ? (
          <View style={styles.grid}>
            {workPhotos.map((p, i) => (
              <Thumb key={i} state={p} onRemove={() => setWorkPhotos((list) => list.filter((_, j) => j !== i))} />
            ))}
          </View>
        ) : null}
        {workPhotos.length < MAX_WORK_PHOTOS ? (
          <Button title="Add a work photo" variant="ghost" onPress={() => addWorkPhoto('library')} />
        ) : null}
      </View>
    </Screen>
  );
}

function ErrorText({ text }: { text: string }) {
  const theme = useTheme();
  return (
    <ThemedText type="small" style={{ color: theme.danger }}>
      {text}
    </ThemedText>
  );
}

const styles = StyleSheet.create({
  block: { gap: Spacing.two },
  short: { maxWidth: 160 },
  bio: {},
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
});
