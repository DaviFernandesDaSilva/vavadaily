const TIER_COLORS = {
  select: '#5a9fe2',
  deluxe: '#009587',
  premium: '#d1548d',
  ultra: '#fad663',
  exclusive: '#f5955b',
};

/** Enrichment via valorant-api.com, cached per process. */
export function createSkinCache(fetchImpl) {
  const skins = new Map();
  const tiers = new Map();

  async function tierInfo(uuid) {
    if (!uuid) return { name: 'Edição', color: '#ff4655', icon: null };
    if (tiers.has(uuid)) return tiers.get(uuid);
    let info = { name: 'Edição', color: '#ff4655', icon: null };
    try {
      const res = await fetchImpl(`https://valorant-api.com/v1/contenttiers/${uuid}?language=pt-BR`);
      if (res.ok) {
        const { data } = await res.json();
        const key = (data.displayName ?? '').toLowerCase();
        info = {
          name: data.displayName ?? 'Edição',
          color: data.highlightColor ? `#${data.highlightColor.slice(0, 6)}` : (TIER_COLORS[key] ?? '#ff4655'),
          icon: data.displayIcon ?? null,
        };
      }
    } catch {
      // Fall through to the default tier look.
    }
    tiers.set(uuid, info);
    return info;
  }

  async function skinInfo(uuid) {
    if (skins.has(uuid)) return skins.get(uuid);
    let info = { uuid, name: 'Skin do Valorant', image: null, tier: await tierInfo(null) };
    try {
      const res = await fetchImpl(`https://valorant-api.com/v1/weapons/skinlevels/${uuid}?language=pt-BR`);
      if (res.ok) {
        const { data } = await res.json();
        info = {
          uuid,
          name: data.displayName ?? info.name,
          image: data.displayIcon ?? null,
          tier: await tierInfo(data.contentTierUuid),
        };
      }
    } catch {
      // Keep the fallback info.
    }
    skins.set(uuid, info);
    return info;
  }

  return { skinInfo, tierInfo };
}
