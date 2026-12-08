// Data source: json.tarkov.dev - the same JSON files the tarkov.dev website itself loads.
// (The GraphQL API at api.tarkov.dev is used only for the server status.)
const TARKOV_DEV_API = import.meta.env.VITE_TARKOV_DEV_API || 'https://api.tarkov.dev/graphql';
const JSON_BASE = 'https://json.tarkov.dev';

import { readTextFile, writeTextFile, exists, mkdir } from '@tauri-apps/plugin-fs';
import { appDataDir, join } from '@tauri-apps/api/path';

const CACHE_MAX_AGE = 1000 * 60 * 60 * 24; // 24 Hours

// Only results that pass `isValid` are written to disk, so a failed fetch never overwrites a good cache.
export async function getPersistentData<T>(
  fileName: string,
  fetcher: () => Promise<T>,
  isValid: (data: T) => boolean = (d) => !!d
): Promise<T> {
  const appDataDirPath = await appDataDir();
  const filePath = await join(appDataDirPath, `cache_${fileName}.json`);

  try {
    if (!(await exists(appDataDirPath))) {
      await mkdir(appDataDirPath, { recursive: true });
    }
    const fileExists = await exists(filePath);
    if (fileExists) {
      const contents = await readTextFile(filePath);
      const { data, timestamp } = JSON.parse(contents);

      if (Date.now() - timestamp < CACHE_MAX_AGE) {
        console.log(`[Cache] Loading ${fileName} from disk.`);
        return data as T;
      }
      console.log(`[Cache] ${fileName} stale, refreshing...`);
      fetchAndSave(filePath, fetcher, isValid).catch(err => console.warn(`[Cache] Refresh failed:`, err));
      return data as T;
    }
  } catch (err) {
    console.warn(`[Cache] Error:`, err);
  }
  return await fetchAndSave(filePath, fetcher, isValid);
}

async function fetchAndSave<T>(
  fullPath: string,
  fetcher: () => Promise<T>,
  isValid: (data: T) => boolean = (d) => !!d
): Promise<T> {
  const freshData = await fetcher();
  if (isValid(freshData)) {
    const cachePayload = {
      timestamp: Date.now(),
      data: freshData
    };
    await writeTextFile(fullPath, JSON.stringify(cachePayload));
  }
  return freshData;
}

// --- Item Interface ---
export interface TarkovItem {
  id: string;
  name: string;
  shortName: string;
  description: string;
  basePrice: number;
  avg24hPrice: number | null;
  low24hPrice: number | null;
  high24hPrice: number | null;
  iconLink: string;
  inspectImageLink: string;
  image512pxLink: string;
  types: string[];
  /** weapons only, e.g. "5.56x45 NATO" */
  caliber?: string;
  /** item ids of ammo that fits (weapons + magazines) */
  allowedAmmo?: string[];
  /** attachment slots (weapons and mods that take other mods) */
  slots?: ItemSlot[];
}

export interface ItemSlot {
  nameId: string;
  name: string;
  required: boolean;
  /** item ids that fit into this slot */
  allowed: string[];
}

// --- Status Interface ---
export interface TarkovStatus {
  name: string;
  message: string;
  status: number;
  statusCode: string;
}

// --- Bosses Interface ---
export interface TarkovBosses {
  id: string;
  name: string;
  normalizedName: string;
  health: { id: string, max: number, bodyPart: string }[];
  imagePortraitLink: string;
  imagePosterLink: string;
}

// --- Trader Interface ---
export interface TraderItem {
  name: string;
  basePrice?: number;
  iconLink: string;
}
export interface CashOffer {
  minTraderLevel: number;
  item: TraderItem;
}
export interface BarterReward {
  item: TraderItem;
}
export interface BarterRequirement {
  item: TraderItem;
  count: number;
}
export interface Barter {
  level: number;
  rewardItems: BarterReward[];
  requiredItems: BarterRequirement[];
  trader: {
    reputationLevels: any[];
  };
}
export interface TarkovTrader {
  id: string;
  imageLink: string;
  image4xLink: string;
  name: string;
  normalizedName: string;
  description: string;
  resetTime: string;
  currency: {
    name: string;
  };
  barters: Barter[];
  cashOffers: CashOffer[];
}

//#region json.tarkov.dev helpers
export type GameMode = 'regular' | 'pve';
export const normalizeMode = (mode: string): GameMode => (mode === 'pve' ? 'pve' : 'regular');

export async function getJson(path: string): Promise<any> {
  const res = await fetch(`${JSON_BASE}/${path}`);
  if (!res.ok) throw new Error(`${path}: HTTP ${res.status}`);
  return res.json();
}

const values = (o: any): any[] => (Array.isArray(o) ? o : Object.values(o ?? {}));

// The raw item list is ~17 MB, so share one download per session between items page and traders page
const rawItemsCache = new Map<GameMode, Promise<{ items: Record<string, any>; tr: Record<string, string> }>>();
export function getRawItems(mode: GameMode) {
  let p = rawItemsCache.get(mode);
  if (!p) {
    p = Promise.all([getJson(`${mode}/items`), getJson(`${mode}/items_en`)])
      .then(([raw, en]) => ({ items: raw?.data?.items ?? {}, tr: en?.data ?? {} }));
    p.catch(() => rawItemsCache.delete(mode));
    rawItemsCache.set(mode, p);
  }
  return p;
}
const nonEmpty = (d: unknown[]) => Array.isArray(d) && d.length > 0;
//#endregion

