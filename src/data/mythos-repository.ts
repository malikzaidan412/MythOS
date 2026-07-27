import {
  Arc,
  CreateArcInput,
  CreateSceneInput,
  Scene,
  UpdateArcInput,
  UpdateSceneInput,
  canAddArcAbove,
  canAddChildArc,
  canAddScene,
  cleanOptional,
} from '@/core/mythos';
import { supabase } from '@/lib/supabase';

type DbArc = {
  id: string;
  user_id: string;
  parent_arc_id: string | null;
  title: string;
  description: string | null;
  scale: Arc['scale'];
  canon_mode: Arc['canonMode'];
  sort_order: number;
  start_date: string | null;
  end_date: string | null;
  narrative: string | null;
  created_at: string;
  updated_at: string;
};

type DbScene = {
  id: string;
  user_id: string;
  arc_id: string;
  title: string;
  body: string | null;
  sort_order: number;
  occurred_at: string | null;
  created_at: string;
  updated_at: string;
};

function mapArc(row: DbArc): Arc {
  return {
    id: row.id,
    userId: row.user_id,
    parentArcId: row.parent_arc_id,
    title: row.title,
    description: row.description,
    scale: row.scale,
    canonMode: row.canon_mode,
    sortOrder: row.sort_order,
    startDate: row.start_date,
    endDate: row.end_date,
    narrative: row.narrative,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapScene(row: DbScene): Scene {
  return {
    id: row.id,
    userId: row.user_id,
    arcId: row.arc_id,
    title: row.title,
    body: row.body,
    sortOrder: row.sort_order,
    occurredAt: row.occurred_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function throwIfError(error: { message: string } | null) {
  if (error) {
    throw new Error(error.message);
  }
}

async function nextArcSortOrder(parentArcId: string | null) {
  let query = supabase.from('arcs').select('sort_order');
  query = parentArcId ? query.eq('parent_arc_id', parentArcId) : query.is('parent_arc_id', null);

  const { data, error } = await query;
  throwIfError(error);

  return Math.max(-1, ...(data ?? []).map((row) => row.sort_order ?? 0)) + 1;
}

async function nextSceneSortOrder(arcId: string) {
  const { data, error } = await supabase.from('scenes').select('sort_order').eq('arc_id', arcId);
  throwIfError(error);

  return Math.max(-1, ...(data ?? []).map((row) => row.sort_order ?? 0)) + 1;
}

export async function listRootArcs() {
  const { data, error } = await supabase
    .from('arcs')
    .select('*')
    .is('parent_arc_id', null)
    .order('sort_order', { ascending: true })
    .order('created_at', { ascending: true });

  throwIfError(error);
  return ((data ?? []) as DbArc[]).map(mapArc);
}

export async function listAllArcs() {
  const { data, error } = await supabase
    .from('arcs')
    .select('*')
    .order('sort_order', { ascending: true })
    .order('created_at', { ascending: true });

  throwIfError(error);
  return ((data ?? []) as DbArc[]).map(mapArc);
}

export async function listAllScenes() {
  const { data, error } = await supabase
    .from('scenes')
    .select('*')
    .order('sort_order', { ascending: true })
    .order('created_at', { ascending: true });

  throwIfError(error);
  return ((data ?? []) as DbScene[]).map(mapScene);
}

export async function getArc(id: string) {
  const { data, error } = await supabase.from('arcs').select('*').eq('id', id).single();
  throwIfError(error);
  return mapArc(data as DbArc);
}

export async function listChildArcs(parentArcId: string) {
  const { data, error } = await supabase
    .from('arcs')
    .select('*')
    .eq('parent_arc_id', parentArcId)
    .order('sort_order', { ascending: true })
    .order('created_at', { ascending: true });

  throwIfError(error);
  return ((data ?? []) as DbArc[]).map(mapArc);
}

export async function listScenes(arcId: string) {
  const { data, error } = await supabase
    .from('scenes')
    .select('*')
    .eq('arc_id', arcId)
    .order('sort_order', { ascending: true })
    .order('created_at', { ascending: true });

  throwIfError(error);
  return ((data ?? []) as DbScene[]).map(mapScene);
}

export async function createArc(input: CreateArcInput) {
  let scale: Arc['scale'] = 0;

  if (input.parentArcId) {
    const parent = await getArc(input.parentArcId);
    if (!canAddChildArc(parent)) {
      throw new Error('This arc already contains scenes, so its canon cannot also contain child arcs.');
    }
    scale = (parent.scale - 1) as Arc['scale'];
  }

  const sortOrder = await nextArcSortOrder(input.parentArcId);
  const { data, error } = await supabase
    .from('arcs')
    .insert({
      user_id: input.userId,
      parent_arc_id: input.parentArcId,
      title: input.title.trim(),
      description: cleanOptional(input.description),
      scale,
      canon_mode: 'empty',
      sort_order: sortOrder,
      start_date: cleanOptional(input.startDate),
      end_date: cleanOptional(input.endDate),
      narrative: cleanOptional(input.narrative),
    })
    .select('*')
    .single();

  throwIfError(error);

  if (input.parentArcId) {
    const { error: parentError } = await supabase
      .from('arcs')
      .update({ canon_mode: 'arcs' })
      .eq('id', input.parentArcId);
    throwIfError(parentError);
  }

  return mapArc(data as DbArc);
}

export async function addArcAbove(childArcId: string, input: Omit<CreateArcInput, 'parentArcId'>) {
  const child = await getArc(childArcId);
  if (!canAddArcAbove(child)) {
    throw new Error('This arc is already at the largest supported scale.');
  }

  const scale = (child.scale + 1) as Arc['scale'];

  const { data, error } = await supabase
    .from('arcs')
    .insert({
      user_id: input.userId,
      parent_arc_id: child.parentArcId,
      title: input.title.trim(),
      description: cleanOptional(input.description),
      scale,
      canon_mode: 'arcs',
      sort_order: child.sortOrder,
      start_date: cleanOptional(input.startDate),
      end_date: cleanOptional(input.endDate),
      narrative: cleanOptional(input.narrative),
    })
    .select('*')
    .single();

  throwIfError(error);
  const inserted = mapArc(data as DbArc);

  const { error: moveError } = await supabase
    .from('arcs')
    .update({ parent_arc_id: inserted.id, sort_order: 0 })
    .eq('id', childArcId);
  throwIfError(moveError);

  return inserted;
}

export async function addSiblingArc(referenceArcId: string, input: Omit<CreateArcInput, 'parentArcId'>) {
  const reference = await getArc(referenceArcId);
  const sortOrder = await nextArcSortOrder(reference.parentArcId);

  const { data, error } = await supabase
    .from('arcs')
    .insert({
      user_id: input.userId,
      parent_arc_id: reference.parentArcId,
      title: input.title.trim(),
      description: cleanOptional(input.description),
      scale: reference.scale,
      canon_mode: 'empty',
      sort_order: sortOrder,
      start_date: cleanOptional(input.startDate),
      end_date: cleanOptional(input.endDate),
      narrative: cleanOptional(input.narrative),
    })
    .select('*')
    .single();

  throwIfError(error);

  if (reference.parentArcId) {
    const { error: parentError } = await supabase
      .from('arcs')
      .update({ canon_mode: 'arcs' })
      .eq('id', reference.parentArcId);
    throwIfError(parentError);
  }

  return mapArc(data as DbArc);
}

async function listLayerArcs(reference: Arc) {
  let query = supabase
    .from('arcs')
    .select('*')
    .eq('user_id', reference.userId)
    .eq('scale', reference.scale);

  query = reference.parentArcId
    ? query.eq('parent_arc_id', reference.parentArcId)
    : query.is('parent_arc_id', null);

  const { data, error } = await query
    .order('sort_order', { ascending: true })
    .order('created_at', { ascending: true });

  throwIfError(error);
  return ((data ?? []) as DbArc[]).map(mapArc);
}

export async function deleteArcLayer(referenceArcId: string) {
  const reference = await getArc(referenceArcId);
  if (reference.scale === 0) {
    throw new Error('The event arc layer cannot be removed yet.');
  }

  const layerArcs = await listLayerArcs(reference);
  const layerArcIds = layerArcs.map((arc) => arc.id);
  let sortOrder = await nextArcSortOrder(reference.parentArcId);

  for (const layerArc of layerArcs) {
    const children = await listChildArcs(layerArc.id);
    for (const child of children) {
      const { error } = await supabase
        .from('arcs')
        .update({ parent_arc_id: reference.parentArcId, sort_order: sortOrder })
        .eq('id', child.id);
      throwIfError(error);
      sortOrder += 1;
    }
  }

  const { error } = await supabase.from('arcs').delete().in('id', layerArcIds);
  throwIfError(error);

  if (reference.parentArcId) {
    const remainingChildren = await listChildArcs(reference.parentArcId);
    if (remainingChildren.length === 0) {
      const { error: parentError } = await supabase
        .from('arcs')
        .update({ canon_mode: 'empty' })
        .eq('id', reference.parentArcId);
      throwIfError(parentError);
    }
  }

  return layerArcs;
}

export async function updateArc(id: string, input: UpdateArcInput) {
  const { data, error } = await supabase
    .from('arcs')
    .update({
      title: input.title.trim(),
      description: cleanOptional(input.description),
      start_date: cleanOptional(input.startDate),
      end_date: cleanOptional(input.endDate),
      narrative: cleanOptional(input.narrative),
    })
    .eq('id', id)
    .select('*')
    .single();

  throwIfError(error);
  return mapArc(data as DbArc);
}

export async function deleteArc(id: string) {
  const arc = await getArc(id);

  const { error } = await supabase.from('arcs').delete().eq('id', id);
  throwIfError(error);

  if (arc.parentArcId) {
    const remainingChildren = await listChildArcs(arc.parentArcId);
    if (remainingChildren.length === 0) {
      const { error: parentError } = await supabase
        .from('arcs')
        .update({ canon_mode: 'empty' })
        .eq('id', arc.parentArcId);
      throwIfError(parentError);
    }
  }

  return arc;
}

export async function createScene(input: CreateSceneInput) {
  const arc = await getArc(input.arcId);
  if (!canAddScene(arc)) {
    throw new Error('This arc already contains child arcs, so its canon cannot also contain scenes.');
  }

  const sortOrder = await nextSceneSortOrder(input.arcId);
  const { data, error } = await supabase
    .from('scenes')
    .insert({
      user_id: input.userId,
      arc_id: input.arcId,
      title: input.title.trim(),
      body: cleanOptional(input.body),
      sort_order: sortOrder,
      occurred_at: cleanOptional(input.occurredAt),
    })
    .select('*')
    .single();

  throwIfError(error);

  const { error: arcError } = await supabase
    .from('arcs')
    .update({ canon_mode: 'scenes' })
    .eq('id', input.arcId);
  throwIfError(arcError);

  return mapScene(data as DbScene);
}

export async function updateScene(id: string, input: UpdateSceneInput) {
  const { data, error } = await supabase
    .from('scenes')
    .update({
      title: input.title.trim(),
      body: cleanOptional(input.body),
      occurred_at: cleanOptional(input.occurredAt),
    })
    .eq('id', id)
    .select('*')
    .single();

  throwIfError(error);
  return mapScene(data as DbScene);
}

export async function deleteScene(id: string, arcId: string) {
  const { error } = await supabase.from('scenes').delete().eq('id', id);
  throwIfError(error);

  const remainingScenes = await listScenes(arcId);
  if (remainingScenes.length === 0) {
    const { error: arcError } = await supabase
      .from('arcs')
      .update({ canon_mode: 'empty' })
      .eq('id', arcId);
    throwIfError(arcError);
  }
}
