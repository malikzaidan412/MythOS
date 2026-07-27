import { useFocusEffect } from "expo-router";
import { useCallback, useMemo, useRef, useState } from "react";
import { ActivityIndicator, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";

import { Arc, Scene, canAddArcAbove, canAddChildArc, canAddScene } from "@/core/mythos";
import {
    addArcAbove,
    addSiblingArc,
    createArc,
    createScene,
    listAllArcs,
    listAllScenes,
    deleteArcLayer,
    deleteScene,
    updateArc,
} from "@/data/mythos-repository";
import { DEV_USER_ID } from "@/lib/constants";

type ArcNode = {
    arc: Arc;
    children: ArcNode[];
    scenes: Scene[];
};

type DeleteTarget =
    | { type: "layer"; arc: Arc }
    | { type: "scene"; scene: Scene };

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
    isLastSibling,
    selectedArcId,
    collapsedArcIds,
    onSelect,
    onToggleCollapse,
    onAddChild,
    onAddSibling,
    onAddScene,
    onDeleteScene,
}: {
    node: ArcNode;
    depth: number;
    isLastSibling: boolean;
    selectedArcId: string | null;
    collapsedArcIds: Set<string>;
    onSelect: (arc: Arc) => void;
    onToggleCollapse: (arc: Arc) => void;
    onAddChild: (arc: Arc) => void;
    onAddSibling: (arc: Arc) => void;
    onAddScene: (arc: Arc) => void;
    onDeleteScene: (scene: Scene) => void;
}) {
    const selected = selectedArcId === node.arc.id;
    const collapsed = collapsedArcIds.has(node.arc.id);
    const sceneAllowed = canAddScene(node.arc);
    const childArcAllowed = canAddChildArc(node.arc) && node.children.length === 0;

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
                        <View
                            key={scene.id}
                            style={styles.sceneCard}
                        >
                            <View style={styles.sceneHeader}>
                                <Text style={styles.sceneTitle}>{scene.title}</Text>
                                <Pressable onPress={() => onDeleteScene(scene)}>
                                    <Text style={styles.deleteText}>Delete</Text>
                                </Pressable>
                            </View>
                            {scene.body ? <Text style={styles.sceneBody}>{scene.body}</Text> : null}
                        </View>
                    ))}

                    {sceneAllowed ? (
                        <Pressable
                            style={styles.addSceneRow}
                            onPress={() => onAddScene(node.arc)}
                        >
                            <Text style={styles.addSceneText}>+ Add Scene</Text>
                        </Pressable>
                    ) : null}

                    {childArcAllowed ? (
                        <Pressable
                            style={styles.addSceneRow}
                            onPress={() => onAddChild(node.arc)}
                        >
                            <Text style={styles.addSceneText}>+ Add Arc</Text>
                        </Pressable>
                    ) : null}

                    {node.children.map((child, index) => (
                        <ArcBranch
                            key={child.arc.id}
                            node={child}
                            depth={depth + 1}
                            isLastSibling={index === node.children.length - 1}
                            selectedArcId={selectedArcId}
                            collapsedArcIds={collapsedArcIds}
                            onSelect={onSelect}
                            onToggleCollapse={onToggleCollapse}
                            onAddChild={onAddChild}
                            onAddSibling={onAddSibling}
                            onAddScene={onAddScene}
                            onDeleteScene={onDeleteScene}
                        />
                    ))}
                </View>
            ) : null}

            {isLastSibling ? (
                <Pressable
                    style={styles.addSiblingRow}
                    onPress={() => onAddSibling(node.arc)}
                >
                    <View style={styles.addSiblingLine} />
                    <View style={styles.addSiblingButton}>
                        <Text style={styles.addSiblingText}>+</Text>
                    </View>
                    <View style={styles.addSiblingLine} />
                </Pressable>
            ) : null}
        </View>
    );
}

