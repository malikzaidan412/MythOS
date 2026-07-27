import { useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';

import { ArcListItem } from '@/components/arc-list-item';
import { Arc, Scene } from '@/core/mythos';
import { getArc, listChildArcs, listScenes } from '@/data/mythos-repository';

export default function PlatformArcScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [arc, setArc] = useState<Arc | null>(null);
  const [childArcs, setChildArcs] = useState<Arc[]>([]);
  const [scenes, setScenes] = useState<Scene[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!id) {
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const nextArc = await getArc(id);
      setArc(nextArc);
      setChildArcs(nextArc.canonMode === 'arcs' ? await listChildArcs(id) : []);
      setScenes(nextArc.canonMode === 'scenes' ? await listScenes(id) : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load arc.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.container}
      contentInsetAdjustmentBehavior="automatic"
    >
      {loading ? <ActivityIndicator /> : null}
      {error ? <Text style={styles.error}>{error}</Text> : null}
      {arc ? (
        <>
          <View style={styles.header}>
            <Text style={styles.eyebrow}>Scale {arc.scale}</Text>
            <Text style={styles.title}>{arc.title}</Text>
            {arc.description ? <Text style={styles.subtitle}>{arc.description}</Text> : null}
            {arc.startDate || arc.endDate ? (
              <Text style={styles.meta}>{[arc.startDate, arc.endDate].filter(Boolean).join(' - ')}</Text>
            ) : null}
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Narrative</Text>
            <Text style={arc.narrative ? styles.body : styles.empty}>
              {arc.narrative || 'No narrative has been authored yet.'}
            </Text>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Canon</Text>
            {arc.canonMode === 'empty' ? (
              <Text style={styles.empty}>This arc does not contain canon yet.</Text>
            ) : null}
            {childArcs.map((child) => (
              <ArcListItem
                key={child.id}
                arc={child}
                href={{ pathname: '/platform/arc/[id]', params: { id: child.id } }}
              />
            ))}
            {scenes.map((scene) => (
              <View key={scene.id} style={styles.sceneCard}>
                <View style={styles.sceneHeader}>
                  <Text style={styles.sceneTitle}>{scene.title}</Text>
                  {scene.occurredAt ? <Text style={styles.meta}>{scene.occurredAt}</Text> : null}
                </View>
                {scene.body ? <Text style={styles.body}>{scene.body}</Text> : null}
              </View>
            ))}
          </View>
        </>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    backgroundColor: '#f8fafc',
    flex: 1,
  },
  container: {
    gap: 16,
    padding: 20,
  },
  header: {
    gap: 6,
  },
  eyebrow: {
    color: '#64748b',
    fontSize: 13,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  title: {
    color: '#0f172a',
    fontSize: 30,
    fontWeight: '800',
  },
  subtitle: {
    color: '#475569',
    fontSize: 16,
    lineHeight: 22,
  },
  meta: {
    color: '#64748b',
    fontSize: 13,
  },
  section: {
    gap: 10,
  },
  sectionTitle: {
    color: '#334155',
    fontSize: 14,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  body: {
    color: '#1f2937',
    fontSize: 15,
    lineHeight: 22,
  },
  empty: {
    color: '#64748b',
    fontSize: 15,
    lineHeight: 21,
  },
  sceneCard: {
    backgroundColor: '#ffffff',
    borderColor: '#d9dde5',
    borderRadius: 10,
    borderWidth: 1,
    gap: 8,
    padding: 14,
  },
  sceneHeader: {
    gap: 4,
  },
  sceneTitle: {
    color: '#111827',
    fontSize: 17,
    fontWeight: '700',
  },
  error: {
    color: '#b91c1c',
    fontSize: 14,
  },
});
