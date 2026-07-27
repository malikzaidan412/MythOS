import { useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { ArcListItem } from '@/components/arc-list-item';
import { SceneEditor } from '@/components/scene-editor';
import { Arc, Scene, canAddArcAbove, canAddScene } from '@/core/mythos';
import {
  addArcAbove,
  createScene,
  getArc,
  listChildArcs,
  listScenes,
  updateArc,
} from '@/data/mythos-repository';
import { DEV_USER_ID } from '@/lib/constants';

export default function WorkbenchArcScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [arc, setArc] = useState<Arc | null>(null);
  const [childArcs, setChildArcs] = useState<Arc[]>([]);
  const [scenes, setScenes] = useState<Scene[]>([]);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [narrative, setNarrative] = useState('');

  const [aboveTitle, setAboveTitle] = useState('');
  const [aboveDescription, setAboveDescription] = useState('');
  const [sceneTitle, setSceneTitle] = useState('');
  const [sceneBody, setSceneBody] = useState('');
  const [occurredAt, setOccurredAt] = useState('');

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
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
      setTitle(nextArc.title);
      setDescription(nextArc.description ?? '');
      setStartDate(nextArc.startDate ?? '');
      setEndDate(nextArc.endDate ?? '');
      setNarrative(nextArc.narrative ?? '');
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

  async function saveArc() {
    if (!arc || !title.trim() || saving) {
      return;
    }

    setSaving(true);
    setError(null);
    try {
      const saved = await updateArc(arc.id, { title, description, startDate, endDate, narrative });
      setArc(saved);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save arc.');
    } finally {
      setSaving(false);
    }
  }

  async function addArcAboveCurrent() {
    if (!arc || !aboveTitle.trim() || saving) {
      return;
    }

    setSaving(true);
    setError(null);
    try {
      await addArcAbove(arc.id, {
        userId: DEV_USER_ID,
        title: aboveTitle,
        description: aboveDescription,
      });
      setAboveTitle('');
      setAboveDescription('');
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not add arc above.');
    } finally {
      setSaving(false);
    }
  }

  async function addScene() {
    if (!arc || !sceneTitle.trim() || saving) {
      return;
    }

    setSaving(true);
    setError(null);
    try {
      await createScene({
        userId: DEV_USER_ID,
        arcId: arc.id,
        title: sceneTitle,
        body: sceneBody,
        occurredAt,
      });
      setSceneTitle('');
      setSceneBody('');
      setOccurredAt('');
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create scene.');
    } finally {
      setSaving(false);
    }
  }

  const arcAboveAllowed = arc ? canAddArcAbove(arc) : false;
  const sceneAllowed = arc ? canAddScene(arc) : false;

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.container}
      contentInsetAdjustmentBehavior="automatic"
      keyboardShouldPersistTaps="handled"
    >
      {loading ? <ActivityIndicator /> : null}
      {error ? <Text style={styles.error}>{error}</Text> : null}
      {arc ? (
        <>
          <View style={styles.header}>
            <Text style={styles.eyebrow}>Scale {arc.scale}</Text>
            <Text style={styles.title}>{arc.title}</Text>
          </View>

          <View style={styles.form}>
            <Text style={styles.formTitle}>Edit Arc</Text>
            <TextInput
              style={styles.input}
              value={title}
              onChangeText={setTitle}
              placeholder="Title"
              placeholderTextColor="#9ca3af"
            />
            <TextInput
              style={[styles.input, styles.multiline]}
              value={description}
              onChangeText={setDescription}
              placeholder="Description"
              placeholderTextColor="#9ca3af"
              multiline
            />
            <View style={styles.dateRow}>
              <TextInput
                style={[styles.input, styles.dateInput]}
                value={startDate}
                onChangeText={setStartDate}
                placeholder="Start"
                placeholderTextColor="#9ca3af"
              />
              <TextInput
                style={[styles.input, styles.dateInput]}
                value={endDate}
                onChangeText={setEndDate}
                placeholder="End"
                placeholderTextColor="#9ca3af"
              />
            </View>
            <TextInput
              style={[styles.input, styles.narrative]}
              value={narrative}
              onChangeText={setNarrative}
              placeholder="Narrative layer"
              placeholderTextColor="#9ca3af"
              multiline
            />
            <Pressable
              style={[styles.button, (!title.trim() || saving) && styles.buttonDisabled]}
              onPress={saveArc}
              disabled={!title.trim() || saving}
            >
              <Text style={styles.buttonText}>{saving ? 'Saving...' : 'Save Arc'}</Text>
            </Pressable>
          </View>

          <View style={styles.grid}>
            <View style={styles.form}>
              <Text style={styles.formTitle}>Add Arc Above</Text>
              <Text style={styles.helper}>
                {arcAboveAllowed
                  ? 'Wrap this arc in a larger scale container.'
                  : 'This arc is already at the largest supported scale.'}
              </Text>
              <TextInput
                style={styles.input}
                value={aboveTitle}
                onChangeText={setAboveTitle}
                placeholder="Larger arc title"
                placeholderTextColor="#9ca3af"
                editable={arcAboveAllowed}
              />
              <TextInput
                style={[styles.input, styles.multiline]}
                value={aboveDescription}
                onChangeText={setAboveDescription}
                placeholder="Description"
                placeholderTextColor="#9ca3af"
                multiline
                editable={arcAboveAllowed}
              />
              <Pressable
                style={[
                  styles.button,
                  (!aboveTitle.trim() || saving || !arcAboveAllowed) && styles.buttonDisabled,
                ]}
                onPress={addArcAboveCurrent}
                disabled={!aboveTitle.trim() || saving || !arcAboveAllowed}
              >
                <Text style={styles.buttonText}>Add Arc Above</Text>
              </Pressable>
            </View>

            <View style={styles.form}>
              <Text style={styles.formTitle}>Add Scene</Text>
              <Text style={styles.helper}>
                {sceneAllowed
                  ? 'Use this when this is an event-level arc.'
                  : 'Only scale 0 event arcs can hold scenes.'}
              </Text>
              <TextInput
                style={styles.input}
                value={sceneTitle}
                onChangeText={setSceneTitle}
                placeholder="Scene title"
                placeholderTextColor="#9ca3af"
                editable={sceneAllowed}
              />
              <TextInput
                style={[styles.input, styles.multiline]}
                value={sceneBody}
                onChangeText={setSceneBody}
                placeholder="Scene body"
                placeholderTextColor="#9ca3af"
                multiline
                editable={sceneAllowed}
              />
              <TextInput
                style={styles.input}
                value={occurredAt}
                onChangeText={setOccurredAt}
                placeholder="Occurred at"
                placeholderTextColor="#9ca3af"
                editable={sceneAllowed}
              />
              <Pressable
                style={[
                  styles.button,
                  (!sceneTitle.trim() || saving || !sceneAllowed) && styles.buttonDisabled,
                ]}
                onPress={addScene}
                disabled={!sceneTitle.trim() || saving || !sceneAllowed}
              >
                <Text style={styles.buttonText}>Add Scene</Text>
              </Pressable>
            </View>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Canon</Text>
            {arc.canonMode === 'empty' ? <Text style={styles.empty}>Nothing inside this arc yet.</Text> : null}
            {childArcs.map((child) => (
              <ArcListItem
                key={child.id}
                arc={child}
                href={{ pathname: '/workbench/arc/[id]', params: { id: child.id } }}
                actionLabel="Edit"
              />
            ))}
            {scenes.map((scene) => (
              <SceneEditor key={scene.id} scene={scene} onSaved={load} />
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
    gap: 4,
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
  form: {
    backgroundColor: '#ffffff',
    borderColor: '#d9dde5',
    borderRadius: 10,
    borderWidth: 1,
    gap: 10,
    padding: 14,
  },
  grid: {
    gap: 12,
  },
  formTitle: {
    color: '#111827',
    fontSize: 17,
    fontWeight: '800',
  },
  helper: {
    color: '#64748b',
    fontSize: 13,
    lineHeight: 18,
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
    minHeight: 72,
    textAlignVertical: 'top',
  },
  narrative: {
    minHeight: 140,
    textAlignVertical: 'top',
  },
  dateRow: {
    flexDirection: 'row',
    gap: 10,
  },
  dateInput: {
    flex: 1,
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
  section: {
    gap: 10,
  },
  sectionTitle: {
    color: '#334155',
    fontSize: 14,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  empty: {
    color: '#64748b',
    fontSize: 15,
    lineHeight: 21,
  },
  error: {
    color: '#b91c1c',
    fontSize: 14,
  },
});
