import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { Scene } from '@/core/mythos';
import { updateScene } from '@/data/mythos-repository';

type SceneEditorProps = {
  scene: Scene;
  onSaved: () => void;
};

export function SceneEditor({ scene, onSaved }: SceneEditorProps) {
  const [title, setTitle] = useState(scene.title);
  const [body, setBody] = useState(scene.body ?? '');
  const [occurredAt, setOccurredAt] = useState(scene.occurredAt ?? '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function save() {
    if (!title.trim() || saving) {
      return;
    }

    setSaving(true);
    setError(null);
    try {
      await updateScene(scene.id, { title, body, occurredAt });
      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save scene.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <View style={styles.card}>
      <TextInput
        style={styles.input}
        value={title}
        onChangeText={setTitle}
        placeholder="Scene title"
        placeholderTextColor="#9ca3af"
      />
      <TextInput
        style={[styles.input, styles.multiline]}
        value={body}
        onChangeText={setBody}
        placeholder="Scene body"
        placeholderTextColor="#9ca3af"
        multiline
      />
      <TextInput
        style={styles.input}
        value={occurredAt}
        onChangeText={setOccurredAt}
        placeholder="Occurred at (optional)"
        placeholderTextColor="#9ca3af"
      />
      <Pressable
        style={[styles.button, (!title.trim() || saving) && styles.buttonDisabled]}
        onPress={save}
        disabled={!title.trim() || saving}
      >
        <Text style={styles.buttonText}>{saving ? 'Saving...' : 'Save Scene'}</Text>
      </Pressable>
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderTopColor: '#e5e7eb',
    borderTopWidth: 1,
    gap: 10,
    paddingVertical: 14,
  },
  input: {
    borderColor: '#d1d5db',
    borderRadius: 8,
    borderWidth: 1,
    color: '#111827',
    fontSize: 15,
    padding: 12,
  },
  multiline: {
    minHeight: 88,
    textAlignVertical: 'top',
  },
  button: {
    alignItems: 'center',
    backgroundColor: '#111827',
    borderRadius: 8,
    paddingVertical: 12,
  },
  buttonDisabled: {
    backgroundColor: '#9ca3af',
  },
  buttonText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '700',
  },
  error: {
    color: '#b91c1c',
    fontSize: 13,
  },
});
