<script setup lang="ts">
import { ref, computed, onMounted, watch, onBeforeUnmount } from 'vue';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { getSocketSignal, currentUser } from '../modules/socket';
import { useNotificationStore } from '../modules/notifications';
import {
    getRelayMaps,
    type RelayMap, type MapConfig, type MapFloorLayer, type Position,
} from '../modules/tarkovMapData';

const socket = getSocketSignal();
const notifStore = useNotificationStore();

// TODO: dev mode toggle
const isDev = ref(false);

const emit = defineEmits(['map-changed']);
const activeDropdown = ref<string | null>(null);

const toggleDropdown = (name: string, event: Event) => {
    event.preventDefault();
    activeDropdown.value = activeDropdown.value === name ? null : name;
};

//#region state
const mapContainer = ref<HTMLElement | null>(null);
let map: L.Map | null = null;

const relayMaps = ref<RelayMap[]>([]);
const selectedKey = ref<string | null>(null);
const selectedMap = computed(() => relayMaps.value.find(m => m.key === selectedKey.value) ?? null);
const isLoadingMaps = ref(true);
const loadError = ref<string | null>(null);

// null = ground level
const selectedFloor = ref<string | null>(null);
const floors = computed<MapFloorLayer[]>(() => selectedMap.value?.config.layers ?? []);

const showPmcSpawns = ref(false);
const showScavSpawns = ref(false);
const showBosses = ref(false);
const showCultist = ref(false);
const showSnipers = ref(false);
const showExfils = ref(true);
const showTransits = ref(false);
const showScavEx = ref(false);
const showSharedEx = ref(false);
const showLocks = ref(false);
const showLever = ref(false);
const showHazards = ref(false);
const showLooseLoot = ref(false);
const showStationary = ref(false);
const showLabels = ref(true);
const enabledLoot = ref<string[]>([]);
//#endregion

//#region layers + icons
type LayerKey =
    | 'pmcSpawns' | 'scavSpawns' | 'bosses' | 'goons' | 'cultist' | 'sniper'
    | 'exfils' | 'transits' | 'scavex' | 'sharedex'
    | 'locks' | 'lever' | 'hazards' | 'labels' | 'pings' | 'looseLoot' | 'stationary';

const layers: Record<LayerKey, L.LayerGroup> = {
    pmcSpawns: L.layerGroup(),
    scavSpawns: L.layerGroup(),
    bosses: L.layerGroup(),
    goons: L.layerGroup(),
    cultist: L.layerGroup(),
    sniper: L.layerGroup(),
    exfils: L.layerGroup(),
    transits: L.layerGroup(),
    scavex: L.layerGroup(),
    sharedex: L.layerGroup(),
    locks: L.layerGroup(),
    lever: L.layerGroup(),
    hazards: L.layerGroup(),
    labels: L.layerGroup(),
    pings: L.layerGroup(),
    looseLoot: L.layerGroup(),
    stationary: L.layerGroup(),
};
// one layer group per loot container type (e.g. "safe", "weapon-box")
const lootLayers = new Map<string, L.LayerGroup>();

// Icon paths must be static (or globbed) so Vite bundles them
const makeIcon = (url: string, size = 24) => L.icon({
    iconUrl: url,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    popupAnchor: [0, -size / 2 - 4],
    tooltipAnchor: [size / 2 + 4, 0],
});
const asset = (url: URL) => url.href;

const icons = {
    pmcSpawns: makeIcon(asset(new URL('../assets/icons/spawns/pmc.webp', import.meta.url))),
    bosses: makeIcon(asset(new URL('../assets/icons/spawns/boss.webp', import.meta.url))),
    goons: makeIcon(asset(new URL('../assets/icons/spawns/goons.webp', import.meta.url))),
    cultist: makeIcon(asset(new URL('../assets/icons/spawns/cultist.webp', import.meta.url))),
    sniper: makeIcon(asset(new URL('../assets/icons/spawns/sniper.webp', import.meta.url))),
    exfils: makeIcon(asset(new URL('../assets/icons/exfils/extract_pmc.webp', import.meta.url))),
    transits: makeIcon(asset(new URL('../assets/icons/exfils/extract_transit.webp', import.meta.url))),
    scavex: makeIcon(asset(new URL('../assets/icons/exfils/extract_scav.webp', import.meta.url))),
    sharedex: makeIcon(asset(new URL('../assets/icons/exfils/extract_shared.webp', import.meta.url))),
    loot: makeIcon(asset(new URL('../assets/icons/loot/loot.webp', import.meta.url)), 20),
    locks: makeIcon(asset(new URL('../assets/icons/lock.png', import.meta.url)), 20),
    lever: makeIcon(asset(new URL('../assets/icons/switch.png', import.meta.url))),
    hazards: makeIcon(asset(new URL('../assets/icons/hazard.webp', import.meta.url))),
    stationary: makeIcon(asset(new URL('../assets/icons/stationarygun.webp', import.meta.url))),
    looseLoot: makeIcon(asset(new URL('../assets/icons/loot/loose_loot.png', import.meta.url)), 18),
    scavSpawns: L.divIcon({
        className: '',
        html: '<div style="width:10px;height:10px;border-radius:50%;background:#f59e0b;border:1px solid #000;"></div>',
        iconSize: [10, 10],
        iconAnchor: [5, 5],
    }),
};

