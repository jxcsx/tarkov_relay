// Live map data from tarkov.dev
//  - Map images + projection settings: tarkov.dev website config (maps.json)
//  - Markers (extracts, spawns, loot, ...): json.tarkov.dev (same source the website uses)
// Both are cached on disk for 24h (see getPersistentData).
// Map images are by the tarkov.dev contributors, licensed CC BY-NC-SA 4.0.

import { getPersistentData } from './tarkovFetch';

const MAPS_CONFIG_URL = 'https://raw.githubusercontent.com/the-hideout/tarkov-dev/main/src/data/maps.json';

//#region types
export interface Position { x: number; y: number; z: number; }

export interface MapLayerExtent {
    height: [number, number];
    // each entry: [cornerA [x, z], cornerB [x, z], optional area name]
    bounds?: [[number, number], [number, number], string?][];
}

export interface MapFloorLayer {
    name: string;
    svgLayer?: string;
    tilePath?: string;
    show?: boolean;
    extents?: MapLayerExtent[];
}

export interface MapLabel {
    position: number[];
    text: string;
    size?: number;
    rotation?: number;
    top?: number;
    bottom?: number;
}

/** One interactive map as described in tarkov.dev's maps.json */
export interface MapConfig {
    key: string;
    normalizedName: string;
    projection?: string;
    tileSize?: number;
    minZoom?: number;
    maxZoom?: number;
    transform?: [number, number, number, number];
    coordinateRotation?: number;
    bounds?: [[number, number], [number, number]];
    svgBounds?: [[number, number], [number, number]];
    svgPath?: string;
    svgLayer?: string;
    tilePath?: string;
    heightRange?: [number, number];
    layers?: MapFloorLayer[];
    labels?: MapLabel[];
    author?: string;
    authorLink?: string;
}

export interface MapSpawn { zoneName?: string; position: Position; sides?: string[]; categories?: string[]; }
export interface MapExtract { id: string; name?: string; faction?: string; position?: Position; switches?: { name?: string }[]; }
export interface MapTransit { id: string; description?: string; conditions?: string; targetMap?: string; position?: Position; }
export interface MapSwitch { id: string; name?: string; switchType?: string; position?: Position; }
export interface MapHazard { hazardType?: string; name?: string; position?: Position; }
export interface MapLootContainer { lootContainer?: { name: string; normalizedName: string }; position?: Position; }
export interface MapLooseLoot { items: string[]; position?: Position; }
export interface MapLock { lockType?: string; needsPower?: boolean; key?: { name: string }; position?: Position; }
export interface MapStationaryWeapon { name: string; position?: Position; }
export interface MapBossSpawn {
    boss?: { name: string; normalizedName: string };
    spawnChance?: number;
    spawnLocations?: { spawnKey?: string; name?: string; chance?: number }[];
}

/** Marker data for one map, already translated to readable names */
export interface ApiMap {
    id: string;
    name: string;
    normalizedName: string;
    spawns?: MapSpawn[];
    extracts?: MapExtract[];
    transits?: MapTransit[];
    switches?: MapSwitch[];
    hazards?: MapHazard[];
    lootContainers?: MapLootContainer[];
    lootLoose?: MapLooseLoot[];
    locks?: MapLock[];
    stationaryWeapons?: MapStationaryWeapon[];
    bosses?: MapBossSpawn[];
    /** item id -> name, only for items that appear in lootLoose on this map */
    itemNames?: Record<string, string>;
}

/** What the map page works with: projection/image config + markers + display name */
export interface RelayMap {
    key: string;
    name: string;
    config: MapConfig;
    data: ApiMap | null;
}
//#endregion

//#region maps.json
async function fetchMapConfigs(): Promise<MapConfig[]> {
    const res = await fetch(MAPS_CONFIG_URL);
    if (!res.ok) throw new Error(`maps.json: HTTP ${res.status}`);
    const groups = await res.json();
    if (!Array.isArray(groups)) throw new Error('maps.json: unexpected format');

    const result: MapConfig[] = [];
    for (const group of groups) {
        const variants: any[] = Array.isArray(group?.maps) ? group.maps : [];
        for (const m of variants) {
            // Only the 2D interactive maps work with the API coordinates
            if (m?.projection && m.projection !== 'interactive') continue;
            if (!m?.transform || !(m.tilePath || m.svgPath)) continue;
            const config: MapConfig = {
                ...m,
                key: m.key || group.normalizedName,
                normalizedName: group.normalizedName,
            };
            result.push(config);
            // e.g. Factory -> Night Factory: same image, different API map
            const alts: string[] = Array.isArray(m.altMaps) ? m.altMaps : (m.altMaps ? [m.altMaps] : []);
            for (const alt of alts) {
                if (typeof alt === 'string') result.push({ ...config, key: alt, normalizedName: alt });
            }
        }
    }
    return result;
}

export function getMapConfigs() {
    return getPersistentData<MapConfig[]>('map_configs', fetchMapConfigs, (d) => Array.isArray(d) && d.length > 0);
}
//#endregion

//#region marker data (json.tarkov.dev = the same data the tarkov.dev website uses)
const JSON_BASE = 'https://json.tarkov.dev/regular';

async function getJson(path: string): Promise<any> {
    const res = await fetch(`${JSON_BASE}/${path}`);
    if (!res.ok) throw new Error(`${path}: HTTP ${res.status}`);
    return res.json();
}