export default function WorkbenchScreen() {
    const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const [arcs, setArcs] = useState<Arc[]>([]);
    const [scenes, setScenes] = useState<Scene[]>([]);
    const [selectedArcId, setSelectedArcId] = useState<string | null>(null);
    const [collapsedArcIds, setCollapsedArcIds] = useState<Set<string>>(new Set());

    const [firstTitle, setFirstTitle] = useState("");
    const [firstDescription, setFirstDescription] = useState("");
    const [title, setTitle] = useState("");
    const [description, setDescription] = useState("");
    const [narrative, setNarrative] = useState("");
    const [sceneTitle, setSceneTitle] = useState("");
    const [sceneBody, setSceneBody] = useState("");
    const [sceneArc, setSceneArc] = useState<Arc | null>(null);
    const [childParentArc, setChildParentArc] = useState<Arc | null>(null);
    const [childTitle, setChildTitle] = useState("");
    const [childDescription, setChildDescription] = useState("");
    const [siblingArc, setSiblingArc] = useState<Arc | null>(null);
    const [siblingTitle, setSiblingTitle] = useState("");
    const [siblingDescription, setSiblingDescription] = useState("");
    const [addAboveArc, setAddAboveArc] = useState<Arc | null>(null);
    const [aboveTitle, setAboveTitle] = useState("");
    const [aboveDescription, setAboveDescription] = useState("");
    const [deleteTarget, setDeleteTarget] = useState<DeleteTarget | null>(null);

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [success, setSuccess] = useState<string | null>(null);

    const tree = useMemo(() => buildTree(arcs, scenes), [arcs, scenes]);
    const selectedArc = findArc(arcs, selectedArcId);
    const arcAboveAllowed = selectedArc ? canAddArcAbove(selectedArc) : false;

    const load = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const [nextArcs, nextScenes] = await Promise.all([listAllArcs(), listAllScenes()]);
            setArcs(nextArcs);
            setScenes(nextScenes);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Could not load the workbench.");
        } finally {
            setLoading(false);
        }
    }, []);

    useFocusEffect(
        useCallback(() => {
            load();
        }, [load]),
    );

    function fillArcForm(arc: Arc) {
        setSelectedArcId(arc.id);
        setTitle(arc.title);
        setDescription(arc.description ?? "");
        setNarrative(arc.narrative ?? "");
        setSceneTitle("");
        setSceneBody("");
    }

    function closeArcDetails() {
        if (saving) return;
        resetWorkbenchSurface();
    }

    function resetWorkbenchSurface() {
        setSelectedArcId(null);
        setTitle("");
        setDescription("");
        setNarrative("");
        setSceneTitle("");
        setSceneBody("");
        setSceneArc(null);
        setChildParentArc(null);
        setChildTitle("");
        setChildDescription("");
        setSiblingArc(null);
        setSiblingTitle("");
        setSiblingDescription("");
        setAddAboveArc(null);
        setAboveTitle("");
        setAboveDescription("");
        setDeleteTarget(null);
    }

    function showSuccess(message: string) {
        setSuccess(message);
        if (toastTimerRef.current) {
            clearTimeout(toastTimerRef.current);
        }
        toastTimerRef.current = setTimeout(() => {
            setSuccess(null);
        }, 2400);
    }

    function selectArc(arc: Arc) {
        if (selectedArcId === arc.id) {
            closeArcDetails();
            return;
        }

        fillArcForm(arc);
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

    function openAddAboveModalFromDetails() {
        if (!selectedArc || !canAddArcAbove(selectedArc)) return;
        setAddAboveArc(selectedArc);
        setSelectedArcId(null);
        setAboveTitle("");
        setAboveDescription("");
        setTitle("");
        setDescription("");
        setNarrative("");
        setSceneTitle("");
        setSceneBody("");
        setError(null);
    }

    function openSiblingModal(arc: Arc) {
        setSiblingArc(arc);
        setSiblingTitle("");
        setSiblingDescription("");
        setError(null);
    }

    function openChildModal(arc: Arc) {
        setChildParentArc(arc);
        setChildTitle("");
        setChildDescription("");
        setError(null);
    }

    function openSceneModal(arc: Arc) {
        setSceneArc(arc);
        setSceneTitle("");
        setSceneBody("");
        setError(null);
    }

    function closeSceneModal() {
        if (saving) return;
        setSceneArc(null);
        setSceneTitle("");
        setSceneBody("");
    }

    function closeChildModal() {
        if (saving) return;
        setChildParentArc(null);
        setChildTitle("");
        setChildDescription("");
    }

    function closeAddAboveModal() {
        if (saving) return;
        setAddAboveArc(null);
        setAboveTitle("");
        setAboveDescription("");
    }

    function closeSiblingModal() {
        if (saving) return;
        setSiblingArc(null);
        setSiblingTitle("");
        setSiblingDescription("");
    }

    function closeDeleteModal() {
        if (saving) return;
        setDeleteTarget(null);
    }

    async function beginFirstArc() {
        if (!firstTitle.trim() || saving) return;

        setSaving(true);
        setError(null);
        try {
            const arc = await createArc({
                userId: DEV_USER_ID,
                parentArcId: null,
                title: firstTitle,
                description: firstDescription,
            });
            setFirstTitle("");
            setFirstDescription("");
            await load();
            resetWorkbenchSurface();
            showSuccess(`Arc "${arc.title}" created.`);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Could not begin the arc.");
        } finally {
            setSaving(false);
        }
    }

    async function saveSelectedArc() {
        if (!selectedArc || !title.trim() || saving) return;

        setSaving(true);
        setError(null);
        try {
            const saved = await updateArc(selectedArc.id, {
                title,
                description,
                narrative,
            });
            await load();
            resetWorkbenchSurface();
            showSuccess(`Arc "${saved.title}" saved.`);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Could not save the arc.");
        } finally {
            setSaving(false);
        }
    }

    async function addArcAboveFromDetails() {
        if (!addAboveArc || !aboveTitle.trim() || saving) return;

        setSaving(true);
        setError(null);
        try {
            const added = await addArcAbove(addAboveArc.id, {
                userId: DEV_USER_ID,
                title: aboveTitle,
                description: aboveDescription,
            });
            await load();
            resetWorkbenchSurface();
            showSuccess(`Arc "${added.title}" added above.`);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Could not add the arc above.");
        } finally {
            setSaving(false);
        }
    }

    async function addSiblingFromTree() {
        if (!siblingArc || !siblingTitle.trim() || saving) return;

        setSaving(true);
        setError(null);
        try {
            const added = await addSiblingArc(siblingArc.id, {
                userId: DEV_USER_ID,
                title: siblingTitle,
                description: siblingDescription,
            });
            await load();
            resetWorkbenchSurface();
            showSuccess(`Arc "${added.title}" created.`);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Could not add the arc.");
        } finally {
            setSaving(false);
        }
    }

    async function addChildFromTree() {
        if (!childParentArc || !childTitle.trim() || saving) return;

        setSaving(true);
        setError(null);
        try {
            const added = await createArc({
                userId: DEV_USER_ID,
                parentArcId: childParentArc.id,
                title: childTitle,
                description: childDescription,
            });
            await load();
            resetWorkbenchSurface();
            showSuccess(`Arc "${added.title}" created.`);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Could not add the arc.");
        } finally {
            setSaving(false);
        }
    }

    async function addScene() {
        if (!sceneArc || !sceneTitle.trim() || saving) return;

        setSaving(true);
        setError(null);
        try {
            const scene = await createScene({
                userId: DEV_USER_ID,
                arcId: sceneArc.id,
                title: sceneTitle,
                body: sceneBody,
            });
            await load();
            resetWorkbenchSurface();
            showSuccess(`Scene "${scene.title}" created.`);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Could not add the scene.");
        } finally {
            setSaving(false);
        }
    }

    function confirmDeleteLayer() {
        if (!selectedArc || saving) return;
        if (selectedArc.scale === 0) {
            setError("The event arc layer cannot be removed yet.");
            return;
        }

        setDeleteTarget({ type: "layer", arc: selectedArc });
        setSelectedArcId(null);
        setTitle("");
        setDescription("");
        setNarrative("");
        setSceneTitle("");
        setSceneBody("");
    }

    function confirmDeleteScene(scene: Scene) {
        if (saving) return;

        setDeleteTarget({ type: "scene", scene });
    }

    async function performDelete() {
        if (!deleteTarget || saving) return;

        setSaving(true);
        setError(null);
        try {
            if (deleteTarget.type === "layer") {
                const deleted = await deleteArcLayer(deleteTarget.arc.id);
                await load();
                resetWorkbenchSurface();
                showSuccess(`Scale ${deleteTarget.arc.scale} layer deleted (${deleted.length} arcs).`);
            } else {
                await deleteScene(deleteTarget.scene.id, deleteTarget.scene.arcId);
                await load();
                resetWorkbenchSurface();
                showSuccess(`Scene "${deleteTarget.scene.title}" deleted.`);
            }
        } catch (err) {
            setError(err instanceof Error ? err.message : "Could not delete this item.");
        } finally {
            setSaving(false);
        }
    }

    return (
        <View style={styles.screen}>
            <ScrollView
                contentContainerStyle={styles.container}
                contentInsetAdjustmentBehavior="automatic"
                keyboardShouldPersistTaps="handled"
            >
                <View style={styles.header}>
                    <Text style={styles.eyebrow}>Arc Composer</Text>
                    <Text style={styles.subtitle}>
                        Build the myth as stacked arcs, then nest scenes inside the event layer.
                    </Text>
                </View>

                {loading ? <ActivityIndicator /> : null}
                {error ? <Text style={styles.error}>{error}</Text> : null}

                {!loading && arcs.length === 0 ? (
                    <View style={styles.form}>
                        <Text style={styles.formTitle}>Begin the first arc</Text>
                        <TextInput
                            style={styles.input}
                            value={firstTitle}
                            onChangeText={setFirstTitle}
                            placeholder="Chapter One"
                            placeholderTextColor="#9ca3af"
                        />
                        <TextInput
                            style={[styles.input, styles.multiline]}
                            value={firstDescription}
                            onChangeText={setFirstDescription}
                            placeholder="What this arc holds"
                            placeholderTextColor="#9ca3af"
                            multiline
                        />
                        <Pressable
                            style={[styles.button, (!firstTitle.trim() || saving) && styles.buttonDisabled]}
                            onPress={beginFirstArc}
                            disabled={!firstTitle.trim() || saving}
                        >
                            <Text style={styles.buttonText}>{saving ? "Beginning..." : "Begin Arc"}</Text>
                        </Pressable>
                    </View>
                ) : null}

                {arcs.length > 0 ? (
                    <View style={styles.composer}>
                        <View style={styles.treePanel}>
                            <Text style={styles.sectionTitle}>Structure</Text>
                            {tree.map((node, index) => (
                                <ArcBranch
                                    key={node.arc.id}
                                    node={node}
                                    depth={0}
                                    isLastSibling={index === tree.length - 1}
                                    selectedArcId={selectedArcId}
                                    collapsedArcIds={collapsedArcIds}
                                    onSelect={selectArc}
                                    onToggleCollapse={toggleCollapse}
                                    onAddChild={openChildModal}
                                    onAddSibling={openSiblingModal}
                                    onAddScene={openSceneModal}
                                    onDeleteScene={confirmDeleteScene}
                                />
                            ))}
                        </View>
                    </View>
                ) : null}
            </ScrollView>

            {success ? (
                <View
                    style={styles.successToast}
                    pointerEvents="none"
                >
                    <Text style={styles.successText}>{success}</Text>
                </View>
            ) : null}

            <Modal
                transparent
                animationType="fade"
                visible={Boolean(selectedArc)}
                onRequestClose={closeArcDetails}
            >
                <Pressable
                    style={styles.modalBackdrop}
                    onPress={closeArcDetails}
                >
                    <Pressable
                        style={styles.modalCard}
                        onPress={(event) => event.stopPropagation()}
                    >
                        <ScrollView
                            contentContainerStyle={styles.modalContent}
                            keyboardShouldPersistTaps="handled"
                        >
                            <Text style={styles.modalTitle}>Arc Details</Text>
                            <Text style={styles.modalSubtitle}>{selectedArc?.title}</Text>
                            <TextInput
                                style={styles.input}
                                value={title}
                                onChangeText={setTitle}
                                placeholder="Arc title"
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
                                onPress={saveSelectedArc}
                                disabled={!title.trim() || saving}
                            >
                                <Text style={styles.buttonText}>{saving ? "Saving..." : "Save Arc"}</Text>
                            </Pressable>
                            {arcAboveAllowed ? (
                                <Pressable
                                    style={styles.secondaryButton}
                                    onPress={openAddAboveModalFromDetails}
                                >
                                    <Text style={styles.secondaryButtonText}>Add Arc Above</Text>
                                </Pressable>
                            ) : null}
                            {selectedArc && selectedArc.scale > 0 ? (
                                <Pressable
                                    style={styles.deleteButton}
                                    onPress={confirmDeleteLayer}
                                    disabled={saving}
                                >
                                    <Text style={styles.deleteButtonText}>Delete Layer</Text>
                                </Pressable>
                            ) : null}
                        </ScrollView>
                    </Pressable>
                </Pressable>
            </Modal>

            <Modal
                transparent
                animationType="fade"
                visible={Boolean(sceneArc)}
                onRequestClose={closeSceneModal}
            >
                <Pressable
                    style={styles.modalBackdrop}
                    onPress={closeSceneModal}
                >
                    <Pressable
                        style={styles.modalCard}
                        onPress={(event) => event.stopPropagation()}
                    >
                        <Text style={styles.modalTitle}>Add Scene</Text>
                        <Text style={styles.modalSubtitle}>
                            Add lived material inside {sceneArc?.title ?? "this arc"}.
                        </Text>
                        <TextInput
                            style={styles.input}
                            value={sceneTitle}
                            onChangeText={setSceneTitle}
                            placeholder="Scene title"
                            placeholderTextColor="#9ca3af"
                            autoFocus
                        />
                        <TextInput
                            style={[styles.input, styles.multiline]}
                            value={sceneBody}
                            onChangeText={setSceneBody}
                            placeholder="Scene body"
                            placeholderTextColor="#9ca3af"
                            multiline
                        />
                        <View style={styles.modalActions}>
                            <Pressable
                                style={styles.cancelButton}
                                onPress={closeSceneModal}
                            >
                                <Text style={styles.cancelText}>Cancel</Text>
                            </Pressable>
                            <Pressable
                                style={[styles.modalButton, (!sceneTitle.trim() || saving) && styles.buttonDisabled]}
                                onPress={addScene}
                                disabled={!sceneTitle.trim() || saving}
                            >
                                <Text style={styles.buttonText}>{saving ? "Creating..." : "Create"}</Text>
                            </Pressable>
                        </View>
                    </Pressable>
                </Pressable>
            </Modal>

            <Modal
                transparent
                animationType="fade"
                visible={Boolean(siblingArc)}
                onRequestClose={closeSiblingModal}
            >
                <Pressable
                    style={styles.modalBackdrop}
                    onPress={closeSiblingModal}
                >
                    <Pressable
                        style={styles.modalCard}
                        onPress={(event) => event.stopPropagation()}
                    >
                        <Text style={styles.modalTitle}>Add Arc</Text>
                        <Text style={styles.modalSubtitle}>
                            Add another scale {siblingArc?.scale ?? 0} arc alongside {siblingArc?.title ?? "this arc"}.
                        </Text>
                        <TextInput
                            style={styles.input}
                            value={siblingTitle}
                            onChangeText={setSiblingTitle}
                            placeholder="Arc title"
                            placeholderTextColor="#9ca3af"
                            autoFocus
                        />
                        <TextInput
                            style={[styles.input, styles.multiline]}
                            value={siblingDescription}
                            onChangeText={setSiblingDescription}
                            placeholder="What this arc holds"
                            placeholderTextColor="#9ca3af"
                            multiline
                        />
                        <View style={styles.modalActions}>
                            <Pressable
                                style={styles.cancelButton}
                                onPress={closeSiblingModal}
                            >
                                <Text style={styles.cancelText}>Cancel</Text>
                            </Pressable>
                            <Pressable
                                style={[styles.modalButton, (!siblingTitle.trim() || saving) && styles.buttonDisabled]}
                                onPress={addSiblingFromTree}
                                disabled={!siblingTitle.trim() || saving}
                            >
                                <Text style={styles.buttonText}>{saving ? "Creating..." : "Create"}</Text>
                            </Pressable>
                        </View>
                    </Pressable>
                </Pressable>
            </Modal>

            <Modal
                transparent
                animationType="fade"
                visible={Boolean(childParentArc)}
                onRequestClose={closeChildModal}
            >
                <Pressable
                    style={styles.modalBackdrop}
                    onPress={closeChildModal}
                >
                    <Pressable
                        style={styles.modalCard}
                        onPress={(event) => event.stopPropagation()}
                    >
                        <Text style={styles.modalTitle}>Add Arc</Text>
                        <Text style={styles.modalSubtitle}>
                            Add a scale {(childParentArc?.scale ?? 1) - 1} arc inside {childParentArc?.title ?? "this arc"}.
                        </Text>
                        <TextInput
                            style={styles.input}
                            value={childTitle}
                            onChangeText={setChildTitle}
                            placeholder="Arc title"
                            placeholderTextColor="#9ca3af"
                            autoFocus
                        />
                        <TextInput
                            style={[styles.input, styles.multiline]}
                            value={childDescription}
                            onChangeText={setChildDescription}
                            placeholder="What this arc holds"
                            placeholderTextColor="#9ca3af"
                            multiline
                        />
                        <View style={styles.modalActions}>
                            <Pressable
                                style={styles.cancelButton}
                                onPress={closeChildModal}
                            >
                                <Text style={styles.cancelText}>Cancel</Text>
                            </Pressable>
                            <Pressable
                                style={[styles.modalButton, (!childTitle.trim() || saving) && styles.buttonDisabled]}
                                onPress={addChildFromTree}
                                disabled={!childTitle.trim() || saving}
                            >
                                <Text style={styles.buttonText}>{saving ? "Creating..." : "Create"}</Text>
                            </Pressable>
                        </View>
                    </Pressable>
                </Pressable>
            </Modal>

            <Modal
                transparent
                animationType="fade"
                visible={Boolean(addAboveArc)}
                onRequestClose={closeAddAboveModal}
            >
                <Pressable
                    style={styles.modalBackdrop}
                    onPress={closeAddAboveModal}
                >
                    <Pressable
                        style={styles.modalCard}
                        onPress={(event) => event.stopPropagation()}
                    >
                        <Text style={styles.modalTitle}>Add Arc Above</Text>
                        <Text style={styles.modalSubtitle}>
                            Add a new container above {addAboveArc?.title ?? "this arc"}.
                        </Text>
                        <TextInput
                            style={styles.input}
                            value={aboveTitle}
                            onChangeText={setAboveTitle}
                            placeholder="Season One"
                            placeholderTextColor="#9ca3af"
                            autoFocus
                        />
                        <TextInput
                            style={[styles.input, styles.multiline]}
                            value={aboveDescription}
                            onChangeText={setAboveDescription}
                            placeholder="What this arc gathers"
                            placeholderTextColor="#9ca3af"
                            multiline
                        />
                        <View style={styles.modalActions}>
                            <Pressable
                                style={styles.cancelButton}
                                onPress={closeAddAboveModal}
                            >
                                <Text style={styles.cancelText}>Cancel</Text>
                            </Pressable>
                            <Pressable
                                style={[styles.modalButton, (!aboveTitle.trim() || saving) && styles.buttonDisabled]}
                                onPress={addArcAboveFromDetails}
                                disabled={!aboveTitle.trim() || saving}
                            >
                                <Text style={styles.buttonText}>{saving ? "Creating..." : "Create"}</Text>
                            </Pressable>
                        </View>
                    </Pressable>
                </Pressable>
            </Modal>

            <Modal
                transparent
                animationType="fade"
                visible={Boolean(deleteTarget)}
                onRequestClose={closeDeleteModal}
            >
                <Pressable
                    style={styles.modalBackdrop}
                    onPress={closeDeleteModal}
                >
                    <Pressable
                        style={styles.modalCard}
                        onPress={(event) => event.stopPropagation()}
                    >
                        <Text style={styles.modalTitle}>
                            Delete {deleteTarget?.type === "layer" ? "Layer" : "Scene"}
                        </Text>
                        <Text style={styles.modalSubtitle}>
                            {deleteTarget?.type === "layer"
                                ? `This removes every scale ${deleteTarget.arc.scale} arc alongside "${deleteTarget.arc.title}" and lifts their child arcs up one level.`
                                : `This will delete "${deleteTarget?.scene.title}".`}
                        </Text>
                        <View style={styles.modalActions}>
                            <Pressable
                                style={styles.cancelButton}
                                onPress={closeDeleteModal}
                            >
                                <Text style={styles.cancelText}>Cancel</Text>
                            </Pressable>
                            <Pressable
                                style={[styles.dangerModalButton, saving && styles.buttonDisabled]}
                                onPress={performDelete}
                                disabled={saving}
                            >
                                <Text style={styles.buttonText}>{saving ? "Deleting..." : "Delete"}</Text>
                            </Pressable>
                        </View>
                    </Pressable>
                </Pressable>
            </Modal>
        </View>
    );
}