// container_<normalizedName>.png/.webp from assets/icons -> one icon per loot container type
const containerIconUrls = import.meta.glob('../assets/icons/container_*.{png,webp}', {
    eager: true, query: '?url', import: 'default',
}) as Record<string, string>;
const containerIcons = new Map<string, L.Icon>();
for (const [path, url] of Object.entries(containerIconUrls)) {
    const key = path.split('/').pop()!.replace(/^container_/, '').replace(/\.(png|webp)$/, '');
    containerIcons.set(key, makeIcon(url, 20));
}
const containerIcon = (type: string) =>
    containerIcons.get(type)
    ?? [...containerIcons.entries()].find(([k]) => type.startsWith(k) || k.startsWith(type))?.[1]
    ?? icons.loot;

const GOONS = ['knight', 'big-pipe', 'birdeye'];
const CULTISTS = ['cultist-priest', 'cultist'];
//#endregion

//#region projection (same math tarkov.dev uses)
function applyRotation(latLng: L.LatLng, rotation?: number): L.LatLng {
    if (!latLng.lng && !latLng.lat) return L.latLng(0, 0);
    if (!rotation) return latLng;
    const rad = (rotation * Math.PI) / 180;
    const cos = Math.cos(rad);
    const sin = Math.sin(rad);
    const { lng: x, lat: y } = latLng;
    return L.latLng(x * sin + y * cos, x * cos - y * sin);
}

function getCRS(cfg: MapConfig): L.CRS {
    const [scaleX, marginX, scaleYRaw, marginY] = cfg.transform ?? [1, 0, 1, 0];
    const rotation = Number(cfg.coordinateRotation ?? 0);
    return L.extend({}, L.CRS.Simple, {
        transformation: new L.Transformation(scaleX, marginX, scaleYRaw * -1, marginY),
        projection: L.extend({}, L.Projection.LonLat, {
            project: (latLng: L.LatLng) => L.Projection.LonLat.project(applyRotation(latLng, rotation)),
            unproject: (point: L.Point) => applyRotation(L.Projection.LonLat.unproject(point), rotation * -1),
        }),
    }) as L.CRS;
}

// game position -> leaflet latlng (height is ignored)
const toLatLng = (p: { x: number; z: number }) => L.latLng(p.z, p.x);

function getBounds(b?: [[number, number], [number, number]]) {
    if (!b) return undefined;
    return L.latLngBounds([b[0][1], b[0][0]], [b[1][1], b[1][0]]);
}
//#endregion

//#region floors
function isOnFloor(pos: Position, floor: MapFloorLayer): boolean {
    return (floor.extents ?? []).some(ext => {
        if (pos.y < ext.height[0] || pos.y >= ext.height[1]) return false;
        if (!ext.bounds?.length) return true;
        return ext.bounds.some(([a, b]) =>
            pos.x >= Math.min(a[0], b[0]) && pos.x <= Math.max(a[0], b[0]) &&
            pos.z >= Math.min(a[1], b[1]) && pos.z <= Math.max(a[1], b[1]));
    });
}

const positionedMarkers: { marker: L.Marker; pos: Position }[] = [];
let floorTileLayer: L.TileLayer | null = null;

function updateFloorView() {
    if (!map) return;
    if (floorTileLayer) { map.removeLayer(floorTileLayer); floorTileLayer = null; }

    const floor = floors.value.find(f => f.name === selectedFloor.value) ?? null;
    const cfg = selectedMap.value?.config;
    if (floor?.tilePath && cfg) {
        floorTileLayer = L.tileLayer(floor.tilePath, tileOptions(cfg)).addTo(map);
    }

    for (const { marker, pos } of positionedMarkers) {
        const visible = floor
            ? isOnFloor(pos, floor)
            : !floors.value.some(f => isOnFloor(pos, f));
        marker.setOpacity(visible ? 1 : 0.35);
    }
}
watch(selectedFloor, updateFloorView);
//#endregion

//#region map setup
const tileOptions = (cfg: MapConfig): L.TileLayerOptions => ({
    tileSize: cfg.tileSize ?? 256,
    bounds: getBounds(cfg.bounds),
    maxNativeZoom: cfg.maxZoom ?? 6,
    maxZoom: (cfg.maxZoom ?? 6) + 2,
    noWrap: true,
});

