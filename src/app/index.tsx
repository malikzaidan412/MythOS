import { Link } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const LINKS = [
  { href: '/canon', label: 'Canon', hint: 'Input — events, scenes, memories' },
  { href: '/desires', label: 'Desires', hint: 'Output — trajectories & bonds' },
  { href: '/companion', label: 'Companion Test', hint: 'Phase 1 OpenAI round-trip' },
] as const;

export default function Home() {
  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <View style={styles.container}>
        <Text style={styles.title}>MythOS</Text>
        <Text style={styles.subtitle}>Dev console</Text>

        {LINKS.map((l) => (
          <Link key={l.href} href={l.href} asChild>
            <Pressable style={styles.card}>
              <Text style={styles.cardLabel}>{l.label}</Text>
              <Text style={styles.cardHint}>{l.hint}</Text>
            </Pressable>
          </Link>
        ))}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#ffffff' },
  container: { flex: 1, padding: 20, gap: 12 },
  title: { fontSize: 28, fontWeight: '800', color: '#101828' },
  subtitle: { fontSize: 14, color: '#667085', marginBottom: 8 },
  card: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#eaecf0',
    backgroundColor: '#f9fafb',
    padding: 16,
    gap: 4,
  },
  cardLabel: { fontSize: 17, fontWeight: '700', color: '#101828' },
  cardHint: { fontSize: 13, color: '#667085' },
});
