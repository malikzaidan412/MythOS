import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { DEV_USER_ID } from '@/lib/constants';
import { supabase } from '@/lib/supabase';

type CanonRow = {
  id: string;
  title: string | null;
  body: string;
  scale: 'arc' | 'scene' | 'frame';
  kind: string;
  created_at: string;
};

const SCALES: CanonRow['scale'][] = ['arc', 'scene', 'frame'];

export default function CanonScreen() {
  const [items, setItems] = useState<CanonRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [scale, setScale] = useState<CanonRow['scale']>('scene');
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    const { data, error } = await supabase
      .from('canon')
      .select('id, title, body, scale, kind, created_at')
      .eq('user_id', DEV_USER_ID)
      .order('created_at', { ascending: false });
    if (error) setError(error.message);
    else setItems((data ?? []) as CanonRow[]);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function add() {
    if (!body.trim() || saving) return;
    setSaving(true);
    setError(null);
    const { error } = await supabase.from('canon').insert({
      user_id: DEV_USER_ID,
      title: title.trim() || null,
      body: body.trim(),
      scale,
      kind: 'event',
    });
    setSaving(false);
    if (error) {
      setError(error.message);
      return;
    }
    setTitle('');
    setBody('');
    load();
  }

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <View style={styles.form}>
          <Text style={styles.formTitle}>Add Canon</Text>
          <TextInput
            style={styles.input}
            placeholder="Title (optional)"
            placeholderTextColor="#98a2b3"
            value={title}
            onChangeText={setTitle}
          />
          <TextInput
            style={[styles.input, styles.multiline]}
            placeholder="What happened? (the material)"
            placeholderTextColor="#98a2b3"
            value={body}
            onChangeText={setBody}
            multiline
          />
          <View style={styles.segment}>
            {SCALES.map((s) => (
              <Pressable
                key={s}
                onPress={() => setScale(s)}
                style={[styles.segmentItem, scale === s && styles.segmentItemActive]}
              >
                <Text style={[styles.segmentText, scale === s && styles.segmentTextActive]}>{s}</Text>
              </Pressable>
            ))}
          </View>
          <Pressable
            style={[styles.button, (!body.trim() || saving) && styles.buttonDisabled]}
            onPress={add}
            disabled={!body.trim() || saving}
          >
            <Text style={styles.buttonText}>{saving ? 'Saving…' : 'Add Canon'}</Text>
          </Pressable>
          {error ? <Text style={styles.error}>{error}</Text> : null}
        </View>

        <Text style={styles.listHeader}>Canon ({items.length})</Text>
        {loading ? (
          <ActivityIndicator style={{ marginTop: 20 }} />
        ) : items.length === 0 ? (
          <Text style={styles.muted}>No canon yet — add your first above.</Text>
        ) : (
          items.map((c) => (
            <View key={c.id} style={styles.row}>
              <View style={styles.badge}>
                <Text style={styles.badgeText}>{c.scale}</Text>
              </View>
              <View style={{ flex: 1 }}>
                {c.title ? <Text style={styles.rowTitle}>{c.title}</Text> : null}
                <Text style={styles.rowBody}>{c.body}</Text>
              </View>
            </View>
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#ffffff' },
  container: { padding: 20, gap: 16 },
  form: { gap: 10 },
  formTitle: { fontSize: 18, fontWeight: '700', color: '#101828' },
  input: {
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#d0d5dd',
    padding: 12,
    fontSize: 15,
    color: '#101828',
  },
  multiline: { minHeight: 72, textAlignVertical: 'top' },
  segment: { flexDirection: 'row', gap: 8 },
  segmentItem: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#d0d5dd',
    alignItems: 'center',
  },
  segmentItemActive: { backgroundColor: '#208AEF', borderColor: '#208AEF' },
  segmentText: { color: '#475467', fontWeight: '600', textTransform: 'capitalize' },
  segmentTextActive: { color: '#ffffff' },
  button: { backgroundColor: '#208AEF', borderRadius: 10, paddingVertical: 13, alignItems: 'center' },
  buttonDisabled: { backgroundColor: '#a4c9f2' },
  buttonText: { color: '#ffffff', fontSize: 15, fontWeight: '600' },
  error: { color: '#b42318', fontSize: 13 },
  listHeader: { fontSize: 14, fontWeight: '700', color: '#667085', textTransform: 'uppercase', letterSpacing: 0.5 },
  muted: { color: '#667085' },
  row: { flexDirection: 'row', gap: 12, paddingVertical: 12, borderTopWidth: 1, borderTopColor: '#eaecf0' },
  badge: { alignSelf: 'flex-start', backgroundColor: '#eff8ff', borderRadius: 6, paddingHorizontal: 8, paddingVertical: 3 },
  badgeText: { color: '#175cd3', fontSize: 12, fontWeight: '600' },
  rowTitle: { fontSize: 15, fontWeight: '600', color: '#101828' },
  rowBody: { fontSize: 14, color: '#475467', lineHeight: 20 },
});