function buildLeafletMap(entry: RelayMap) {
    if (!mapContainer.value) return;
    if (map) { map.remove(); map = null; }
    positionedMarkers.length = 0;
    floorTileLayer = null;

    const cfg = entry.config;
    const viewBounds = getBounds(cfg.svgBounds ?? cfg.bounds);

    map = L.map(mapContainer.value, {
        crs: getCRS(cfg),
        minZoom: cfg.minZoom ?? 1,
        maxZoom: (cfg.maxZoom ?? 6) + 2,
        zoomSnap: 0.1,
        wheelPxPerZoomLevel: 120,
        attributionControl: true,
        zoomControl: false,
        doubleClickZoom: false,
        maxBounds: viewBounds?.pad(0.5),
    });
    map.attributionControl.setPrefix(false);
    map.attributionControl.addAttribution(
        `Maps &amp; data: <a href="https://tarkov.dev" target="_blank">tarkov.dev</a>${cfg.author ? ` (${cfg.author})` : ''} · CC BY-NC-SA 4.0`
    );

    L.control.zoom({ zoomInText: '+', zoomOutText: '-', position: 'topright' }).addTo(map);

    if (cfg.tilePath) {
        L.tileLayer(cfg.tilePath, tileOptions(cfg)).addTo(map);
    } else if (cfg.svgPath && viewBounds) {
        L.imageOverlay(cfg.svgPath, viewBounds).addTo(map);
    }

    if (viewBounds) map.fitBounds(viewBounds);
    else map.setView([0, 0], cfg.minZoom ?? 1);

    Object.values(layers).forEach(l => l.clearLayers());
    lootLayers.forEach(l => l.clearLayers());
    lootLayers.clear();

    renderMarkers(entry);
    refreshLayerVisibility();
    layers.pings.addTo(map);
    updateFloorView();
    setupMapEvents(map);
}

const escapeHtml = (s: string) =>
    s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));

function addMarker(group: L.LayerGroup, icon: L.Icon | L.DivIcon, pos: Position | undefined, title: string, details = '') {
    if (!pos) return;
    const marker = L.marker(toLatLng(pos), { icon });
    marker.bindTooltip(escapeHtml(title), { direction: 'top', className: 'tarkov-hover-label' });
    marker.bindPopup(`
        <div class="p-1">
            <h3 class="text-green-500 font-bold uppercase border-b border-white/10 mb-2 select-none">${escapeHtml(title)}</h3>
            ${details ? `<p class="text-xs text-neutral-300 mb-2 select-none">${escapeHtml(details)}</p>` : ''}
        </div>
    `, { maxWidth: 280, className: 'tarkov-popup-container' });
    group.addLayer(marker);
    positionedMarkers.push({ marker, pos });
}

