import { AuthError } from './riot-auth.js';

export const VP_UUID = '85ad13f7-3d1b-5128-9eb2-7cd8ee0b5741';
export const RADIANITE_UUID = 'e59aa87c-4cbf-517a-5983-6e81511be0b0';

const CLIENT_PLATFORM = Buffer.from(
  JSON.stringify({
    platformType: 'PC',
    platformOS: 'Windows',
    platformOSVersion: '10.0.19042.1.256.64bit',
    platformChipset: 'Unknown',
  }),
).toString('base64');

function offerItemId(offer) {
  if (typeof offer === 'string') return offer;
  return offer?.Item?.ItemID ?? offer?.OfferID ?? '';
}

function offerCost(offer) {
  const cost = offer?.Cost ?? {};
  return cost[VP_UUID] ?? Object.values(cost)[0] ?? 0;
}

/** Pure mapping from a storefront v3 payload to the UI shape. */
export async function mapStorefront(payload, enrich) {
  const layout = payload?.SkinsPanelLayout ?? {};
  const offers = layout.SingleItemStoreOffers ?? [];
  const remainingSeconds = layout.SingleItemOffersRemainingDurationInSeconds ?? 86400;

  const skins = await Promise.all(
    offers.map(async (offer) => {
      const info = await enrich(offerItemId(offer));
      return { ...info, price: offerCost(offer) };
    }),
  );

  let nightMarket = null;
  const bonus = payload?.BonusStore;
  if (bonus?.BonusStoreOffers?.length) {
    const nmOffers = await Promise.all(
      bonus.BonusStoreOffers.map(async (entry) => {
        const info = await enrich(offerItemId(entry.Offer));
        return {
          ...info,
          price: offerCost(entry.Offer),
          discountPrice: entry.DiscountCosts?.[VP_UUID] ?? offerCost(entry.Offer),
          discountPercent: entry.DiscountPercent ?? 0,
        };
      }),
    );
    nightMarket = {
      offers: nmOffers,
      remainingSeconds: bonus.BonusStoreRemainingDurationInSeconds ?? null,
    };
  }

  return { skins, nightMarket, remainingSeconds };
}

async function clientVersion(fetchImpl) {
  try {
    const res = await fetchImpl('https://valorant-api.com/v1/version');
    if (res.ok) {
      const { data } = await res.json();
      if (data?.riotClientVersion) return data.riotClientVersion;
    }
  } catch {
    // fall through
  }
  return 'release-13.02-shipping-17-5277781';
}

// Riot shards: only na/eu/ap/kr exist as pd hosts; br and latam
// accounts are served by the na shard (pd.br.a.pvp.net is NXDOMAIN).
const SHARD_BY_REGION = { br: 'na', latam: 'na', na: 'na', eu: 'eu', ap: 'ap', kr: 'kr' };

export async function fetchStore(fetchImpl, { accessToken, entitlementToken, puuid, region }, enrich) {
  const shard = SHARD_BY_REGION[region] ?? 'na';
  const headers = {
    Authorization: `Bearer ${accessToken}`,
    'X-Riot-Entitlements-JWT': entitlementToken,
    'X-Riot-ClientPlatform': CLIENT_PLATFORM,
    'X-Riot-ClientVersion': await clientVersion(fetchImpl),
  };

  let storeRes;
  try {
    storeRes = await fetchImpl(`https://pd.${shard}.a.pvp.net/store/v3/storefront/${puuid}`, {
      method: 'POST',
      headers: { ...headers, 'Content-Type': 'application/json' },
      body: '{}',
    });
  } catch (err) {
    console.error('[store] storefront v3 network error:', err.cause?.code ?? err.message);
    try {
      storeRes = await fetchImpl(`https://pd.${shard}.a.pvp.net/store/v2/storefront/${puuid}`, { headers });
    } catch (err2) {
      console.error('[store] storefront v2 network error:', err2.cause?.code ?? err2.message);
      throw new AuthError('riot_unavailable', 'A Riot não respondeu agora. Tenta de novo em instantes.');
    }
  }
  if (storeRes.status === 401 || storeRes.status === 403) {
    throw new AuthError('token_expired', 'Tua sessão da Riot expirou. Cola um link novo.');
  }
  if (!storeRes.ok) {
    console.error('[store] storefront status:', storeRes.status);
    throw new AuthError('riot_unavailable', 'A Riot não respondeu agora. Tenta de novo em instantes.');
  }
  const payload = await storeRes.json();
  const mapped = await mapStorefront(payload, enrich);

  let wallet = { vp: null, radianite: null };
  try {
    const walletRes = await fetchImpl(`https://pd.${shard}.a.pvp.net/store/v1/wallet/${puuid}`, { headers });
    if (walletRes.ok) {
      const { Balances } = await walletRes.json();
      wallet = { vp: Balances?.[VP_UUID] ?? 0, radianite: Balances?.[RADIANITE_UUID] ?? 0 };
    }
  } catch {
    // Wallet is decorative; the store still renders without it.
  }

  return {
    ...mapped,
    wallet,
    refreshAt: new Date(Date.now() + mapped.remainingSeconds * 1000).toISOString(),
  };
}
