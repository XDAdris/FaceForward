/**
 * Compact, sortable-ish unique id. Not cryptographic — just needs to be
 * unique enough to key check-ins within one device.
 */
export function createId(): string {
  const time = Date.now().toString(36);
  const rand = Math.random().toString(36).slice(2, 8);
  return `${time}-${rand}`;
}