function renderMarkers(entry: RelayMap) {
    const data = entry.data;

    // Place names from maps.json
    for (const label of entry.config.labels ?? []) {
        const [x, z] = label.position;
        if (x === undefined || z === undefined) continue;
        const rotation = Number(label.rotation ?? 0) || 0;
        const scale = label.size ? Math.max(0.6, Math.min(2, label.size / 60)) : 1;
        L.marker(toLatLng({ x, z }), {
            interactive: false,
            icon: L.divIcon({
                className: 'tarkov-map-label',
                html: `<div style="transform: translate(-50%, -50%) rotate(${rotation}deg); font-size:${11 * scale}px">${escapeHtml(label.text)}</div>`,
                iconSize: [0, 0],
            }),
        }).addTo(layers.labels);
    }

    if (!data) return;

    // which bosses spawn at which zone
    const bossesByZone = new Map<string, { name: string; key: string; chance?: number }[]>();
    for (const b of data.bosses ?? []) {
        if (!b.boss) continue;
        for (const loc of b.spawnLocations ?? []) {
            const zone = loc.spawnKey ?? loc.name;
            if (!zone) continue;
            const list = bossesByZone.get(zone) ?? [];
            list.push({ name: b.boss.name, key: b.boss.normalizedName, chance: b.spawnChance });
            bossesByZone.set(zone, list);
        }
    }

    for (const s of data.spawns ?? []) {
        const cats = s.categories ?? [];
        const sides = s.sides ?? [];
        if (cats.includes('boss')) {
            const bosses = bossesByZone.get(s.zoneName ?? '') ?? [];
            const keys = bosses.map(b => b.key);
            const title = bosses.length ? [...new Set(bosses.map(b => b.name))].join(', ') : 'Possible boss spawn';
            const details = bosses
                .filter(b => b.chance !== undefined)
                .map(b => `${b.name}: ${Math.round((b.chance ?? 0) * 100)}%`)
                .filter((v, i, a) => a.indexOf(v) === i)
                .join(' · ');
            if (keys.length && keys.every(k => CULTISTS.includes(k))) addMarker(layers.cultist, icons.cultist, s.position, title, details);
            else if (keys.length && keys.every(k => GOONS.includes(k))) addMarker(layers.goons, icons.goons, s.position, title, details);
            else addMarker(layers.bosses, icons.bosses, s.position, title, details);
        } else if (cats.includes('sniper')) {
            addMarker(layers.sniper, icons.sniper, s.position, 'Sniper Scav', s.zoneName ?? '');
        } else if (cats.includes('player')) {
            if (sides.includes('pmc') || sides.includes('all')) addMarker(layers.pmcSpawns, icons.pmcSpawns, s.position, 'PMC Spawn', s.zoneName ?? '');
            if (sides.includes('scav') || sides.includes('all')) addMarker(layers.scavSpawns, icons.scavSpawns, s.position, 'Scav Spawn (Player)', s.zoneName ?? '');
        }
    }

    // The raw data links some switches to almost every extract; only trust switches used by 1-2 extracts
    const switchUse = new Map<string, number>();
    for (const e of data.extracts ?? []) {
        for (const sw of e.switches ?? []) if (sw.name) switchUse.set(sw.name, (switchUse.get(sw.name) ?? 0) + 1);
    }
    for (const e of data.extracts ?? []) {
        const req = (e.switches ?? [])
            .map(sw => sw.name)
            .filter((n): n is string => !!n && (switchUse.get(n) ?? 0) <= 2);
        const details = req.length ? `Requires: ${req.join(', ')}` : '';
        const title = e.name ?? 'Extract';
        if (e.faction === 'scav') addMarker(layers.scavex, icons.scavex, e.position, title, details);
        else if (e.faction === 'shared') addMarker(layers.sharedex, icons.sharedex, e.position, title, details);
        else addMarker(layers.exfils, icons.exfils, e.position, title, details);
    }

    for (const t of data.transits ?? []) {
        const title = t.targetMap ? `Transit to ${t.targetMap}` : (t.description || 'Transit');
        const details = [t.targetMap ? t.description : '', t.conditions].filter(Boolean).join(' · ');
        addMarker(layers.transits, icons.transits, t.position, title, details);
    }

    for (const sw of data.switches ?? []) {
        addMarker(layers.lever, icons.lever, sw.position, sw.name ?? 'Switch', sw.switchType ?? '');
    }

    for (const h of data.hazards ?? []) {
        if (h.hazardType === 'sniper') addMarker(layers.sniper, icons.sniper, h.position, 'Sniper Scav');
        else addMarker(layers.hazards, icons.hazards, h.position, h.name || 'Hazard', h.hazardType ?? '');
    }

    for (const l of data.locks ?? []) {
        const keyName = l.key?.name ?? 'Unknown key';
        const details = [l.lockType ? `Locked ${l.lockType}` : '', l.needsPower ? 'Needs power' : ''].filter(Boolean).join(' · ');
        addMarker(layers.locks, icons.locks, l.position, keyName, details);
    }

    for (const w of data.stationaryWeapons ?? []) {
        addMarker(layers.stationary, icons.stationary, w.position, w.name);
    }

    const itemNames = data.itemNames ?? {};
    for (const l of data.lootLoose ?? []) {
        const names = [...new Set(l.items.map(id => itemNames[id] ?? id))];
        const shown = names.slice(0, 20).join(', ');
        const more = names.length > 20 ? ` (+${names.length - 20} more)` : '';
        addMarker(layers.looseLoot, icons.looseLoot, l.position, `Loose loot (${names.length})`, shown + more);
    }

    for (const c of data.lootContainers ?? []) {
        if (!c.lootContainer) continue;
        const type = c.lootContainer.normalizedName;
        let group = lootLayers.get(type);
        if (!group) { group = L.layerGroup(); lootLayers.set(type, group); }
        addMarker(group, containerIcon(type), c.position, c.lootContainer.name);
    }
}

// Loot container types on the current map, for the Loot dropdown
const lootTypes = computed(() => {
    const seen = new Map<string, { key: string; name: string; count: number }>();
    for (const c of selectedMap.value?.data?.lootContainers ?? []) {
        if (!c.lootContainer) continue;
        const key = c.lootContainer.normalizedName;
        const entry = seen.get(key) ?? { key, name: c.lootContainer.name, count: 0 };
        entry.count++;
        seen.set(key, entry);
    }
    return [...seen.values()].sort((a, b) => a.name.localeCompare(b.name));
});

