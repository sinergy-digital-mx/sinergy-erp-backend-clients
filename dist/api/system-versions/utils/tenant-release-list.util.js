"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.mergeDeployPairs = mergeDeployPairs;
exports.listReleasesForTenant = listReleasesForTenant;
exports.paginateTenantReleases = paginateTenantReleases;
const release_notes_util_1 = require("./release-notes.util");
const PAIR_WINDOW_MS = 15 * 60_000;
function mergeDeployPairs(releases) {
    const time = (release) => Date.parse(String(release.releasedAt || '')) || 0;
    const ordered = [...(releases ?? [])].sort((left, right) => time(left) - time(right));
    const result = [];
    let lastFrontend = null;
    for (const release of ordered) {
        if (release.channel === 'backend' && lastFrontend && !lastFrontend.paired
            && time(release) - time(lastFrontend.release) <= PAIR_WINDOW_MS) {
            const target = lastFrontend.release;
            target.channel = 'full';
            target.changes = [...(target.changes ?? []), ...(release.changes ?? [])];
            lastFrontend.paired = true;
            continue;
        }
        const copy = { ...release, changes: [...(release.changes ?? [])] };
        result.push(copy);
        lastFrontend = release.channel === 'frontend' ? { release: copy, paired: false } : null;
    }
    for (const release of result) {
        const real = release.changes.filter((change) => change.message !== release_notes_util_1.FALLBACK_RELEASE_MESSAGE);
        if (real.length)
            release.changes = real;
    }
    return result;
}
function listReleasesForTenant(releases, enabledModuleCodes) {
    const enabled = enabledModuleCodes;
    return mergeDeployPairs(releases)
        .map((release) => ({
        id: String(release.releaseKey || ''),
        version: String(release.version || ''),
        build_id: release.buildId ? String(release.buildId) : null,
        channel: release.channel,
        title: String(release.title || `Versión ${release.version || ''}`),
        changes: (0, release_notes_util_1.filterChangesForModules)(release.changes, enabled).map((change) => (0, release_notes_util_1.presentReleaseChange)(change)),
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
function paginateTenantReleases(items, pageInput, limitInput, search) {
    let page = Number(pageInput) || 1;
    let limit = Number(limitInput) || 8;
    if (page < 1)
        page = 1;
    if (limit < 1)
        limit = 1;
    if (limit > 10)
        limit = 10;
    const term = String(search ?? '').trim().toLowerCase();
    const filtered = term
        ? items.filter((item) => item.version.toLowerCase().includes(term)
            || item.title.toLowerCase().includes(term)
            || item.changes.some((change) => change.message.toLowerCase().includes(term)
                || (change.module_label || '').toLowerCase().includes(term)))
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
//# sourceMappingURL=tenant-release-list.util.js.map