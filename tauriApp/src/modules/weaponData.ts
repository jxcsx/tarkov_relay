// Weapon + attachment data for the build planner (json.tarkov.dev).
// Only guns and the mods reachable from them are kept, cached 24h per game mode.

import { getPersistentData, getJson, getRawItems, normalizeMode, type GameMode } from './tarkovFetch';

export interface BuilderSlot {
    nameId: string;
    name: string;
    required: boolean;
    allowed: string[];
}

export interface PriceOption {
    source: 'trader' | 'flea';
    /** trader name or "Flea Market" */
    vendor: string;
    /** price in roubles */
    price: number;
    /** trader loyalty level, trader offers only */
    level?: number;
    /** original currency if not RUB */
    currency?: string;
    originalPrice?: number;
}

export interface BuilderItem {
    id: string;
    name: string;
    shortName: string;
    iconLink: string;
    imageLink: string;
    isWeapon: boolean;
    weight: number;
    ergonomics: number;
    recoilModifier: number;
    accuracyModifier: number;
    // weapons only
    recoilVertical?: number;
    recoilHorizontal?: number;
    fireRate?: number;
    caliber?: string;
    // magazines only
    capacity?: number;
    slots: BuilderSlot[];
    conflicts: string[];
    prices: PriceOption[];
    /** weapons only: official presets (mod ids, flat) */
    presets?: { id: string; name: string; isDefault: boolean; mods: string[] }[];
}

export interface BuilderData {
    mode: GameMode;
    items: Record<string, BuilderItem>;
    weapons: string[];
}

const caliberName = (c?: string) =>
    (c ? c.replace(/^Caliber/, '').replace(/(\d)([A-Z]{2,})$/, '$1 $2') : undefined);

async function fetchBuilderData(mode: GameMode): Promise<BuilderData> {
    const [{ items: raw, tr }, traders, tradersEn] = await Promise.all([
        getRawItems(mode),
        getJson(`${mode}/traders`),
        getJson(`${mode}/traders_en`),
    ]);
    const t = (key?: string) => (key ? tr[key] ?? '' : '');
    const traderName = (id: string) => {
        const trader = traders?.data?.[id];
        return (trader && tradersEn?.data?.[trader.name]) || trader?.normalizedName || 'Trader';
    };

    const isGun = (i: any) => i?.types?.includes('gun') && i?.properties?.propertiesType === 'ItemPropertiesWeapon';
    const weaponIds = Object.values<any>(raw).filter(isGun).map(i => i.id as string);

    // every mod reachable through slots from any gun
    const keep = new Set<string>(weaponIds);
    const queue = [...weaponIds];
    while (queue.length) {
        const item = raw[queue.pop()!];
        for (const slot of item?.properties?.slots ?? []) {
            for (const id of slot?.filters?.allowedItems ?? []) {
                if (!keep.has(id) && raw[id]) {
                    keep.add(id);
                    queue.push(id);
                }
            }
        }
    }

    // official presets per weapon
    const presetsByWeapon = new Map<string, NonNullable<BuilderItem['presets']>>();
    for (const p of Object.values<any>(raw)) {
        if (!p?.types?.includes('preset')) continue;
        const base = p.properties?.baseItem;
        if (!keep.has(base)) continue;
        const list = presetsByWeapon.get(base) ?? [];
        list.push({
            id: p.id,
            name: t(p.name) || p.normalizedName,
            isDefault: !!p.properties?.default,
            mods: (p.containsItems ?? []).map((c: any) => c.item).filter((id: string) => id !== base && keep.has(id)),
        });
        presetsByWeapon.set(base, list);
    }

    const items: Record<string, BuilderItem> = {};
    for (const id of keep) {
        const i = raw[id];
        const p = i.properties ?? {};
        const gun = isGun(i);

        const prices: PriceOption[] = [];
        for (const b of i.buyFromTrader ?? []) {
            if (!b?.trader || typeof b.priceRUB !== 'number') continue;
            prices.push({
                source: 'trader',
                vendor: traderName(b.trader),
                price: b.priceRUB,
                level: b.minTraderLevel ?? 1,
                currency: b.currency !== 'RUB' ? b.currency : undefined,
                originalPrice: b.currency !== 'RUB' ? b.price : undefined,
            });
        }
        const flea = i.types?.includes('noFlea') ? null : (i.lastLowPrice ?? i.avg24hPrice ?? null);
        if (typeof flea === 'number' && flea > 0) prices.push({ source: 'flea', vendor: 'Flea Market', price: flea });
        prices.sort((a, b) => a.price - b.price);

        items[id] = {
            id,
            name: t(i.name) || i.normalizedName,
            shortName: t(i.shortName) || t(i.name) || i.normalizedName,
            iconLink: i.iconLink,
            imageLink: i.image512pxLink || i.inspectImageLink || i.iconLink,
            isWeapon: gun,
            weight: i.weight ?? 0,
            ergonomics: p.ergonomics ?? 0,
            recoilModifier: gun ? 0 : (p.recoilModifier ?? 0),
            accuracyModifier: p.accuracyModifier ?? 0,
            recoilVertical: gun ? p.recoilVertical : undefined,
            recoilHorizontal: gun ? p.recoilHorizontal : undefined,
            fireRate: gun ? p.fireRate : undefined,
            caliber: gun ? caliberName(p.caliber) : undefined,
            capacity: p.capacity,
            slots: (p.slots ?? []).map((sl: any): BuilderSlot => ({
                nameId: sl.nameId,
                name: t(sl.name) || sl.nameId,
                required: !!sl.required,
                allowed: (sl.filters?.allowedItems ?? []).filter((x: string) => keep.has(x)),
            })).filter((sl: BuilderSlot) => sl.allowed.length),
            conflicts: (i.conflictingItems ?? []).filter((x: string) => keep.has(x)),
            prices,
            presets: gun ? (presetsByWeapon.get(id) ?? []).sort((a, b) => Number(b.isDefault) - Number(a.isDefault)) : undefined,
        };
    }

    const weapons = weaponIds
        .filter(id => items[id])
        .sort((a, b) => items[a].name.localeCompare(items[b].name));

    return { mode, items, weapons };
}

