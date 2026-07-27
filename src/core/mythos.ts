export type CanonMode = 'empty' | 'arcs' | 'scenes';
export type ArcScale = 0 | 1 | 2 | 3;

export const MAX_ARC_SCALE: ArcScale = 3;

export type Arc = {
  id: string;
  userId: string;
  parentArcId: string | null;
  title: string;
  description?: string | null;
  scale: ArcScale;
  canonMode: CanonMode;
  sortOrder: number;
  startDate?: string | null;
  endDate?: string | null;
  narrative?: string | null;
  createdAt: string;
  updatedAt: string;
};

export type Scene = {
  id: string;
  userId: string;
  arcId: string;
  title: string;
  body?: string | null;
  sortOrder: number;
  occurredAt?: string | null;
  createdAt: string;
  updatedAt: string;
};

export type CreateArcInput = {
  userId: string;
  parentArcId: string | null;
  title: string;
  description?: string | null;
  startDate?: string | null;
  endDate?: string | null;
  narrative?: string | null;
};

export type UpdateArcInput = {
  title: string;
  description?: string | null;
  startDate?: string | null;
  endDate?: string | null;
  narrative?: string | null;
};

export type CreateSceneInput = {
  userId: string;
  arcId: string;
  title: string;
  body?: string | null;
  occurredAt?: string | null;
};

export type UpdateSceneInput = {
  title: string;
  body?: string | null;
  occurredAt?: string | null;
};

export function canAddChildArc(arc: Arc) {
  return arc.scale > 0 && (arc.canonMode === 'empty' || arc.canonMode === 'arcs');
}

export function canAddArcAbove(arc: Arc) {
  return arc.scale < MAX_ARC_SCALE;
}

export function canAddScene(arc: Arc) {
  return arc.scale === 0 && (arc.canonMode === 'empty' || arc.canonMode === 'scenes');
}

export function cleanOptional(value: string | null | undefined) {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
}