const styles = StyleSheet.create({
    screen: {
        backgroundColor: "#f8fafc",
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
        color: "#0f172a",
        fontSize: 28,
        fontWeight: "800",
    },
    subtitle: {
        color: "#475569",
        fontSize: 15,
        lineHeight: 21,
    },
    composer: {
        gap: 14,
    },
    treePanel: {
        gap: 10,
    },
    form: {
        backgroundColor: "#ffffff",
        borderColor: "#d9dde5",
        borderRadius: 10,
        borderWidth: 1,
        gap: 10,
        padding: 14,
    },
    formTitle: {
        color: "#111827",
        fontSize: 17,
        fontWeight: "800",
    },
    sectionTitle: {
        color: "#334155",
        fontSize: 14,
        fontWeight: "800",
        textTransform: "uppercase",
    },
    branch: {
        gap: 8,
    },
    branchContents: {
        gap: 8,
    },
    arcLine: {
        alignItems: "stretch",
        backgroundColor: "#ffffff",
        borderColor: "#d9dde5",
        borderRadius: 8,
        borderWidth: 1,
        flexDirection: "row",
        gap: 10,
        minHeight: 52,
        overflow: "hidden",
    },
    arcLineSelected: {
        borderColor: "#111827",
    },
    arcRail: {
        backgroundColor: "#64748b",
        width: 8,
    },
    arcRailSelected: {
        backgroundColor: "#111827",
    },
    arcText: {
        alignSelf: "center",
        gap: 2,
        justifyContent: "center",
        paddingVertical: 10,
        paddingRight: 12,
    },
    arcTitle: {
        color: "#111827",
        fontSize: 16,
        fontWeight: "800",
    },
    arcTitleSelected: {
        color: "#000000",
    },
    arcDescription: {
        color: "#64748b",
        fontSize: 13,
        lineHeight: 18,
    },
    sceneCard: {
        backgroundColor: "#f1f5f9",
        borderColor: "#dbe3ee",
        borderRadius: 8,
        borderWidth: 1,
        gap: 4,
        marginLeft: 24,
        padding: 10,
    },
    sceneHeader: {
        alignItems: "center",
        flexDirection: "row",
        gap: 10,
        justifyContent: "space-between",
    },
    addSiblingRow: {
        alignItems: "center",
        flexDirection: "row",
        gap: 8,
        minHeight: 28,
        paddingVertical: 2,
    },
    addSiblingLine: {
        backgroundColor: "#cbd5e1",
        flex: 1,
        height: 1,
    },
    addSiblingButton: {
        alignItems: "center",
        backgroundColor: "#ffffff",
        borderColor: "#cbd5e1",
        borderRadius: 14,
        borderWidth: 1,
        height: 28,
        justifyContent: "center",
        width: 28,
    },
    addSiblingText: {
        color: "#334155",
        fontSize: 20,
        fontWeight: "700",
        lineHeight: 22,
    },
    sceneTitle: {
        color: "#334155",
        fontSize: 14,
        fontWeight: "800",
    },
    sceneBody: {
        color: "#64748b",
        fontSize: 13,
        lineHeight: 18,
    },
    deleteText: {
        color: "#b91c1c",
        fontSize: 12,
        fontWeight: "800",
    },
    addSceneRow: {
        alignItems: "center",
        borderColor: "#cbd5e1",
        borderRadius: 8,
        borderStyle: "dashed",
        borderWidth: 1,
        marginLeft: 24,
        paddingVertical: 10,
    },
    addSceneText: {
        color: "#334155",
        fontSize: 14,
        fontWeight: "800",
    },
    input: {
        borderColor: "#d1d5db",
        borderRadius: 8,
        borderWidth: 1,
        color: "#111827",
        fontSize: 15,
        padding: 12,
    },
    multiline: {
        minHeight: 72,
        textAlignVertical: "top",
    },
    narrative: {
        minHeight: 120,
        textAlignVertical: "top",
    },
    button: {
        alignItems: "center",
        backgroundColor: "#111827",
        borderRadius: 8,
        paddingVertical: 12,
    },
    buttonDisabled: {
        backgroundColor: "#9ca3af",
    },
    buttonText: {
        color: "#ffffff",
        fontSize: 15,
        fontWeight: "700",
    },
    actionBlock: {
        borderTopColor: "#e5e7eb",
        borderTopWidth: 1,
        gap: 8,
        paddingTop: 12,
    },
    actionTitle: {
        color: "#111827",
        fontSize: 15,
        fontWeight: "800",
    },
    helper: {
        color: "#64748b",
        fontSize: 13,
        lineHeight: 18,
    },
    secondaryButton: {
        alignItems: "center",
        borderColor: "#111827",
        borderRadius: 8,
        borderWidth: 1,
        paddingVertical: 11,
    },
    secondaryButtonDisabled: {
        borderColor: "#cbd5e1",
    },
    secondaryButtonText: {
        color: "#111827",
        fontSize: 14,
        fontWeight: "800",
    },
    deleteButton: {
        alignItems: "center",
        borderColor: "#fecaca",
        borderRadius: 8,
        borderWidth: 1,
        paddingVertical: 11,
    },
    deleteButtonText: {
        color: "#b91c1c",
        fontSize: 14,
        fontWeight: "800",
    },
    empty: {
        color: "#64748b",
        fontSize: 15,
        lineHeight: 21,
    },
    error: {
        color: "#b91c1c",
        fontSize: 14,
    },
    successToast: {
        alignSelf: "center",
        backgroundColor: "#dcfce7",
        borderColor: "#86efac",
        borderRadius: 10,
        borderWidth: 1,
        bottom: 10,
        left: 20,
        position: "absolute",
        right: 20,
        paddingHorizontal: 12,
        paddingVertical: 10,
    },
    successText: {
        color: "#166534",
        fontSize: 14,
        fontWeight: "800",
    },
    modalBackdrop: {
        alignItems: "center",
        backgroundColor: "rgba(15, 23, 42, 0.42)",
        flex: 1,
        justifyContent: "center",
        padding: 24,
    },
    modalCard: {
        backgroundColor: "#ffffff",
        borderRadius: 14,
        gap: 12,
        maxHeight: "82%",
        maxWidth: 420,
        padding: 16,
        width: "100%",
    },
    modalContent: {
        gap: 12,
    },
    modalTitle: {
        color: "#111827",
        fontSize: 22,
        fontWeight: "800",
    },
    modalSubtitle: {
        color: "#64748b",
        fontSize: 14,
        lineHeight: 20,
    },
    modalActions: {
        flexDirection: "row",
        gap: 10,
    },
    cancelButton: {
        alignItems: "center",
        borderColor: "#cbd5e1",
        borderRadius: 8,
        borderWidth: 1,
        flex: 1,
        paddingVertical: 12,
    },
    cancelText: {
        color: "#334155",
        fontSize: 15,
        fontWeight: "800",
    },
    modalButton: {
        alignItems: "center",
        backgroundColor: "#111827",
        borderRadius: 8,
        flex: 1,
        paddingVertical: 12,
    },
    dangerModalButton: {
        alignItems: "center",
        backgroundColor: "#b91c1c",
        borderRadius: 8,
        flex: 1,
        paddingVertical: 12,
    },
});
