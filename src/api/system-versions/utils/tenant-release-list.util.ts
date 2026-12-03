import {
  FALLBACK_RELEASE_MESSAGE,
  filterChangesForModules,
  presentReleaseChange,
  ReleaseChannel,
  ReleasePayload,
  ReleaseScope,
} from './release-notes.util';

export interface TenantVersionChange {
  scope: ReleaseScope;
  message: string;
  module: string | null;
  module_label: string | null;
}

export interface TenantVersionListItem {
  id: string;
  version: string;
  build_id: string | null;
  channel: ReleaseChannel;
  title: string;
  changes: TenantVersionChange[];
  released_at: string;
}

export interface PaginatedTenantReleases {
  data: TenantVersionListItem[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
}

/** Ventana para considerar que el release del servidor salió en el mismo deploy que el de la app. */
const PAIR_WINDOW_MS = 15 * 60_000;

/**
 * deploy:both registra dos releases seguidos (app y servidor). Para el cliente es una sola
 * actualización: el del servidor se une al de la app inmediatamente anterior (se muestra la
 * versión de la app) y se quita el texto genérico si hay cambios reales.
 */
export function mergeDeployPairs(releases: ReleasePayload[]): ReleasePayload[] {
  const time = (release: ReleasePayload) => Date.parse(String(release.releasedAt || '')) || 0;
  const ordered = [...(releases ?? [])].sort((left, right) => time(left) - time(right));
  const result: ReleasePayload[] = [];
  let lastFrontend: { release: ReleasePayload; paired: boolean } | null = null;

  for (const release of ordered) {
    if (release.channel === 'backend' && lastFrontend && !lastFrontend.paired
      && time(release) - time(lastFrontend.release) <= PAIR_WINDOW_MS) {
      const target = lastFrontend.release;
      target.channel = 'full';
      target.changes = [...(target.changes ?? []), ...(release.changes ?? [])];
      lastFrontend.paired = true;
      continue;
    }
    const copy: ReleasePayload = { ...release, changes: [...(release.changes ?? [])] };
    result.push(copy);
    lastFrontend = release.channel === 'frontend' ? { release: copy, paired: false } : null;
  }

  for (const release of result) {
    const real = release.changes.filter((change) => change.message !== FALLBACK_RELEASE_MESSAGE);
    if (real.length) release.changes = real;
  }
  return result;
}

export function listReleasesForTenant(
  releases: ReleasePayload[],
  enabledModuleCodes: Iterable<string>,
): TenantVersionListItem[] {
  const enabled = enabledModuleCodes;
  return mergeDeployPairs(releases)
    .map((release) => ({
      id: String(release.releaseKey || ''),
      version: String(release.version || ''),
      build_id: release.buildId ? String(release.buildId) : null,
      channel: release.channel,
      title: String(release.title || `Versión ${release.version || ''}`),
      changes: filterChangesForModules(release.changes, enabled).map((change) => presentReleaseChange(change)),
      released_at: String(release.releasedAt || ''),
    }))
    .filter((item) => item.id && item.changes.length > 0)
    .sort((left, right) => {
      const byDate = right.released_at.localeCompare(left.released_at);
      if (byDate !== 0) {
        return byDate;
      }
      return right.id.localeCompare(left.id);
    });
}

export function paginateTenantReleases(
  items: TenantVersionListItem[],
  pageInput?: number,
  limitInput?: number,
  search?: string,
): PaginatedTenantReleases {
  let page = Number(pageInput) || 1;
  let limit = Number(limitInput) || 8;
  if (page < 1) page = 1;
  if (limit < 1) limit = 1;
  if (limit > 10) limit = 10;

  const term = String(search ?? '').trim().toLowerCase();
  const filtered = term
    ? items.filter(
        (item) =>
          item.version.toLowerCase().includes(term)
          || item.title.toLowerCase().includes(term)
          || item.changes.some((change) =>
            change.message.toLowerCase().includes(term)
            || (change.module_label || '').toLowerCase().includes(term)),
      )
    : items;

  const total = filtered.length;
  const totalPages = total === 0 ? 0 : Math.ceil(total / limit);
  const data = filtered.slice((page - 1) * limit, page * limit);

  return {
    data,
    total,
    page,
    limit,
    totalPages,
    hasNext: page < totalPages,
    hasPrev: page > 1 && totalPages > 0,
  };
}
