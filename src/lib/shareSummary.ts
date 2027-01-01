import { prisma } from '@/lib/prisma';

export interface PublicShareSummary {
  slug: string;
  title: string;
  description: string;
  flowchartType: string;
  category: string | null;
  nodeCount: number;
  edgeCount: number;
  ownerName: string | null;
}

type SceneData = {
  nodes?: unknown[];
  edges?: unknown[];
  ownerName?: string;
};

/** Read the public fields of a shared simulation for page metadata and link previews. */
export async function getPublicShareSummary(slug: string): Promise<PublicShareSummary | null> {
  if (!slug) return null;
  const row = await prisma.simulation.findFirst({
    where: { shareSlug: slug, isPublic: true },
    select: {
      shareSlug: true,
      title: true,
      description: true,
      flowchartType: true,
      category: true,
      data: true,
      owner: { select: { name: true } },
    },
  });
  if (!row || !row.shareSlug) return null;

  const data = (row.data && typeof row.data === 'object' ? row.data : {}) as SceneData;
  const title = row.title?.trim() || 'Untitled Flowchart';
  const flowchartType = row.flowchartType || 'process';
  return {
    slug: row.shareSlug,
    title,
    description:
      row.description?.trim() ||
      `Explore this ${flowchartType} flow step by step on Janut Simulator.`,
    flowchartType,
    category: row.category,
    nodeCount: Array.isArray(data.nodes) ? data.nodes.length : 0,
    edgeCount: Array.isArray(data.edges) ? data.edges.length : 0,
    ownerName: row.owner?.name ?? data.ownerName ?? null,
  };
}

export function shareUrl(slug: string, origin = ''): string {
  return `${origin}/s/${encodeURIComponent(slug)}`;
}