export function getBuilderData(gameMode: string) {
    const mode = normalizeMode(gameMode);
    return getPersistentData<BuilderData>(
        `builder_v1_${mode}`,
        () => fetchBuilderData(mode),
        (d) => !!d && d.weapons.length > 0
    );
}

//#region build tree + stats
/** A placed item and what is attached to it, keyed by slot nameId */
export interface BuildNode {
    id: string;
    children: Record<string, BuildNode>;
}

export function flattenBuild(node: BuildNode, acc: string[] = []): string[] {
    for (const child of Object.values(node.children)) {
        acc.push(child.id);
        flattenBuild(child, acc);
    }
    return acc;
}

/** Places a flat list of mod ids (e.g. an official preset) into the slot tree */
export function assembleFromList(data: BuilderData, weaponId: string, modIds: string[]): BuildNode {
    const pool = [...modIds];
    const fill = (id: string): BuildNode => {
        const node: BuildNode = { id, children: {} };
        for (const slot of data.items[id]?.slots ?? []) {
            const allowed = new Set(slot.allowed);
            const idx = pool.findIndex(x => allowed.has(x));
            if (idx >= 0) node.children[slot.nameId] = fill(pool.splice(idx, 1)[0]);
        }
        return node;
    };
    return fill(weaponId);
}

/** Removes children whose item no longer fits (e.g. after data updates) */
export function sanitizeBuild(data: BuilderData, node: BuildNode): BuildNode {
    const item = data.items[node.id];
    const children: Record<string, BuildNode> = {};
    for (const [slotId, child] of Object.entries(node.children ?? {})) {
        const slot = item?.slots.find(s => s.nameId === slotId);
        if (slot && slot.allowed.includes(child.id) && data.items[child.id]) {
            children[slotId] = sanitizeBuild(data, child);
        }
    }
    return { id: node.id, children };
}

export interface BuildStats {
    ergonomics: number;
    recoilVertical: number;
    recoilHorizontal: number;
    recoilModifier: number;
    accuracyModifier: number;
    weight: number;
    baseErgonomics: number;
    baseRecoilVertical: number;
    baseRecoilHorizontal: number;
}

/** Same math the game uses; matches all official default presets */
export function computeStats(data: BuilderData, root: BuildNode): BuildStats {
    const weapon = data.items[root.id];
    let ergo = weapon?.ergonomics ?? 0;
    let recoilMod = 0;
    let accMod = 0;
    let weight = weapon?.weight ?? 0;
    for (const id of flattenBuild(root)) {
        const m = data.items[id];
        if (!m) continue;
        ergo += m.ergonomics;
        recoilMod += m.recoilModifier;
        accMod += m.accuracyModifier;
        weight += m.weight;
    }
    const rv = weapon?.recoilVertical ?? 0;
    const rh = weapon?.recoilHorizontal ?? 0;
    return {
        ergonomics: Math.round(ergo * 10) / 10,
        recoilVertical: Math.round(rv * (1 + recoilMod)),
        recoilHorizontal: Math.round(rh * (1 + recoilMod)),
        recoilModifier: recoilMod,
        accuracyModifier: accMod,
        weight: Math.round(weight * 1000) / 1000,
        baseErgonomics: weapon?.ergonomics ?? 0,
        baseRecoilVertical: rv,
        baseRecoilHorizontal: rh,
    };
}

export interface PriceSettings {
    useFlea: boolean;
    /** highest trader loyalty level you have (1-4) */
    maxTraderLevel: number;
}

export function bestPrice(item: BuilderItem | undefined, settings: PriceSettings): PriceOption | null {
    if (!item) return null;
    return item.prices.find(p =>
        p.source === 'flea' ? settings.useFlea : (p.level ?? 1) <= settings.maxTraderLevel
    ) ?? null;
}

/** ids in the build that conflict with another part of the build */
export function findConflicts(data: BuilderData, root: BuildNode): Set<string> {
    const ids = [root.id, ...flattenBuild(root)];
    const present = new Set(ids);
    const result = new Set<string>();
    for (const id of ids) {
        for (const c of data.items[id]?.conflicts ?? []) {
            if (present.has(c)) {
                result.add(id);
                result.add(c);
            }
        }
    }
    return result;
}

/** required slots that are still empty, as "Part › Slot" */
export function missingRequired(data: BuilderData, node: BuildNode, path = ''): string[] {
    const item = data.items[node.id];
    const out: string[] = [];
    for (const slot of item?.slots ?? []) {
        const child = node.children[slot.nameId];
        const label = path ? `${path} › ${slot.name}` : slot.name;
        if (!child) {
            if (slot.required) out.push(label);
        } else {
            out.push(...missingRequired(data, child, `${data.items[child.id]?.shortName ?? ''}`));
        }
    }
    return out;
}
//#endregion
