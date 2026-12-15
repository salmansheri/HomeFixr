import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Screen } from '@/components/ui/screen';
import { Spacing } from '@/constants/theme';
import { ChipGroup } from '@/components/ui/chip';
import { useDeleteAccount, useUpdateProfile } from '@/features/profile/hooks';
import { setLanguage, useLanguage, useT, type Language } from '@/lib/i18n';
import { useTheme } from '@/hooks/use-theme';
import { fieldError, toUserMessage } from '@/lib/api/errors';
import { signOut } from '@/lib/auth/session-store';
import { formatPhone } from '@/lib/format';
import { useSession } from '@/lib/auth/use-session';

export default function ProfileScreen() {
  const theme = useTheme();
  const session = useSession();
  const user = session.status === 'signedIn' ? session.user : null;
  const [fullName, setFullName] = useState(user?.fullName ?? '');
  const [email, setEmail] = useState(user?.email ?? '');
  const [saved, setSaved] = useState(false);
  const update = useUpdateProfile();
  if (!user) return null;

  const nameError = fullName.trim().length > 0 && fullName.trim().length < 2 ? 'Enter your full name.' : undefined;

  function save() {
    if (fullName.trim().length < 2) return;
    setSaved(false);
    update.mutate({ fullName: fullName.trim(), email: email.trim() }, { onSuccess: () => setSaved(true) });
  }

  return (
    <Screen
      footer={
        <Button title="Save" size="lg" loading={update.isPending} disabled={fullName.trim().length < 2} onPress={save} />
      }>
      <Input
        label="Full name"
        value={fullName}
        onChangeText={(t) => {
          setFullName(t);
          setSaved(false);
        }}
        autoComplete="name"
        textContentType="name"
        placeholder="As on your ID"
        error={nameError ?? fieldError(update.error, 'fullName')}
      />
      <Input
        label="Email (optional)"
        value={email}
        onChangeText={(t) => {
          setEmail(t);
          setSaved(false);
        }}
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
        hint="For receipts. We never share it."
        error={fieldError(update.error, 'email')}
      />
      <View style={styles.readonly}>
        <ThemedText type="smallBold">Mobile number</ThemedText>
        <ThemedText themeColor="textSecondary">{formatPhone(user.phone)}</ThemedText>
      </View>

      {saved ? (
        <ThemedText type="small" style={{ color: theme.success }}>
          Saved.
        </ThemedText>
      ) : update.isError && !fieldError(update.error, 'fullName') && !fieldError(update.error, 'email') ? (
        <ThemedText type="small" style={{ color: theme.danger }}>
          {toUserMessage(update.error)}
        </ThemedText>
      ) : null}

      <View style={styles.links}>
        {user.roles.includes('CUSTOMER') ? (
          <Button title="Saved addresses" variant="secondary" onPress={() => router.push('/addresses')} />
        ) : null}
        {user.roles.includes('WORKER') ? (
          <Button title="Worker registration" variant="secondary" onPress={() => router.push('/worker/register')} />
        ) : null}
        <Button title="Sign out" variant="ghost" onPress={() => signOut()} />
        <LanguagePicker />
        <DeleteAccount />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  readonly: { gap: Spacing.one },
  links: { gap: Spacing.two, marginTop: Spacing.three },
});

/** Two steps: the first tap explains what happens, the second deletes. */
function DeleteAccount() {
  const [confirming, setConfirming] = useState(false);
  const remove = useDeleteAccount();
  if (!confirming) {
    return <Button title="Delete my account" variant="ghost" onPress={() => setConfirming(true)} />;
  }
  return (
    <View style={{ gap: Spacing.two }} accessibilityLiveRegion="polite">
      <ThemedText type="smallBold">Delete your account?</ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        Your name, number, email and saved addresses are removed and you are signed out. Past bookings and payments are
        kept for our records without your details. This can’t be undone.
      </ThemedText>
      {remove.isError ? (
        <ThemedText type="small" themeColor="danger" accessibilityRole="alert">
          {toUserMessage(remove.error)}
        </ThemedText>
      ) : null}
      <Button title="Delete for good" variant="danger" loading={remove.isPending} onPress={() => remove.mutate()} />
      <Button title="Keep my account" variant="ghost" disabled={remove.isPending} onPress={() => setConfirming(false)} />
    </View>
  );
}

function LanguagePicker() {
  const t = useT();
  const lang = useLanguage();
  return (
    <ChipGroup<Language>
      label={t('language')}
      options={[
        { value: 'en', label: 'English' },
        { value: 'ta', label: 'தமிழ்' },
      ]}
      selected={[lang]}
      onToggle={(l) => setLanguage(l)}
    />
  );
}
