import { useState } from 'react';

import {
  ActivityIndicator,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { supabase } from '../../utils/supabase';

export default function VerifyEmailScreen() {
  const router = useRouter();
  const { email: emailParam } = useLocalSearchParams<{
    email?: string | string[];
  }>();

  const email = typeof emailParam === 'string' ? emailParam.trim().toLowerCase() : '';
  const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleVerify = async () => {
    if (loading || !validEmail) return;

    setError('');

    if (!/^\d{6}$/.test(otp)) {
      setError('Enter a valid 6-digit verification code.');
      return;
    }

    const client = supabase;

    if (!client) {
      setError('Supabase is not configured. Check your .env file.');
      return;
    }

    Keyboard.dismiss();
    setLoading(true);

    try {
      // Verification only. Email delivery and resend are not implemented here.
      const { data, error: authError } = await client.auth.verifyOtp({
        email,
        token: otp,
        type: 'email',
      });

      if (authError) {
        const message = authError.message;
        setError(
          /<[^>]+>/.test(message) || message.length > 250
            ? 'Authentication service is temporarily unavailable. Please try again.'
            : message
        );
        return;
      }

      if (!data.session) {
        setError('Verification did not create a session. Please try again.');
        return;
      }

      setOtp('');
      router.replace('/(tabs)');
    } catch {
      setError('Unable to reach the authentication service. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const canVerify = validEmail && otp.length === 6 && !loading;

  return (
    <SafeAreaView style={styles.container}>
      <Stack.Screen options={{ title: 'Verify email' }} />
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.banner}>
            <Text style={styles.brand}>QUICKKART</Text>
            <Text style={styles.tagline}>Delivery in 10 minutes</Text>
          </View>

          <Text style={styles.title}>Verify your email</Text>

          {validEmail ? (
            <>
              <Text style={styles.subtitle}>
                Enter the 6-digit verification code for
              </Text>
              <Text style={styles.email}>{email}</Text>

              <Text style={styles.label}>Verification code</Text>
              <TextInput
                style={styles.otpInput}
                accessibilityLabel="6-digit verification code"
                placeholder="000000"
                placeholderTextColor="#A1A1AA"
                keyboardType="number-pad"
                autoComplete="one-time-code"
                autoCorrect={false}
                maxLength={6}
                value={otp}
                onChangeText={(value) => {
                  setOtp(value.replace(/\D/g, ''));
                  setError('');
                }}
                editable={!loading}
              />

              {!!error && (
                <Text accessibilityRole="alert" style={styles.error}>
                  {error}
                </Text>
              )}

              <Pressable
                accessibilityRole="button"
                accessibilityState={{ disabled: !canVerify, busy: loading }}
                style={[styles.button, !canVerify && styles.disabled]}
                onPress={handleVerify}
                disabled={!canVerify}
              >
                {loading ? (
                  <ActivityIndicator color="#18181B" />
                ) : (
                  <Text style={styles.buttonText}>Verify email</Text>
                )}
              </Pressable>

              <Text style={styles.note}>
                Email delivery and resend are not configured as part of this screen.
              </Text>
            </>
          ) : (
            <Text accessibilityRole="alert" style={styles.error}>
              No valid email address was provided. Return to signup to continue.
            </Text>
          )}

          <Pressable
            accessibilityRole="button"
            disabled={loading}
            onPress={() => router.replace('/signup')}
            style={styles.backButton}
          >
            <Text style={styles.backText}>Back to signup</Text>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFFFFF' },
  flex: { flex: 1 },
  content: { flexGrow: 1, padding: 24, paddingBottom: 40 },
  banner: { backgroundColor: '#FACC15', borderRadius: 16, padding: 20, marginVertical: 16 },
  brand: { color: '#18181B', fontSize: 24, fontWeight: '800' },
  tagline: { color: '#18181B', fontSize: 14, marginTop: 4 },
  title: { color: '#18181B', fontSize: 28, fontWeight: '700' },
  subtitle: { color: '#52525B', fontSize: 15, marginTop: 6, lineHeight: 22 },
  email: { color: '#18181B', fontSize: 16, fontWeight: '600', marginTop: 4, marginBottom: 20 },
  label: { color: '#18181B', fontSize: 14, fontWeight: '600', marginBottom: 8 },
  otpInput: {
    color: '#18181B',
    backgroundColor: '#F9FAFB',
    borderColor: '#D4D4D8',
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 16,
    fontSize: 26,
    fontWeight: '600',
    letterSpacing: 10,
    textAlign: 'center',
  },
  error: { color: '#B91C1C', marginTop: 16, lineHeight: 21 },
  button: { minHeight: 52, borderRadius: 12, backgroundColor: '#FACC15', justifyContent: 'center', alignItems: 'center', marginTop: 24 },
  buttonText: { color: '#18181B', fontSize: 16, fontWeight: '700' },
  disabled: { opacity: 0.6 },
  note: { color: '#71717A', fontSize: 13, lineHeight: 20, textAlign: 'center', marginTop: 16 },
  backButton: { alignItems: 'center', padding: 16 },
  backText: { color: '#18181B', fontSize: 15, fontWeight: '600' },
});