const refreshLayerVisibility = () => {
    if (!map) return;
    const toggle = (layer: L.LayerGroup, on: boolean) => on ? map!.addLayer(layer) : map!.removeLayer(layer);
    toggle(layers.exfils, showExfils.value);
    toggle(layers.transits, showTransits.value);
    toggle(layers.scavex, showScavEx.value);
    toggle(layers.sharedex, showSharedEx.value);
    toggle(layers.bosses, showBosses.value);
    toggle(layers.goons, showBosses.value);
    toggle(layers.pmcSpawns, showPmcSpawns.value);
    toggle(layers.scavSpawns, showScavSpawns.value);
    toggle(layers.cultist, showCultist.value);
    toggle(layers.sniper, showSnipers.value);
    toggle(layers.locks, showLocks.value);
    toggle(layers.lever, showLever.value);
    toggle(layers.hazards, showHazards.value);
    toggle(layers.labels, showLabels.value);
    toggle(layers.looseLoot, showLooseLoot.value);
    toggle(layers.stationary, showStationary.value);
    lootLayers.forEach((layer, key) => toggle(layer, enabledLoot.value.includes(key)));
};

watch(
    [showExfils, showTransits, showScavEx, showSharedEx, showBosses, showSnipers, showPmcSpawns, showScavSpawns,
        showCultist, showLocks, showLever, showHazards, showLabels, showLooseLoot, showStationary, enabledLoot],
    refreshLayerVisibility,
    { deep: true }
);

function selectMap(key: string) {
    selectedKey.value = key;
    activeDropdown.value = null;
}

watch(selectedKey, () => {
    const entry = selectedMap.value;
    if (!entry) return;
    selectedFloor.value = null;
    try { localStorage.setItem('tr_last_map', entry.key); } catch { /* ignore */ }
    buildLeafletMap(entry);
    emit('map-changed', entry.name);
});

async function loadMaps() {
    isLoadingMaps.value = true;
    loadError.value = null;
    try {
        relayMaps.value = await getRelayMaps();
        if (!relayMaps.value.length) throw new Error('No maps received');
        let last: string | null = null;
        try { last = localStorage.getItem('tr_last_map'); } catch { /* ignore */ }
        const initial = relayMaps.value.find(m => m.key === last)
            ?? relayMaps.value.find(m => m.key === 'customs')
            ?? relayMaps.value[0];
        isLoadingMaps.value = false;
        // wait one tick so the map container is rendered
        requestAnimationFrame(() => { selectedKey.value = initial.key; });
    } catch (err) {
        console.error('[MapData] Failed to load maps:', err);
        loadError.value = 'Could not load map data from tarkov.dev.';
        isLoadingMaps.value = false;
    }
}
//#endregion

//#region pings (coordinates are game coordinates: x = game x, y = game z)
const showMenu = ref(false);
const menuPos = ref({ x: 0, y: 0 });
const rightClickPos = ref({ x: 0, y: 0 });

const closeMenuOnClick = (e: MouseEvent) => {
    if (e.button === 0 && !(e.target as HTMLElement).closest('.context-menu-container')) {
        showMenu.value = false;
    }
};

const onReceivePing = (data: any) => {
    if (data.mapName === selectedKey.value) showPingOnMap(data);
};

onMounted(() => {
    window.addEventListener('click', closeMenuOnClick);
    socket.on('receive_ping', onReceivePing);
    loadMaps();
});

const round1 = (n: number) => Math.round(n * 10) / 10;

const setupMapEvents = (mapInstance: L.Map) => {
    mapInstance.on('click', (e: L.LeafletMouseEvent) => {
        showMenu.value = false;
        if (e.originalEvent.altKey) sendPingEvent(e.latlng.lng, e.latlng.lat, 'contact');
    });

    mapInstance.on('dblclick', (e: L.LeafletMouseEvent) => {
        sendPingEvent(e.latlng.lng, e.latlng.lat, 'ping');
    });

    mapInstance.on('contextmenu', (e: L.LeafletMouseEvent) => {
        e.originalEvent.preventDefault();
        L.DomEvent.stopPropagation(e);
        rightClickPos.value = { x: e.latlng.lng, y: e.latlng.lat };
        menuPos.value = { x: e.originalEvent.clientX, y: e.originalEvent.clientY };
        showMenu.value = true;
    });
};

function handleMenuPing(type: string) {
    sendPingEvent(rightClickPos.value.x, rightClickPos.value.y, type);
    showMenu.value = false;
}

async function sendPingEvent(x: number, y: number, type = 'ping') {
    if (isDev.value && type === 'getPos') {
        const coordString = `x: ${round1(x)}, z: ${round1(y)}`;
        console.log(`%c[DEV] Captured Pos: [${coordString}]`, 'color: #f59e0b; font-weight: bold;');
        try {
            await navigator.clipboard.writeText(coordString);
            notifStore.push(`Copied to clipboard - ${coordString}`, "success", 2500);
        } catch (err) {
            notifStore.push(`Clipboard failed: ${err}`, "error", 2500);
        }
        return;
    }

    if (!socket.connected || !selectedKey.value) return;

    const pingData = {
        x: round1(x),
        y: round1(y),
        mapName: selectedKey.value,
        username: currentUser.username,
        avatar: currentUser.avatar,
        color: currentUser.color,
        type
    };

    socket.emit('send_ping', pingData);
    showPingOnMap(pingData);
}

