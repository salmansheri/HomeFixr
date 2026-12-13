import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Screen } from '@/components/ui/screen';
import { Spacing } from '@/constants/theme';
import { requestOtp } from '@/features/auth/api';
import { toUserMessage } from '@/lib/api/errors';

export default function SignInScreen() {
  const [digits, setDigits] = useState('');
  const [error, setError] = useState<string>();
  const [sending, setSending] = useState(false);
  const valid = /^[6-9]\d{9}$/.test(digits);

  async function send() {
    if (!valid) {
      setError('Enter your 10-digit mobile number.');
      return;
    }
    setError(undefined);
    setSending(true);
    try {
      const challenge = await requestOtp(digits);
      router.push({
        pathname: '/verify',
        params: { phone: challenge.phone, resendIn: String(challenge.resendInSeconds) },
      });
    } catch (e) {
      setError(toUserMessage(e));
    } finally {
      setSending(false);
    }
  }

  return (
    <Screen footer={<Button title="Send code" size="lg" loading={sending} onPress={send} />}>
      <View style={styles.intro}>
        <ThemedText type="subtitle">Your mobile number</ThemedText>
        <ThemedText themeColor="textSecondary">We’ll send a 6-digit code by SMS to sign you in.</ThemedText>
      </View>
      <Input
        label="Mobile number (+91)"
        value={digits}
        onChangeText={(t) => setDigits(t.replace(/\D/g, '').slice(-10))}
        keyboardType="phone-pad"
        autoComplete="tel"
        textContentType="telephoneNumber"
        placeholder="98765 43210"
        maxLength={10}
        autoFocus
        returnKeyType="send"
        onSubmitEditing={send}
        error={error}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  intro: { gap: Spacing.two },
});
