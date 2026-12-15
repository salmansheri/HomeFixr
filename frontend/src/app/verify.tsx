import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Screen } from '@/components/ui/screen';
import { Spacing } from '@/constants/theme';
import { requestOtp, verifyOtp } from '@/features/auth/api';
import { ApiError, toUserMessage } from '@/lib/api/errors';
import { formatPhone } from '@/lib/format';

export default function VerifyScreen() {
  const { phone = '', resendIn = '30' } = useLocalSearchParams<{ phone: string; resendIn?: string }>();
  const [code, setCode] = useState('');
  const [error, setError] = useState<string>();
  const [verifying, setVerifying] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(Number(resendIn) || 30);
  const [resending, setResending] = useState(false);

  useEffect(() => {
    if (secondsLeft <= 0) return;
    const t = setTimeout(() => setSecondsLeft((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [secondsLeft]);

  async function verify(value = code) {
    if (!/^\d{6}$/.test(value)) {
      setError('Enter the 6-digit code.');
      return;
    }
    setError(undefined);
    setVerifying(true);
    try {
      // On success the session changes and the navigator swaps this screen out.
      await verifyOtp(phone, value);
    } catch (e) {
      setError(toUserMessage(e));
      if (e instanceof ApiError && (e.code === 'OTP_EXPIRED' || e.code === 'OTP_TOO_MANY_ATTEMPTS')) setCode('');
      setVerifying(false);
    }
  }

  async function resend() {
    setResending(true);
    setError(undefined);
    try {
      const c = await requestOtp(phone);
      setSecondsLeft(c.resendInSeconds);
      setCode('');
    } catch (e) {
      setError(toUserMessage(e));
    } finally {
      setResending(false);
    }
  }

  return (
    <Screen footer={<Button title="Verify and continue" size="lg" loading={verifying} onPress={() => verify()} />}>
      <View style={styles.intro}>
        <ThemedText type="subtitle">Enter the code</ThemedText>
        <ThemedText themeColor="textSecondary">Sent by SMS to {formatPhone(phone)}.</ThemedText>
      </View>
      <Input
        label="6-digit code"
        value={code}
        onChangeText={(t) => {
          const next = t.replace(/\D/g, '').slice(0, 6);
          setCode(next);
          if (next.length === 6 && !verifying) verify(next);
        }}
        keyboardType="number-pad"
        textContentType="oneTimeCode"
        autoComplete="sms-otp"
        maxLength={6}
        autoFocus
        error={error}
        hint={__DEV__ ? 'Development: no SMS is sent. The code is in the backend log (default 123456).' : undefined}
      />
      <View style={styles.row}>
        {secondsLeft > 0 ? (
          <ThemedText type="small" themeColor="textSecondary">
            Didn’t get it? You can ask again in {secondsLeft}s.
          </ThemedText>
        ) : (
          <Button title="Send a new code" variant="ghost" loading={resending} onPress={resend} />
        )}
        <Button title="Change number" variant="ghost" onPress={() => router.back()} />
        <ThemedText type="small" themeColor="textSecondary">
          By continuing you agree to the HomeFixr terms and privacy notice: we keep your number, name and bookings to run
          the service, and you can delete your account any time from your profile.
        </ThemedText>
        <Button title="Read the terms and privacy notice" variant="ghost" onPress={() => router.push('/legal')} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  intro: { gap: Spacing.two },
  row: { gap: Spacing.two },
});