const pingIcons = {
    friendly: new URL('../assets/icons/friendly.webp', import.meta.url).href,
    contact: new URL('../assets/icons/target.webp', import.meta.url).href,
    loot: new URL('../assets/icons/loot/loot.webp', import.meta.url).href,
};

function showPingOnMap(data: any) {
    if (!map || typeof data.x !== 'number' || typeof data.y !== 'number') return;
    const latlng = toLatLng({ x: data.x, z: data.y });
    const markerColor = data.type === 'contact' ? '#ef4444' : (data.color || '#3b82f6');

    let iconUrl = pingIcons.friendly;
    let iconClass = "w-4 h-4";
    if (data.type === 'contact') {
        iconUrl = pingIcons.contact;
        iconClass += " animate-pulse";
    } else if (data.type === 'loot_mark') {
        iconUrl = pingIcons.loot;
        iconClass += " animate-pulse";
    }

    const pingIcon = L.divIcon({
        className: 'custom-ping-icon',
        html: `
            <div class="flex items-center justify-center" style="transform: translate(-50%, -50%); width: 40px; height: 40px;">
                <span class="absolute inline-flex h-12 w-12 animate-ping rounded-full opacity-75"
                      style="background-color: ${escapeHtml(String(markerColor))}"></span>
                <span class="relative flex items-center justify-center h-7 w-7 overflow-hidden">
                    <img src="${iconUrl}" class="${iconClass}">
                </span>
                <div class="absolute top-10 whitespace-nowrap bg-black/90 text-[10px] px-2 py-0.5 rounded border border-white/10 font-mono text-white uppercase tracking-widest shadow-xl">
                    ${data.type === 'contact' ? '⚠️ ' : ''}${escapeHtml(String(data.username ?? ''))}
                </div>
            </div>
        `,
        iconSize: [0, 0]
    });

    const marker = L.marker(latlng, { icon: pingIcon, zIndexOffset: 1000 }).addTo(layers.pings);
    setTimeout(() => {
        if (layers.pings.hasLayer(marker)) layers.pings.removeLayer(marker);
    }, data.type === 'waypoint' ? 15000 : 6000);
}
//#endregion

onBeforeUnmount(() => {
    window.removeEventListener('click', closeMenuOnClick);
    socket.off('receive_ping', onReceivePing);
    if (map) map.remove();
});
</script>

