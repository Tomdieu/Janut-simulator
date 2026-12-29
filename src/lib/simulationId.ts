export function createSimulationId(prefix: string, ownerId?: string): string {
  const ownerSegment = ownerId ? `${ownerId.slice(0, 8)}-` : '';
  return `${prefix}-${ownerSegment}${globalThis.crypto.randomUUID()}`;
}
