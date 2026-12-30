import type { Scene } from '../types/flow';

export interface ForkUser {
  id: string;
  name?: string | null;
}

/** Title for a forked copy. Never adds "(My Fork)" twice. */
export function forkTitle(source: Scene): string {
  const base = (source.title || 'Untitled Flowchart').replace(/ \(My Fork\)$/i, '');
  return `${base} (My Fork)`;
}

/** Build a private, editable copy of a source scene for one user. */
export function createForkedScene(source: Scene, user: ForkUser, newId: string): Scene {
  const copy = JSON.parse(JSON.stringify(source)) as Scene;
  return {
    ...copy,
    id: newId,
    title: forkTitle(source),
    ownerId: user.id,
    ownerName: user.name ?? copy.ownerName,
    isPublicTemplate: false,
    isPublicShare: false,
    shareSlug: undefined,
    category: 'Custom',
    forkedFromId: source.id,
  };
}

/**
 * Find a fork the user already made from this source scene.
 * New forks store the source id. Older forks have no source id, so match them by title.
 */
export function findExistingFork(
  simulations: Scene[],
  userId: string | undefined,
  source: Scene
): Scene | null {
  if (!userId || !source) return null;
  const owned = simulations.filter((sim) => sim.ownerId === userId && sim.id !== source.id);
  const bySource = owned.find((sim) => sim.forkedFromId === source.id);
  if (bySource) return bySource;
  const byTitle = owned.find((sim) => !sim.forkedFromId && sim.title === forkTitle(source));
  return byTitle || null;
}