<template>
    <div class="relative h-full w-full">
        <div class="flex flex-col h-screen w-full overflow-hidden p-2" style="height: 100% !important;">
            <div class="flex gap-2 mb-2 z-[1001] items-center">
                <details class="dropdown" :open="activeDropdown === 'maps'">
                    <summary class="btn btn-sm m-1" @click="toggleDropdown('maps', $event)">
                        {{ selectedMap?.name ?? 'Maps' }}
                    </summary>
                    <ul
                        class="menu dropdown-content bg-base-200 rounded-box z-[1001] w-56 p-2 shadow-2xl border border-white/10 max-h-[70vh] overflow-y-auto flex-nowrap">
                        <li v-for="m in relayMaps" :key="m.key" @click="selectMap(m.key)">
                            <a :class="{ 'active': selectedKey === m.key }">{{ m.name }}</a>
                        </li>
                    </ul>
                </details>

                <details v-if="floors.length" class="dropdown" :open="activeDropdown === 'floors'">
                    <summary class="btn btn-sm m-1" @click="toggleDropdown('floors', $event)">
                        {{ selectedFloor ?? 'Ground Level' }}
                    </summary>
                    <ul
                        class="menu dropdown-content bg-base-200 rounded-box z-[1001] w-52 p-2 shadow-2xl border border-white/10">
                        <li @click="selectedFloor = null; activeDropdown = null">
                            <a :class="{ 'active': selectedFloor === null }">Ground Level</a>
                        </li>
                        <li v-for="f in floors" :key="f.name" @click="selectedFloor = f.name; activeDropdown = null">
                            <a :class="{ 'active': selectedFloor === f.name }">{{ f.name }}</a>
                        </li>
                    </ul>
                </details>

                <details class="dropdown" :open="activeDropdown === 'exfils'">
                    <summary class="btn btn-sm m-1" @click="toggleDropdown('exfils', $event)">Exfils</summary>
                    <ul
                        class="menu dropdown-content bg-base-200 rounded-box z-[1001] w-64 p-2 shadow-2xl border border-white/10">
                        <li>
                            <label class="label cursor-pointer py-2 px-4 justify-between">
                                <span class="label-text text-white">PMC Extracts</span>
                                <input type="checkbox" v-model="showExfils" class="checkbox checkbox-success checkbox-sm" />
                            </label>
                        </li>
                        <li>
                            <label class="label cursor-pointer py-2 px-4 justify-between">
                                <span class="label-text text-white">Transits</span>
                                <input type="checkbox" v-model="showTransits" class="checkbox checkbox-error checkbox-sm" />
                            </label>
                        </li>
                        <li>
                            <label class="label cursor-pointer py-2 px-4 justify-between">
                                <span class="label-text text-white">Scav Extracts</span>
                                <input type="checkbox" v-model="showScavEx" class="checkbox checkbox-accent checkbox-sm" />
                            </label>
                        </li>
                        <li>
                            <label class="label cursor-pointer py-2 px-4 justify-between">
                                <span class="label-text text-white">Shared Extracts</span>
                                <input type="checkbox" v-model="showSharedEx" class="checkbox checkbox-info checkbox-sm" />
                            </label>
                        </li>
                    </ul>
                </details>

                <details class="dropdown" :open="activeDropdown === 'spawns'">
                    <summary class="btn btn-sm m-1" @click="toggleDropdown('spawns', $event)">Spawns</summary>
                    <ul
                        class="menu dropdown-content bg-base-200 rounded-box z-[1001] w-64 p-2 shadow-2xl border border-white/10">
                        <li>
                            <label class="label cursor-pointer py-2 px-4 justify-between">
                                <span class="label-text text-white">PMC</span>
                                <input type="checkbox" v-model="showPmcSpawns" class="checkbox checkbox-neutral checkbox-sm" />
                            </label>
                        </li>
                        <li>
                            <label class="label cursor-pointer py-2 px-4 justify-between">
                                <span class="label-text text-white">Player Scav</span>
                                <input type="checkbox" v-model="showScavSpawns" class="checkbox checkbox-neutral checkbox-sm" />
                            </label>
                        </li>
                        <li>
                            <label class="label cursor-pointer py-2 px-4 justify-between">
                                <span class="label-text text-white">Bosses</span>
                                <input type="checkbox" v-model="showBosses" class="checkbox checkbox-neutral checkbox-sm" />
                            </label>
                        </li>
                        <li>
                            <label class="label cursor-pointer py-2 px-4 justify-between">
                                <span class="label-text text-white">Sniper Scavs</span>
                                <input type="checkbox" v-model="showSnipers" class="checkbox checkbox-neutral checkbox-sm" />
                            </label>
                        </li>
                        <li>
                            <label class="label cursor-pointer py-2 px-4 justify-between">
                                <span class="label-text text-white">Cultists</span>
                                <input type="checkbox" v-model="showCultist" class="checkbox checkbox-neutral checkbox-sm" />
                            </label>
                        </li>
                    </ul>
                </details>

                <details class="dropdown" :open="activeDropdown === 'loot'">
                    <summary class="btn btn-sm m-1" @click="toggleDropdown('loot', $event)">Loot</summary>
                    <ul
                        class="menu dropdown-content bg-base-200 rounded-box z-[1001] w-72 p-2 shadow-2xl border border-white/10 max-h-[70vh] overflow-y-auto flex-nowrap">
                        <li>
                            <label class="label cursor-pointer py-2 px-4 justify-between">
                                <span class="label-text text-white">Locked Doors / Keys</span>
                                <input type="checkbox" v-model="showLocks" class="checkbox checkbox-neutral checkbox-sm" />
                            </label>
                        </li>
                        <li>
                            <label class="label cursor-pointer py-2 px-4 justify-between">
                                <span class="label-text text-white">Loose Loot</span>
                                <input type="checkbox" v-model="showLooseLoot" class="checkbox checkbox-warning checkbox-sm" />
                            </label>
                        </li>
                        <li v-for="t in lootTypes" :key="t.key">
                            <label class="label cursor-pointer py-2 px-4 justify-between">
                                <span class="label-text text-white">{{ t.name }} <span class="opacity-40">({{ t.count }})</span></span>
                                <input type="checkbox" :value="t.key" v-model="enabledLoot" class="checkbox checkbox-neutral checkbox-sm" />
                            </label>
                        </li>
                        <li v-if="!lootTypes.length" class="px-4 py-2 text-xs opacity-40">No container data for this map</li>
                    </ul>
                </details>

                <details class="dropdown" :open="activeDropdown === 'misc'">
                    <summary class="btn btn-sm m-1" @click="toggleDropdown('misc', $event)">Misc</summary>
                    <ul
                        class="menu dropdown-content bg-base-200 rounded-box z-[1001] w-64 p-2 shadow-2xl border border-white/10">
                        <li>
                            <label class="label cursor-pointer py-2 px-4 justify-between">
                                <span class="label-text text-white">Place Names</span>
                                <input type="checkbox" v-model="showLabels" class="checkbox checkbox-neutral checkbox-sm" />
                            </label>
                        </li>
                        <li>
                            <label class="label cursor-pointer py-2 px-4 justify-between">
                                <span class="label-text text-white">Switches / Levers</span>
                                <input type="checkbox" v-model="showLever" class="checkbox checkbox-neutral checkbox-sm" />
                            </label>
                        </li>
                        <li>
                            <label class="label cursor-pointer py-2 px-4 justify-between">
                                <span class="label-text text-white">Hazards</span>
                                <input type="checkbox" v-model="showHazards" class="checkbox checkbox-neutral checkbox-sm" />
                            </label>
                        </li>
                        <li>
                            <label class="label cursor-pointer py-2 px-4 justify-between">
                                <span class="label-text text-white">Stationary Weapons</span>
                                <input type="checkbox" v-model="showStationary" class="checkbox checkbox-neutral checkbox-sm" />
                            </label>
                        </li>
                    </ul>
                </details>
            </div>

            <div class="relative flex-1 w-full">
                <div ref="mapContainer" class="absolute inset-0 outline-none !bg-transparent z-10"></div>

                <div v-if="isLoadingMaps"
                    class="absolute inset-0 z-20 flex flex-col items-center justify-center gap-3 select-none">
                    <span class="loading loading-spinner loading-lg text-neutral-500"></span>
                    <p class="text-xs uppercase tracking-widest opacity-40">Loading maps from tarkov.dev...</p>
                </div>

                <div v-else-if="loadError"
                    class="absolute inset-0 z-20 flex flex-col items-center justify-center gap-3 select-none">
                    <p class="text-sm text-error">{{ loadError }}</p>
                    <button class="btn btn-sm" @click="loadMaps">Retry</button>
                </div>
            </div>
        </div>

        <Transition name="menu-pop">
            <div v-if="showMenu"
                class="context-menu-container fixed z-[2000] w-40 bg-neutral-900/75 border border-white/10 rounded-lg shadow-2xl p-1 backdrop-blur-md"
                :style="{ top: `${menuPos.y}px`, left: `${menuPos.x}px` }">
                <div
                    class="text-[9px] px-2 py-1 opacity-30 uppercase font-black tracking-widest border-b border-white/5 mb-1">
                    Select Marker
                </div>
                <button v-if="isDev" class="flex items-center gap-3 w-full p-2 rounded text-[11px] font-bold uppercase
                               hover:bg-primary hover:text-black transition" @click="handleMenuPing('getPos')">
                    Get Position
                </button>
                <button class="flex items-center gap-3 w-full p-2 rounded text-[11px] font-bold uppercase
                               hover:bg-primary hover:text-black transition" @click="handleMenuPing('ping')">
                    Waypoint
                </button>
                <button class="flex items-center gap-3 w-full p-2 rounded text-[11px] font-bold uppercase
                               hover:bg-red-600 hover:text-white transition" @click="handleMenuPing('contact')">
                    Contact
                </button>
                <button class="flex items-center gap-3 w-full p-2 rounded text-[11px] font-bold uppercase
                               hover:bg-yellow-500 hover:text-black transition" @click="handleMenuPing('loot_mark')">
                    Loot
                </button>
            </div>
        </Transition>
    </div>