const pos = (p: any): Position | undefined =>
    p && typeof p.x === 'number' && typeof p.z === 'number' ? { x: p.x, y: p.y ?? 0, z: p.z } : undefined;

async function fetchApiMaps(): Promise<ApiMap[]> {
    const [raw, mapsEn, itemsEn] = await Promise.all([
        getJson('maps'),
        getJson('maps_en'),
        // item names are only needed for keys + loose loot; the map still works without them
        getJson('items_en').catch(err => { console.warn('[MapData] items_en unavailable:', err); return { data: {} }; }),
    ]);

    const data = raw?.data ?? {};
    const tr: Record<string, string> = mapsEn?.data ?? {};
    const itemTr: Record<string, string> = itemsEn?.data ?? {};
    const t = (key?: string) => (key ? tr[key] ?? key : '');
    const itemName = (id?: string) => (id ? itemTr[`${id} Name`] ?? id : '');

    const rawMaps: any[] = Object.values(data.maps ?? {});
    const mapNameById = new Map<string, string>(rawMaps.map(m => [m.id, t(m.name)]));
    const containers: Record<string, any> = data.lootContainers ?? {};
    const mobs: Record<string, any> = data.mobs ?? {};
    const weapons: Record<string, any> = data.stationaryWeapons ?? {};

    return rawMaps.map((m): ApiMap => {
        const switchNameById = new Map<string, string>(
            (m.switches ?? []).map((sw: any) => [sw.id, t(sw.name)])
        );

        const lootLoose: MapLooseLoot[] = (m.lootLoose ?? []).map((l: any) => ({
            items: Array.isArray(l.items) ? l.items : [],
            position: pos(l.position),
        }));
        const itemNames: Record<string, string> = {};
        for (const l of lootLoose) for (const id of l.items) itemNames[id] ??= itemName(id);

        return {
            id: m.id,
            name: t(m.name),
            normalizedName: m.normalizedName,
            spawns: (m.spawns ?? []).map((s: any) => ({
                zoneName: s.zoneName, position: pos(s.position)!, sides: s.sides, categories: s.categories,
            })).filter((s: MapSpawn) => s.position),
            extracts: (m.extracts ?? []).map((e: any) => ({
                id: e.id,
                name: t(e.name),
                faction: e.faction,
                position: pos(e.position),
                switches: (e.switches ?? []).map((id: string) => ({ name: switchNameById.get(id) ?? id })),
            })),
            transits: (m.transits ?? []).map((x: any) => ({
                id: String(x.id),
                description: t(x.description),
                conditions: t(x.conditions),
                targetMap: mapNameById.get(x.map),
                position: pos(x.position),
            })),
            switches: (m.switches ?? []).map((sw: any) => ({
                id: sw.id, name: t(sw.name), switchType: sw.switchType, position: pos(sw.position),
            })),
            hazards: (m.hazards ?? []).map((h: any) => ({
                hazardType: h.hazardType, name: t(h.name), position: pos(h.position),
            })),
            lootContainers: (m.lootContainers ?? []).map((c: any) => {
                const def = containers[c.lootContainer];
                return {
                    lootContainer: def ? { name: t(def.name), normalizedName: def.normalizedName } : undefined,
                    position: pos(c.position),
                };
            }),
            lootLoose,
            itemNames,
            locks: (m.locks ?? []).map((l: any) => ({
                lockType: l.lockType,
                needsPower: !!l.needsPower,
                key: l.key ? { name: itemName(l.key) } : undefined,
                position: pos(l.position),
            })),
            stationaryWeapons: (m.stationaryWeapons ?? []).map((w: any) => ({
                name: t(weapons[w.stationaryWeapon]?.name) || 'Stationary weapon',
                position: pos(w.position),
            })),
            bosses: (m.bosses ?? []).map((b: any) => {
                const mob = mobs[b.mob];
                return {
                    boss: { name: t(mob?.name ?? b.mob), normalizedName: mob?.normalizedName ?? String(b.mob) },
                    spawnChance: b.spawnChance,
                    spawnLocations: (b.spawnLocations ?? []).map((l: any) => ({
                        spawnKey: l.spawnKey, name: t(l.name), chance: l.chance,
                    })),
                };
            }),
        };
    });
}

export function getApiMaps() {
    return getPersistentData<ApiMap[]>('map_data_v2', fetchApiMaps, (d) => Array.isArray(d) && d.length > 0);
}
//#endregion

const prettify = (key: string) =>
    key.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');

/** Loads and joins map configs + API data. Throws only if no map config is available at all. */
export async function getRelayMaps(): Promise<RelayMap[]> {
    const [configs, apiMaps] = await Promise.all([
        getMapConfigs(),
        getApiMaps().catch(err => {
            console.warn('[MapData] API maps unavailable:', err);
            return [] as ApiMap[];
        }),
    ]);

    const byName = new Map(apiMaps.map(m => [m.normalizedName, m]));

    return configs
        .map(config => {
            const data = byName.get(config.key) ?? byName.get(config.normalizedName) ?? null;
            const baseName = byName.get(config.normalizedName)?.name ?? prettify(config.normalizedName);
            const name = data?.name ?? (config.key !== config.normalizedName ? prettify(config.key) : baseName);
            return { key: config.key, name, config, data };
        })
        .sort((a, b) => a.name.localeCompare(b.name));
}
