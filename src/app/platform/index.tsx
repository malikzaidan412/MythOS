import { useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Arc, Scene } from '@/core/mythos';
import { listAllArcs, listAllScenes } from '@/data/mythos-repository';

type ArcNode = {
  arc: Arc;
  children: ArcNode[];
  scenes: Scene[];
};

function buildTree(arcs: Arc[], scenes: Scene[]) {
  const nodes = new Map<string, ArcNode>();
  const roots: ArcNode[] = [];

  arcs.forEach((arc) => nodes.set(arc.id, { arc, children: [], scenes: [] }));
  scenes.forEach((scene) => nodes.get(scene.arcId)?.scenes.push(scene));

  arcs.forEach((arc) => {
    const node = nodes.get(arc.id);
    if (!node) return;
    if (arc.parentArcId && nodes.has(arc.parentArcId)) {
      nodes.get(arc.parentArcId)?.children.push(node);
    } else {
      roots.push(node);
    }
  });

  return roots;
}

function findArc(arcs: Arc[], id: string | null) {
  return arcs.find((arc) => arc.id === id) ?? null;
}

function ArcBranch({
  node,
  depth,
  selectedArcId,
  collapsedArcIds,
  onSelect,
  onToggleCollapse,
}: {
  node: ArcNode;
  depth: number;
  selectedArcId: string | null;
  collapsedArcIds: Set<string>;
  onSelect: (arc: Arc) => void;
  onToggleCollapse: (arc: Arc) => void;
}) {
  const selected = selectedArcId === node.arc.id;
  const collapsed = collapsedArcIds.has(node.arc.id);

  return (
    <View style={[styles.branch, { paddingLeft: depth * 18 }]}>
      <Pressable
        style={[styles.arcLine, selected && styles.arcLineSelected]}
        onPress={() => onToggleCollapse(node.arc)}
      >
        <View style={[styles.arcRail, selected && styles.arcRailSelected]} />
        <Pressable
          style={styles.arcText}
          onPress={(event) => {
            event.stopPropagation();
            onSelect(node.arc);
          }}
        >
          <Text style={[styles.arcTitle, selected && styles.arcTitleSelected]}>{node.arc.title}</Text>
          {node.arc.description ? <Text style={styles.arcDescription}>{node.arc.description}</Text> : null}
        </Pressable>
      </Pressable>

      {!collapsed ? (
        <View style={styles.branchContents}>
          {node.scenes.map((scene) => (
            <View key={scene.id} style={styles.sceneCard}>
              <View style={styles.sceneHeader}>
                <Text style={styles.sceneTitle}>{scene.title}</Text>
                {scene.occurredAt ? <Text style={styles.meta}>{scene.occurredAt}</Text> : null}
              </View>
              {scene.body ? <Text style={styles.sceneBody}>{scene.body}</Text> : null}
            </View>
          ))}

          {node.children.map((child) => (
            <ArcBranch
              key={child.arc.id}
              node={child}
              depth={depth + 1}
              selectedArcId={selectedArcId}
              collapsedArcIds={collapsedArcIds}
              onSelect={onSelect}
              onToggleCollapse={onToggleCollapse}
            />
          ))}
        </View>
      ) : null}
    </View>
  );
}