</template>

<style>
/* Animation classes for the context menu */
.menu-pop-enter-active,
.menu-pop-leave-active {
    transition: all 0.1s ease-out;
}

.menu-pop-enter-from,
.menu-pop-leave-to {
    opacity: 0;
    transform: scale(0.95);
}

.leaflet-bar a {
    background-color: #252525 !important;
    border: none !important;
    color: #ffffff !important;
}

.leaflet-bar a:hover {
    background-color: #494949 !important;
}

.leaflet-popup-content-wrapper,
.leaflet-popup-tip {
    background: #0e0e0eba !important;
    color: #ffffff !important;
    box-shadow: 0 3px 14px rgba(0, 0, 0, 0.4) !important;
    filter: drop-shadow(2px 4px 6px black) !important;
    backdrop-filter: blur(5px) !important;
}

.tarkov-hover-label {
    background: #0e0e0eba !important;
    color: #ffffff !important;
    padding: 4px 8px;
    border-radius: 6px;
    border: none !important;
    font-size: 12px;
    font-weight: 500;
    white-space: nowrap;
    pointer-events: none;
    transform: translateX(-50%);
    box-shadow: 0 3px 14px rgba(0, 0, 0, 0.4) !important;
    filter: drop-shadow(2px 4px 6px black) !important;
    backdrop-filter: blur(5px) !important;
}

.tarkov-hover-label::before {
    display: none;
}

.tarkov-map-label div {
    position: absolute;
    white-space: nowrap;
    color: rgba(255, 255, 255, 0.75);
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.1em;
    text-shadow: 0 0 3px #000, 0 0 6px #000;
    pointer-events: none;
}

.leaflet-container .leaflet-control-attribution {
    background: rgba(0, 0, 0, 0.6) !important;
    color: rgba(255, 255, 255, 0.5) !important;
    font-size: 10px;
}

.leaflet-container .leaflet-control-attribution a {
    color: rgba(255, 255, 255, 0.75) !important;
}
</style>
