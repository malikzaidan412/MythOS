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

type DesireRow = {
  id: string;
  type: 'direction' | 'relation';
  label: string;
  description: string | null;
  status: string;
  created_at: string;
};

const TYPES: { value: DesireRow['type']; label: string }[] = [
  { value: 'direction', label: 'Direction (trajectory)' },
  { value: 'relation', label: 'Relation (bond)' },
];

export default function DesiresScreen() {
  const [items, setItems] = useState<DesireRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [label, setLabel] = useState('');
  const [description, setDescription] = useState('');
  const [type, setType] = useState<DesireRow['type']>('direction');
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    const { data, error } = await supabase
      .from('desires')
      .select('id, type, label, description, status, created_at')
      .eq('user_id', DEV_USER_ID)
      .order('created_at', { ascending: false });
    if (error) setError(error.message);
    else setItems((data ?? []) as DesireRow[]);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function add() {
    if (!label.trim() || saving) return;
    setSaving(true);
    setError(null);
    const { error } = await supabase.from('desires').insert({
      user_id: DEV_USER_ID,
      type,
      label: label.trim(),
      description: description.trim() || null,
    });
    setSaving(false);
    if (error) {
      setError(error.message);
      return;
    }
    setLabel('');
    setDescription('');
    load();
  }

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <View style={styles.form}>
          <Text style={styles.formTitle}>Add Desire</Text>
          <TextInput
            style={styles.input}
            placeholder="Label (e.g. MythOS, Lily)"
            placeholderTextColor="#98a2b3"
            value={label}
            onChangeText={setLabel}
          />
          <TextInput
            style={[styles.input, styles.multiline]}
            placeholder="Description (optional)"
            placeholderTextColor="#98a2b3"
            value={description}
            onChangeText={setDescription}
            multiline
          />
          <View style={styles.segment}>
            {TYPES.map((t) => (
              <Pressable
                key={t.value}
                onPress={() => setType(t.value)}
                style={[styles.segmentItem, type === t.value && styles.segmentItemActive]}
              >
                <Text style={[styles.segmentText, type === t.value && styles.segmentTextActive]}>{t.label}</Text>
              </Pressable>
            ))}
          </View>
          <Pressable
            style={[styles.button, (!label.trim() || saving) && styles.buttonDisabled]}
            onPress={add}
            disabled={!label.trim() || saving}
          >
            <Text style={styles.buttonText}>{saving ? 'Saving…' : 'Add Desire'}</Text>
          </Pressable>
          {error ? <Text style={styles.error}>{error}</Text> : null}
        </View>

        <Text style={styles.listHeader}>Desires ({items.length})</Text>
        {loading ? (
          <ActivityIndicator style={{ marginTop: 20 }} />
        ) : items.length === 0 ? (
          <Text style={styles.muted}>No desires yet — add your first above.</Text>
        ) : (
          items.map((d) => (
            <View key={d.id} style={styles.row}>
              <View style={styles.badge}>
                <Text style={styles.badgeText}>{d.type === 'direction' ? 'trajectory' : 'bond'}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.rowTitle}>{d.label}</Text>
                {d.description ? <Text style={styles.rowBody}>{d.description}</Text> : null}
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
    paddingHorizontal: 6,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#d0d5dd',
    alignItems: 'center',
  },
  segmentItemActive: { backgroundColor: '#208AEF', borderColor: '#208AEF' },
  segmentText: { color: '#475467', fontWeight: '600', fontSize: 13, textAlign: 'center' },
  segmentTextActive: { color: '#ffffff' },
  button: { backgroundColor: '#208AEF', borderRadius: 10, paddingVertical: 13, alignItems: 'center' },
  buttonDisabled: { backgroundColor: '#a4c9f2' },
  buttonText: { color: '#ffffff', fontSize: 15, fontWeight: '600' },
  error: { color: '#b42318', fontSize: 13 },
  listHeader: { fontSize: 14, fontWeight: '700', color: '#667085', textTransform: 'uppercase', letterSpacing: 0.5 },
  muted: { color: '#667085' },
  row: { flexDirection: 'row', gap: 12, paddingVertical: 12, borderTopWidth: 1, borderTopColor: '#eaecf0' },
  badge: { alignSelf: 'flex-start', backgroundColor: '#f4f3ff', borderRadius: 6, paddingHorizontal: 8, paddingVertical: 3 },
  badgeText: { color: '#5925dc', fontSize: 12, fontWeight: '600' },
  rowTitle: { fontSize: 15, fontWeight: '600', color: '#101828' },
  rowBody: { fontSize: 14, color: '#475467', lineHeight: 20 },
});
