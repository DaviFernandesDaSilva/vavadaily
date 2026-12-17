import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mapStorefront, fetchStore, VP_UUID } from '../src/riot-store.js';

const payload = {
  SkinsPanelLayout: {
    SingleItemStoreOffers: [
      { OfferID: 'offer-1', Cost: { [VP_UUID]: 1775 }, Item: { ItemID: 'skin-1' } },
      { OfferID: 'offer-2', Cost: { [VP_UUID]: 875 }, Item: { ItemID: 'skin-2' } },
    ],
    SingleItemOffersRemainingDurationInSeconds: 3600,
  },
  BonusStore: {
    BonusStoreOffers: [
      {
        Offer: { OfferID: 'offer-3', Cost: { [VP_UUID]: 1775 }, Item: { ItemID: 'skin-3' } },
        DiscountPercent: 40,
        DiscountCosts: { [VP_UUID]: 1065 },
      },
    ],
    BonusStoreRemainingDurationInSeconds: 7200,
  },
};

const enrich = async (uuid) => ({
  uuid,
  name: `Skin ${uuid}`,
  image: `https://img/${uuid}.png`,
  tier: { name: 'Premium', color: '#d1548d', icon: null },
});

test('mapStorefront maps daily offers with price and tier', async () => {
  const out = await mapStorefront(payload, enrich);
  assert.equal(out.skins.length, 2);
  assert.equal(out.skins[0].name, 'Skin skin-1');
  assert.equal(out.skins[0].price, 1775);
  assert.equal(out.remainingSeconds, 3600);
});

test('mapStorefront maps night market discounts', async () => {
  const out = await mapStorefront(payload, enrich);
  assert.equal(out.nightMarket.offers.length, 1);
  assert.equal(out.nightMarket.offers[0].price, 1775);
  assert.equal(out.nightMarket.offers[0].discountPrice, 1065);
  assert.equal(out.nightMarket.offers[0].discountPercent, 40);
});

test('mapStorefront without BonusStore yields nightMarket null', async () => {
  const { BonusStore, ...rest } = payload;
  const out = await mapStorefront(rest, enrich);
  assert.equal(out.nightMarket, null);
  assert.equal(out.skins.length, 2);
});

test('fetchStore posts to the shard storefront and reads wallet', async () => {
  const calls = [];
  const fetchImpl = async (url, opts = {}) => {
    calls.push({ url: String(url), opts });
    if (String(url).includes('valorant-api.com/v1/version')) {
      return { ok: true, json: async () => ({ data: { riotClientVersion: 'release-test' } }) };
    }
    if (String(url).includes('/store/v3/storefront/')) {
      return { ok: true, json: async () => payload };
    }
    if (String(url).includes('/store/v1/wallet/')) {
      return { ok: true, json: async () => ({ Balances: { [VP_UUID]: 2500 } }) };
    }
    return { ok: false, status: 404, json: async () => ({}) };
  };
  const out = await fetchStore(
    fetchImpl,
    { accessToken: 'a', entitlementToken: 'e', puuid: 'p1', region: 'br' },
    enrich,
  );
  assert.equal(out.wallet.vp, 2500);
  assert.equal(out.skins.length, 2);
  const storeCall = calls.find((c) => c.url.includes('storefront'));
  assert.match(storeCall.url, /pd\.br\.a\.pvp\.net/);
  assert.equal(storeCall.opts.headers['X-Riot-ClientVersion'], 'release-test');
});

test('fetchStore throws token_expired on 401', async () => {
  const fetchImpl = async () => ({ ok: false, status: 401, json: async () => ({}) });
  await assert.rejects(
    () => fetchStore(fetchImpl, { accessToken: 'a', entitlementToken: 'e', puuid: 'p', region: 'br' }, enrich),
    (err) => err.code === 'token_expired',
  );
});