export default function PlatformScreen() {
  const [arcs, setArcs] = useState<Arc[]>([]);
  const [scenes, setScenes] = useState<Scene[]>([]);
  const [selectedArcId, setSelectedArcId] = useState<string | null>(null);
  const [collapsedArcIds, setCollapsedArcIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const tree = useMemo(() => buildTree(arcs, scenes), [arcs, scenes]);
  const selectedArc = findArc(arcs, selectedArcId);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [nextArcs, nextScenes] = await Promise.all([listAllArcs(), listAllScenes()]);
      setArcs(nextArcs);
      setScenes(nextScenes);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load arcs.');
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  function selectArc(arc: Arc) {
    if (selectedArcId === arc.id) {
      closeArcDetails();
      return;
    }

    setSelectedArcId(arc.id);
  }

  function closeArcDetails() {
    setSelectedArcId(null);
  }

  function toggleCollapse(arc: Arc) {
    setCollapsedArcIds((current) => {
      const next = new Set(current);
      if (next.has(arc.id)) {
        next.delete(arc.id);
      } else {
        next.add(arc.id);
      }
      return next;
    });
  }

  return (
    <View style={styles.screen}>
      <ScrollView
        contentContainerStyle={styles.container}
        contentInsetAdjustmentBehavior="automatic"
      >
        <View style={styles.header}>
          <Text style={styles.eyebrow}>Platform</Text>
          <Text style={styles.subtitle}>The visible structure of the life myth.</Text>
        </View>

        {loading ? <ActivityIndicator /> : null}
        {error ? <Text style={styles.error}>{error}</Text> : null}
        {!loading && !error && arcs.length === 0 ? (
          <Text style={styles.empty}>No arcs yet. Create the first one in Workbench.</Text>
        ) : null}

        {arcs.length > 0 ? (
          <View style={styles.composer}>
            <View style={styles.treePanel}>
              <Text style={styles.sectionTitle}>Structure</Text>
              {tree.map((node) => (
                <ArcBranch
                  key={node.arc.id}
                  node={node}
                  depth={0}
                  selectedArcId={selectedArcId}
                  collapsedArcIds={collapsedArcIds}
                  onSelect={selectArc}
                  onToggleCollapse={toggleCollapse}
                />
              ))}
            </View>
          </View>
        ) : null}
      </ScrollView>

      <Modal
        transparent
        animationType="fade"
        visible={Boolean(selectedArc)}
        onRequestClose={closeArcDetails}
      >
        <Pressable style={styles.modalBackdrop} onPress={closeArcDetails}>
          <Pressable style={styles.modalCard} onPress={(event) => event.stopPropagation()}>
            <ScrollView contentContainerStyle={styles.modalContent}>
              <Text style={styles.modalEyebrow}>Scale {selectedArc?.scale ?? 0}</Text>
              <Text style={styles.modalTitle}>{selectedArc?.title}</Text>
              {selectedArc?.description ? <Text style={styles.modalBody}>{selectedArc.description}</Text> : null}
              <View style={styles.detailBlock}>
                <Text style={styles.detailLabel}>Narrative</Text>
                <Text style={selectedArc?.narrative ? styles.modalBody : styles.empty}>
                  {selectedArc?.narrative || 'No narrative has been authored yet.'}
                </Text>
              </View>
              {selectedArc?.startDate || selectedArc?.endDate ? (
                <View style={styles.detailBlock}>
                  <Text style={styles.detailLabel}>Time</Text>
                  <Text style={styles.meta}>
                    {[selectedArc.startDate, selectedArc.endDate].filter(Boolean).join(' - ')}
                  </Text>
                </View>
              ) : null}
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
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
    color: '#0f172a',
    fontSize: 28,
    fontWeight: '800',
  },
  subtitle: {
    color: '#475569',
    fontSize: 15,
    lineHeight: 21,
  },
  composer: {
    gap: 14,
  },
  treePanel: {
    gap: 10,
  },
  sectionTitle: {
    color: '#334155',
    fontSize: 14,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  branch: {
    gap: 8,
  },
  branchContents: {
    gap: 8,
  },
  arcLine: {
    alignItems: 'stretch',
    backgroundColor: '#ffffff',
    borderColor: '#d9dde5',
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 10,
    minHeight: 52,
    overflow: 'hidden',
  },
  arcLineSelected: {
    borderColor: '#111827',
  },
  arcRail: {
    backgroundColor: '#64748b',
    width: 8,
  },
  arcRailSelected: {
    backgroundColor: '#111827',
  },
  arcText: {
    alignSelf: 'center',
    gap: 2,
    justifyContent: 'center',
    paddingRight: 12,
    paddingVertical: 10,
  },
  arcTitle: {
    color: '#111827',
    fontSize: 16,
    fontWeight: '800',
  },
  arcTitleSelected: {
    color: '#000000',
  },
  arcDescription: {
    color: '#64748b',
    fontSize: 13,
    lineHeight: 18,
  },
  sceneCard: {
    backgroundColor: '#f1f5f9',
    borderColor: '#dbe3ee',
    borderRadius: 8,
    borderWidth: 1,
    gap: 4,
    marginLeft: 24,
    padding: 10,
  },
  sceneHeader: {
    gap: 4,
  },
  sceneTitle: {
    color: '#334155',
    fontSize: 14,
    fontWeight: '800',
  },
  sceneBody: {
    color: '#64748b',
    fontSize: 13,
    lineHeight: 18,
  },
  meta: {
    color: '#64748b',
    fontSize: 13,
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
  modalBackdrop: {
    alignItems: 'center',
    backgroundColor: 'rgba(15, 23, 42, 0.42)',
    flex: 1,
    justifyContent: 'center',
    padding: 24,
  },
  modalCard: {
    backgroundColor: '#ffffff',
    borderRadius: 14,
    maxHeight: '82%',
    maxWidth: 420,
    padding: 16,
    width: '100%',
  },
  modalContent: {
    gap: 12,
  },
  modalEyebrow: {
    color: '#64748b',
    fontSize: 13,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  modalTitle: {
    color: '#111827',
    fontSize: 22,
    fontWeight: '800',
  },
  modalBody: {
    color: '#1f2937',
    fontSize: 15,
    lineHeight: 22,
  },
  detailBlock: {
    borderTopColor: '#e5e7eb',
    borderTopWidth: 1,
    gap: 6,
    paddingTop: 12,
  },
  detailLabel: {
    color: '#334155',
    fontSize: 13,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
});