//#region fetchItems
export async function getTarkovItems(gameMode: string) {
  const mode = normalizeMode(gameMode);
  return getPersistentData<TarkovItem[]>(`items_v2_${mode}`, async () => {
    const { items, tr } = await getRawItems(mode);
    const t = (key?: string) => (key ? tr[key] ?? '' : '');
    const caliberName = (c?: string) => (c ? c.replace(/^Caliber/, '').replace(/(\d)([A-Z]{2,})$/, '$1 $2') : undefined);
    return values(items).map((i: any): TarkovItem => ({
      id: i.id,
      name: t(i.name) || i.normalizedName,
      shortName: t(i.shortName) || t(i.name) || i.normalizedName,
      description: t(i.description),
      basePrice: i.basePrice ?? 0,
      avg24hPrice: i.avg24hPrice ?? null,
      low24hPrice: i.lastLowPrice ?? null,
      high24hPrice: i.high24hPrice ?? null,
      iconLink: i.iconLink,
      inspectImageLink: i.inspectImageLink,
      image512pxLink: i.image512pxLink,
      types: i.types ?? [],
      caliber: caliberName(i.properties?.caliber),
      allowedAmmo: Array.isArray(i.properties?.allowedAmmo) && i.properties.allowedAmmo.length
        ? i.properties.allowedAmmo : undefined,
      slots: Array.isArray(i.properties?.slots) && i.properties.slots.length
        ? i.properties.slots.map((sl: any): ItemSlot => ({
            nameId: sl.nameId,
            name: t(sl.name) || sl.nameId,
            required: !!sl.required,
            allowed: values(sl.filters?.allowedItems).filter((id: string) => !!items[id]),
          })).filter((sl: ItemSlot) => sl.allowed.length)
        : undefined,
    }));
  }, nonEmpty);
}
//#endregion

//#region fetchStatus (GraphQL - returns [] while the API is down)
export async function getTarkovCurrentStatus(): Promise<TarkovStatus[]> {
  const query = `{ status { currentStatuses { name message status statusCode } } }`;
  try {
    const res = await fetch(TARKOV_DEV_API, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query }),
    });
    const json = await res.json();
    return json?.data?.status?.currentStatuses ?? [];
  } catch (err) {
    console.warn('[Status] unavailable:', err);
    return [];
  }
}
//#endregion

//#region fetchBosses
export async function getTarkovBosses() {
  return getPersistentData<TarkovBosses[]>("bosses_v2", async () => {
    const [raw, en] = await Promise.all([getJson('regular/maps'), getJson('regular/maps_en')]);
    const tr: Record<string, string> = en?.data ?? {};
    const t = (key?: string) => (key ? tr[key] ?? key : '');
    const seen = new Set<string>();
    const result: TarkovBosses[] = [];
    for (const mob of values(raw?.data?.mobs)) {
      const name = t(mob.name);
      if (seen.has(name)) continue; // e.g. several "AF" / "Black Div." variants
      seen.add(name);
      result.push({
        id: mob.id,
        name,
        normalizedName: mob.normalizedName,
        health: values(mob.health).map((h: any) => ({ id: h.id, max: h.max, bodyPart: t(h.bodyPart) })),
        imagePortraitLink: mob.imagePortraitLink,
        imagePosterLink: mob.imagePosterLink,
      });
    }
    return result;
  }, nonEmpty);
}
//#endregion

//#region fetchTrader
export async function getTarkovTraders(gameMode: string = 'regular') {
  const mode = normalizeMode(gameMode);
  return getPersistentData<TarkovTrader[]>(`traders_${mode}`, async () => {
    const [rawTraders, tradersEn, rawBarters, { items, tr: itemTr }] = await Promise.all([
      getJson(`${mode}/traders`),
      getJson(`${mode}/traders_en`),
      getJson(`${mode}/barters`),
      getRawItems(mode),
    ]);
    const tr: Record<string, string> = tradersEn?.data ?? {};

    const toTraderItem = (id: string, price?: number): TraderItem => {
      const i = items[id];
      return {
        name: (i && itemTr[i.name]) || i?.normalizedName || id,
        basePrice: price ?? i?.basePrice,
        iconLink: i?.iconLink ?? '',
      };
    };

    // cash offers live on the items ("buyFromTrader"), barters in their own file
    const offersByTrader = new Map<string, CashOffer[]>();
    for (const i of values(items)) {
      for (const b of values(i.buyFromTrader)) {
        if (!b?.trader) continue;
        const list = offersByTrader.get(b.trader) ?? [];
        list.push({ minTraderLevel: b.minTraderLevel ?? 1, item: toTraderItem(i.id, b.price) });
        offersByTrader.set(b.trader, list);
      }
    }

    const bartersByTrader = new Map<string, Barter[]>();
    for (const b of values(rawBarters?.data)) {
      if (!b?.trader || !b.offeredItem) continue;
      const list = bartersByTrader.get(b.trader) ?? [];
      list.push({
        level: b.minTraderLevel ?? 1,
        rewardItems: [{ item: toTraderItem(b.offeredItem.item) }],
        requiredItems: values(b.requiredItems).map((r: any) => ({ item: toTraderItem(r.item), count: r.count })),
        trader: { reputationLevels: [] },
      });
      bartersByTrader.set(b.trader, list);
    }

    return values(rawTraders?.data).map((trader: any): TarkovTrader => ({
      id: trader.id,
      imageLink: trader.imageLink,
      image4xLink: trader.imageLink,
      name: tr[trader.name] ?? trader.normalizedName,
      normalizedName: trader.normalizedName,
      description: tr[trader.description] ?? '',
      resetTime: trader.resetTime,
      currency: { name: trader.currency ?? 'RUB' },
      barters: (bartersByTrader.get(trader.id) ?? []).sort((a, b) => a.level - b.level),
      cashOffers: (offersByTrader.get(trader.id) ?? []).sort((a, b) => a.minTraderLevel - b.minTraderLevel),
    }));
  }, nonEmpty);
}
//#endregion
