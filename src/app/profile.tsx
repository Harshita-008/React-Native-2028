
import { useEffect, useState } from 'react';

import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ScrollView,
  ActivityIndicator,
} from 'react-native';

import { SafeAreaView } from 'react-native-safe-area-context';

import { useRouter, Stack } from 'expo-router';

import type { User } from '@supabase/supabase-js';

import { supabase } from '../../utils/supabase';

export default function ProfileScreen() {
  const router = useRouter();

  const [user, setUser] = useState<User | null>(null);

  const [loading, setLoading] = useState(true);

  const [loggingOut, setLoggingOut] = useState(false);

  const [error, setError] = useState('');

  const [retryCount, setRetryCount] = useState(0);

  // Fetch the authenticated user
  useEffect(() => {
    let active = true;

    const fetchUser = async () => {
      setLoading(true);
      setError('');

      if (!supabase) {
        setError('Supabase is not configured.');
        setLoading(false);
        return;
      }

      try {
        const {
          data: { session },
          error: sessionError,
        } = await supabase.auth.getSession();

        if (!active) return;

        if (sessionError) {
          setError(sessionError.message);
          return;
        }

        // Redirect unauthenticated users
        if (!session) {
          router.replace('/signup');
          return;
        }

        const { data, error: userError } =
          await supabase.auth.getUser();

        if (!active) return;

        if (userError) {
          setError(userError.message);
          return;
        }

        setUser(data.user);
      } catch {
        if (active) {
          setError('Unable to fetch user details.');
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    fetchUser();

    return () => {
      active = false;
    };
  }, [router, retryCount]);

  // Logout functionality
  const handleLogout = async () => {
    if (!supabase || loggingOut) return;

    setLoggingOut(true);
    setError('');

    try {
      const { error } =
        await supabase.auth.signOut({
          scope: 'local',
        });

      if (error) {
        setError(error.message);
        return;
      }

      setUser(null);

      router.replace('/signup');
    } catch {
      setError('Unable to sign out.');
    } finally {
      setLoggingOut(false);
    }
  };

  const metadataName = user?.user_metadata?.full_name;

  const fullName =
    typeof metadataName === 'string' &&
    metadataName.trim()
      ? metadataName.trim()
      : 'QuickKart User';

  const initials = fullName
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0])
    .join('')
    .toUpperCase();

  const memberSince = user?.created_at
    ? new Date(user.created_at).toLocaleDateString(
        'en-IN',
        {
          day: 'numeric',
          month: 'long',
          year: 'numeric',
        }
      )
    : 'Not available';

  return (
    <SafeAreaView style={styles.container}>
      <Stack.Screen
        options={{ headerShown: false }}
      />

      {/* Header */}
      <View style={styles.header}>
        <Pressable
          onPress={() => router.replace('/(tabs)')}
          accessibilityRole="button"
          accessibilityLabel="Go to home"
        >
          <Text style={styles.backButton}>←</Text>
        </Pressable>

        <Text style={styles.headerTitle}>
          My Profile
        </Text>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator
            size="large"
            color="#CA8A04"
          />

          <Text style={styles.loadingText}>
            Loading profile...
          </Text>
        </View>
      ) : !user ? (
        <View style={styles.center}>
          <Text style={styles.error}>
            {error || 'No authenticated user found.'}
          </Text>

          <Pressable
            style={styles.primaryButton}
            onPress={() =>
              setRetryCount((count) => count + 1)
            }
          >
            <Text style={styles.buttonText}>
              Try Again
            </Text>
          </Pressable>

          <Pressable
            style={styles.logoutButton}
            onPress={() => router.replace('/signup')}
          >
            <Text style={styles.logoutText}>
              Go to Sign In
            </Text>
          </Pressable>
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={styles.content}
        >
          {/* Profile Header */}
          <View style={styles.profileSection}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>
                {initials}
              </Text>
            </View>

            <Text style={styles.name}>
              {fullName}
            </Text>

            <Text style={styles.email}>
              {user.email || 'Not available'}
            </Text>

            <Text style={styles.status}>
              Signed in
            </Text>
          </View>

          {/* Personal Information */}
          <Text style={styles.sectionTitle}>
            Personal Information
          </Text>

          <View style={styles.infoCard}>
            <ProfileField
              label="Full Name"
              value={fullName}
            />

            <ProfileField
              label="Email Address"
              value={user.email || 'Not available'}
            />

            <ProfileField
              label="Phone Number"
              value={user.phone || 'Not provided'}
            />

            <ProfileField
              label="Member Since"
              value={memberSince}
            />

           
          </View>

          {!!error && (
            <Text style={styles.error}>
              {error}
            </Text>
          )}

          {/* Continue Shopping */}
          <Pressable
            style={styles.primaryButton}
            onPress={() =>
              router.replace('/(tabs)')
            }
            disabled={loggingOut}
          >
            <Text style={styles.buttonText}>
              Continue Shopping
            </Text>
          </Pressable>

          {/* Logout Button */}
          <Pressable
            style={[
              styles.logoutButton,
              loggingOut && { opacity: 0.5 },
            ]}
            onPress={handleLogout}
            disabled={loggingOut}
          >
            {loggingOut ? (
              <ActivityIndicator color="#DC2626" />
            ) : (
              <Text style={styles.logoutText}>
                Logout
              </Text>
            )}
          </Pressable>
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

// Reusable component for each profile field
type ProfileFieldProps = {
  label: string;
  value: string;
};

function ProfileField({
  label,
  value,
}: ProfileFieldProps) {
  return (
    <View style={styles.infoRow}>
      <Text style={styles.label}>
        {label}
      </Text>

      <Text style={styles.value}>
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },

  header: {
    backgroundColor: '#FACC15',
    padding: 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },

  backButton: {
    fontSize: 26,
    color: '#18181B',
  },

  headerTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#18181B',
  },

  content: {
    padding: 24,
    paddingBottom: 40,
  },

  profileSection: {
    alignItems: 'center',
    marginBottom: 32,
  },

  avatar: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: '#FEF9C3',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },

  avatarText: {
    fontSize: 34,
    fontWeight: '700',
    color: '#854D0E',
  },

  name: {
    fontSize: 24,
    fontWeight: '700',
    color: '#18181B',
    textAlign: 'center',
  },

  email: {
    fontSize: 15,
    color: '#71717A',
    marginTop: 6,
  },

  status: {
    color: '#166534',
    backgroundColor: '#F0FDF4',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    marginTop: 12,
    fontWeight: '600',
  },

  sectionTitle: {
    fontSize: 19,
    fontWeight: '700',
    marginBottom: 16,
    color: '#18181B',
  },

  infoCard: {
    borderWidth: 1,
    borderColor: '#E4E4E7',
    borderRadius: 16,
    overflow: 'hidden',
  },

  infoRow: {
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F4F4F5',
  },

  label: {
    fontSize: 13,
    color: '#71717A',
    marginBottom: 6,
  },

  value: {
    fontSize: 16,
    fontWeight: '500',
    color: '#18181B',
  },

  primaryButton: {
    backgroundColor: '#FACC15',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 24,
  },

  buttonText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#18181B',
  },

  logoutButton: {
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 16,
  },

  logoutText: {
    color: '#DC2626',
    fontSize: 16,
    fontWeight: '600',
  },

  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },

  loadingText: {
    marginTop: 12,
    color: '#71717A',
  },

  error: {
    color: '#DC2626',
    marginTop: 16,
    textAlign: 'center',
  },
});
