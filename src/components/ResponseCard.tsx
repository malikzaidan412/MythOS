import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

type ResponseCardProps = {
  loading: boolean;
  error: string | null;
  reply: string | null;
};

/**
 * Displays the current state of the companion round-trip: a spinner while the
 * Edge Function is in flight, an error message if it failed, or the assistant
 * reply on success.
 */
export function ResponseCard({ loading, error, reply }: ResponseCardProps) {
  if (loading) {
    return (
      <View style={[styles.card, styles.centered]}>
        <ActivityIndicator />
        <Text style={styles.muted}>Contacting companion…</Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={[styles.card, styles.errorCard]}>
        <Text style={styles.errorLabel}>Error</Text>
        <Text style={styles.errorText}>{error}</Text>
      </View>
    );
  }

  if (reply) {
    return (
      <View style={styles.card}>
        <Text style={styles.replyLabel}>Reply</Text>
        <Text style={styles.replyText}>{reply}</Text>
      </View>
    );
  }

  return (
    <View style={[styles.card, styles.centered]}>
      <Text style={styles.muted}>The assistant reply will appear here.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    width: '100%',
    minHeight: 120,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#d0d5dd',
    backgroundColor: '#f9fafb',
    padding: 16,
    gap: 8,
  },
  centered: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  muted: {
    color: '#667085',
    fontSize: 14,
  },
  replyLabel: {
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    color: '#667085',
  },
  replyText: {
    fontSize: 16,
    lineHeight: 22,
    color: '#101828',
  },
  errorCard: {
    borderColor: '#fda29b',
    backgroundColor: '#fef3f2',
  },
  errorLabel: {
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    color: '#b42318',
  },
  errorText: {
    fontSize: 15,
    lineHeight: 21,
    color: '#b42318',
  },
});
