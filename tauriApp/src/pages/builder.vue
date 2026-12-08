<script setup lang="ts">
import { ref, computed, watch, onMounted, provide } from 'vue';
import BuildSlot from './pageComponents/BuildSlot.vue';
import { useNotificationStore } from '../modules/notifications';
import {
    getBuilderData, computeStats, bestPrice, findConflicts, missingRequired, flattenBuild,
    assembleFromList, sanitizeBuild,
    type BuilderData, type BuilderItem, type BuildNode, type PriceSettings, type PriceOption,
} from '../modules/weaponData';
import {
    loadBuilds, saveBuilds, newBuildId, exportBuildCode, importBuildCode, type SavedBuild,
} from '../modules/builds';

const notif = useNotificationStore();

//#region data + settings
const gameMode = ref<'regular' | 'pve'>('regular');
const data = ref<BuilderData | null>(null);
const loading = ref(true);
const loadError = ref<string | null>(null);

const SETTINGS_KEY = 'tr_builder_settings';
const settings = ref<PriceSettings>({ useFlea: true, maxTraderLevel: 4 });
try {
    const saved = JSON.parse(localStorage.getItem(SETTINGS_KEY) ?? 'null');
    if (saved) settings.value = { ...settings.value, ...saved };
} catch { /* ignore */ }
watch(settings, v => { try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(v)); } catch { /* ignore */ } }, { deep: true });

async function loadData() {
    loading.value = true;
    loadError.value = null;
    try {
        data.value = await getBuilderData(gameMode.value);
        if (current.value) current.value.root = sanitizeBuild(data.value, current.value.root);
    } catch (err) {
        console.error('[Builder] load failed:', err);
        loadError.value = 'Could not load weapon data from tarkov.dev.';
    } finally {
        loading.value = false;
    }
}
watch(gameMode, loadData);
//#endregion

//#region builds
const builds = ref<SavedBuild[]>([]);
/** the build being edited (a working copy) */
const current = ref<SavedBuild | null>(null);
const savedSnapshot = ref<string>('');

const isDirty = computed(() =>
    !!current.value && JSON.stringify({ n: current.value.name, r: current.value.root }) !== savedSnapshot.value
);
const isSaved = computed(() => !!current.value && builds.value.some(b => b.id === current.value!.id));

function markClean() {
    savedSnapshot.value = current.value ? JSON.stringify({ n: current.value.name, r: current.value.root }) : '';
}

function startBuild(weaponId: string, root?: BuildNode, name?: string) {
    const weapon = data.value?.items[weaponId];
    current.value = {
        id: newBuildId(),
        name: name ?? `${weapon?.shortName ?? 'Weapon'} build`,
        weaponId,
        root: root ?? { id: weaponId, children: {} },
        gameMode: gameMode.value,
        createdAt: Date.now(),
        updatedAt: Date.now(),
    };
    savedSnapshot.value = '';
    showWeaponPicker.value = false;
}

function openBuild(build: SavedBuild) {
    if (isDirty.value && !confirmDiscard()) return;
    const copy: SavedBuild = JSON.parse(JSON.stringify(build));
    if (data.value) copy.root = sanitizeBuild(data.value, copy.root);
    current.value = copy;
    if (copy.gameMode && copy.gameMode !== gameMode.value) gameMode.value = copy.gameMode;
    markClean();
    showWeaponPicker.value = false;
}

const pendingDiscard = ref(false);
function confirmDiscard(): boolean {
    // first click warns, second click within 4s discards
    if (pendingDiscard.value) { pendingDiscard.value = false; return true; }
    pendingDiscard.value = true;
    notif.notify.warning('Unsaved changes - click again to discard them.');
    setTimeout(() => { pendingDiscard.value = false; }, 4000);
    return false;
}

async function persist() {
    try {
        await saveBuilds(builds.value);
    } catch (err) {
        console.error('[Builds] save failed:', err);
        notif.notify.error('Could not save builds to disk.');
    }
}

async function saveCurrent() {
    if (!current.value) return;
    current.value.updatedAt = Date.now();
    current.value.gameMode = gameMode.value;
    const copy: SavedBuild = JSON.parse(JSON.stringify(current.value));
    const idx = builds.value.findIndex(b => b.id === copy.id);
    if (idx >= 0) builds.value[idx] = copy; else builds.value.unshift(copy);
    await persist();
    markClean();
    notif.notify.success('Build saved');
}

async function duplicateCurrent() {
    if (!current.value) return;
    const copy: SavedBuild = JSON.parse(JSON.stringify(current.value));
    copy.id = newBuildId();
    copy.name = `${copy.name} (copy)`;
    copy.createdAt = copy.updatedAt = Date.now();
    current.value = copy;
    savedSnapshot.value = '';
}

const confirmDeleteId = ref<string | null>(null);
async function deleteBuild(id: string) {
    if (confirmDeleteId.value !== id) {
        confirmDeleteId.value = id;
        setTimeout(() => { if (confirmDeleteId.value === id) confirmDeleteId.value = null; }, 4000);
        return;
    }
    confirmDeleteId.value = null;
    builds.value = builds.value.filter(b => b.id !== id);
    await persist();
    if (current.value?.id === id) savedSnapshot.value = '';
    notif.notify.info('Build deleted');
}

function newBuild() {
    if (isDirty.value && !confirmDiscard()) return;
    current.value = null;
    showWeaponPicker.value = true;
}

function loadPreset(mods: string[]) {
    if (!current.value || !data.value) return;
    current.value.root = assembleFromList(data.value, current.value.weaponId, mods);
}

function clearMods() {
    if (current.value) current.value.root = { id: current.value.weaponId, children: {} };
}

async function copyCode() {
    if (!current.value) return;
    try {
        await navigator.clipboard.writeText(exportBuildCode(current.value));
        notif.notify.success('Build code copied to clipboard');
    } catch (err) {
        notif.notify.error(`Clipboard failed: ${err}`);
    }
}

const importCode = ref('');
function doImport() {
    if (!data.value) return;
    try {
        const { name, root } = importBuildCode(importCode.value);
        if (!data.value.items[root.id]?.isWeapon) throw new Error('Unknown weapon');
        if (isDirty.value && !confirmDiscard()) return;
        startBuild(root.id, sanitizeBuild(data.value, root), name);
        importCode.value = '';
        notif.notify.success('Build imported - save it to keep it');
    } catch (err) {
        notif.notify.error(`Import failed: ${err instanceof Error ? err.message : err}`);
    }
}

const buildSummary = (b: SavedBuild) => {
    if (!data.value) return '';
    const s = computeStats(data.value, b.root);
    return `ERGO ${s.ergonomics} · RCL ${s.recoilVertical}/${s.recoilHorizontal}`;
};
//#endregion

//#region weapon picker
const showWeaponPicker = ref(false);
const weaponSearch = ref('');
const weaponCaliber = ref('');

const calibers = computed(() =>
    [...new Set((data.value?.weapons ?? []).map(id => data.value!.items[id].caliber).filter(Boolean) as string[])].sort()
);

const filteredWeapons = computed(() => {
    if (!data.value) return [];
    const q = weaponSearch.value.trim().toLowerCase();
    return data.value.weapons
        .map(id => data.value!.items[id])
        .filter(w => (!weaponCaliber.value || w.caliber === weaponCaliber.value)
            && (!q || w.name.toLowerCase().includes(q) || w.shortName.toLowerCase().includes(q)));
});
//#endregion

//#region part picker
const pickerModal = ref<HTMLDialogElement | null>(null);
const pickerTarget = ref<{ node: BuildNode; slotNameId: string } | null>(null);
const pickerSearch = ref('');
const pickerSort = ref<'name' | 'ergo' | 'recoil' | 'price'>('recoil');

function openPicker(node: BuildNode, slotNameId: string) {
    pickerTarget.value = { node, slotNameId };
    pickerSearch.value = '';
    pickerModal.value?.showModal();
}
provide('openPicker', openPicker);

const pickerSlot = computed(() => {
    const t = pickerTarget.value;
    if (!t || !data.value) return null;
    return data.value.items[t.node.id]?.slots.find(s => s.nameId === t.slotNameId) ?? null;
});

// ids already in the build, minus whatever currently sits in the slot being edited
const otherBuildIds = computed(() => {
    if (!current.value || !pickerTarget.value) return new Set<string>();
    const existing = pickerTarget.value.node.children[pickerTarget.value.slotNameId];
    const excluded = new Set(existing ? [existing.id, ...flattenBuild(existing)] : []);
    return new Set([current.value.root.id, ...flattenBuild(current.value.root)].filter(id => !excluded.has(id)));
});

const conflictsWithBuild = (item: BuilderItem) => {
    const others = otherBuildIds.value;
    if (item.conflicts.some(c => others.has(c))) return true;
    for (const id of others) if (data.value?.items[id]?.conflicts.includes(item.id)) return true;
    return false;
};

const pickerItems = computed(() => {
    if (!pickerSlot.value || !data.value) return [];
    const q = pickerSearch.value.trim().toLowerCase();
    const list = pickerSlot.value.allowed
        .map(id => data.value!.items[id])
        .filter(i => i && (!q || i.name.toLowerCase().includes(q) || i.shortName.toLowerCase().includes(q)))
        .map(i => ({ item: i, price: bestPrice(i, settings.value), conflict: conflictsWithBuild(i) }));
    const priceOf = (p: PriceOption | null) => p?.price ?? Number.POSITIVE_INFINITY;
    const sorters = {
        name: (a: typeof list[0], b: typeof list[0]) => a.item.name.localeCompare(b.item.name),
        ergo: (a: typeof list[0], b: typeof list[0]) => b.item.ergonomics - a.item.ergonomics,
        recoil: (a: typeof list[0], b: typeof list[0]) => a.item.recoilModifier - b.item.recoilModifier || b.item.ergonomics - a.item.ergonomics,
        price: (a: typeof list[0], b: typeof list[0]) => priceOf(a.price) - priceOf(b.price),
    };
    return list.sort((a, b) => Number(a.conflict) - Number(b.conflict) || sorters[pickerSort.value](a, b));
});

function pickPart(item: BuilderItem) {
    const t = pickerTarget.value;
    if (!t || !data.value) return;
    const previous = t.node.children[t.slotNameId];
    const next: BuildNode = { id: item.id, children: {} };
    // keep attachments of the previous part where the new part has a matching slot
    if (previous) {
        for (const slot of item.slots) {
            const child = previous.children[slot.nameId];
            if (child && slot.allowed.includes(child.id)) next.children[slot.nameId] = child;
        }
    }
    t.node.children[t.slotNameId] = next;
    pickerModal.value?.close();
}

function clearSlot() {
    const t = pickerTarget.value;
    if (t) delete t.node.children[t.slotNameId];
    pickerModal.value?.close();
}
//#endregion

//#region stats + cost
const weapon = computed(() => (current.value && data.value) ? data.value.items[current.value.weaponId] : null);
const stats = computed(() => (current.value && data.value) ? computeStats(data.value, current.value.root) : null);
const conflicts = computed(() => (current.value && data.value) ? findConflicts(data.value, current.value.root) : new Set<string>());
const missing = computed(() => (current.value && data.value) ? missingRequired(data.value, current.value.root) : []);

const costLines = computed(() => {
    if (!current.value || !data.value) return [];
    const ids = [current.value.root.id, ...flattenBuild(current.value.root)];
    return ids.map(id => ({ item: data.value!.items[id], price: bestPrice(data.value!.items[id], settings.value) }));
});
const totalCost = computed(() => costLines.value.reduce((sum, l) => sum + (l.price?.price ?? 0), 0));
const unavailableCount = computed(() => costLines.value.filter(l => !l.price).length);

const magazine = computed(() => {
    if (!current.value || !data.value) return null;
    const ids = flattenBuild(current.value.root);
    const mag = ids.map(id => data.value!.items[id]).find(i => i?.capacity);
    return mag ?? null;
});

const pct = (v: number, max: number) => `${Math.max(0, Math.min(100, (v / max) * 100))}%`;
const fmtPct = (v: number) => `${v > 0 ? '+' : ''}${Math.round(v * 100)}%`;
const fmtSigned = (v: number) => `${v > 0 ? '+' : ''}${Math.round(v * 10) / 10}`;
const fmtPrice = (v: number) => `${Math.round(v).toLocaleString()} ₽`;
const vendorLabel = (p: PriceOption) => p.source === 'flea' ? 'Flea' : `${p.vendor} LL${p.level ?? 1}`;
//#endregion

onMounted(async () => {
    builds.value = await loadBuilds();
    await loadData();
    if (!builds.value.length) showWeaponPicker.value = true;
});
</script>

<template>
    <div class="flex h-full w-full overflow-hidden p-2 gap-3 select-none">
        <!-- left: saved builds + settings -->
        <aside class="w-64 shrink-0 flex flex-col gap-3 overflow-hidden">
            <button @click="newBuild" class="btn btn-sm btn-primary uppercase tracking-widest">+ New Build</button>

            <div class="bg-black/40 border border-white/5 rounded p-3 flex flex-col gap-2 text-xs">
                <div class="flex items-center justify-between">
                    <span class="uppercase tracking-widest text-white/40">Mode</span>
                    <div class="join">
                        <button class="join-item btn btn-xs" :class="gameMode === 'regular' ? 'btn-active' : ''" @click="gameMode = 'regular'">PVP</button>
                        <button class="join-item btn btn-xs" :class="gameMode === 'pve' ? 'btn-active' : ''" @click="gameMode = 'pve'">PVE</button>
                    </div>
                </div>
                <label class="flex items-center justify-between cursor-pointer">
                    <span class="uppercase tracking-widest text-white/40">Flea Market</span>
                    <input type="checkbox" v-model="settings.useFlea" class="toggle toggle-xs toggle-success" />
                </label>
                <div class="flex items-center justify-between">
                    <span class="uppercase tracking-widest text-white/40">Trader LL</span>
                    <div class="join">
                        <button v-for="l in 4" :key="l" class="join-item btn btn-xs"
                            :class="settings.maxTraderLevel === l ? 'btn-active' : ''" @click="settings.maxTraderLevel = l">{{ l }}</button>
                    </div>
                </div>
            </div>

            <div class="text-[10px] uppercase tracking-[0.3em] text-white/30 mt-1">Saved Builds ({{ builds.length }})</div>
            <div class="flex-1 overflow-y-auto flex flex-col gap-1 pr-1 custom-scrollbar">
                <div v-for="b in builds" :key="b.id" @click="openBuild(b)"
                    class="group flex items-center gap-2 p-2 rounded border cursor-pointer transition-colors"
                    :class="current?.id === b.id ? 'border-emerald-500/50 bg-emerald-500/10' : 'border-white/5 bg-black/30 hover:bg-white/5'">
                    <img :src="data?.items[b.weaponId]?.iconLink" class="w-10 h-10 object-contain shrink-0" />
                    <div class="min-w-0 flex-1">
                        <div class="text-sm text-white/90 truncate">{{ b.name }}</div>
                        <div class="text-[10px] font-mono text-white/40 truncate">{{ buildSummary(b) }}</div>
                    </div>
                    <button @click.stop="deleteBuild(b.id)"
                        class="btn btn-xs btn-ghost opacity-0 group-hover:opacity-100"
                        :class="confirmDeleteId === b.id ? 'text-red-400 opacity-100' : 'text-white/30 hover:text-red-400'">
                        {{ confirmDeleteId === b.id ? 'Sure?' : '✕' }}
                    </button>
                </div>
                <div v-if="!builds.length" class="text-xs text-white/30 italic p-2">No saved builds yet.</div>
            </div>

            <div class="flex flex-col gap-1">
                <div class="text-[10px] uppercase tracking-[0.3em] text-white/30">Import Build Code</div>
                <div class="join w-full">
                    <input v-model="importCode" placeholder="TRB1:..." @keyup.enter="doImport"
                        class="input input-xs join-item w-full font-mono focus:outline-none" />
                    <button @click="doImport" :disabled="!importCode.trim()" class="btn btn-xs join-item">Import</button>
                </div>
            </div>
        </aside>

        <!-- center -->
        <main class="flex-1 min-w-0 flex flex-col overflow-hidden">
            <div v-if="loading" class="flex-1 flex flex-col items-center justify-center gap-3">
                <span class="loading loading-square loading-lg"></span>
                <p class="text-xs tracking-[0.5em] animate-pulse uppercase">Loading weapon data...</p>
            </div>
            <div v-else-if="loadError" class="flex-1 flex flex-col items-center justify-center gap-3">
                <p class="text-sm text-error">{{ loadError }}</p>
                <button class="btn btn-sm" @click="loadData">Retry</button>
            </div>

            <!-- weapon picker -->
            <template v-else-if="showWeaponPicker || !current">
                <div class="flex items-center gap-2 mb-3">
                    <h1 class="text-2xl uppercase tracking-[0.2em] font-black text-white mr-4">// Choose Weapon</h1>
                    <select v-model="weaponCaliber" class="select select-sm bg-black/50 border-white/10">
                        <option value="">All calibers</option>
                        <option v-for="c in calibers" :key="c" :value="c">{{ c }}</option>
                    </select>
                    <input v-model="weaponSearch" placeholder="SEARCH_WEAPON..." class="input input-sm flex-1 bg-black/50 border-white/10" />
                    <button v-if="current" @click="showWeaponPicker = false" class="btn btn-sm btn-ghost">Cancel</button>
                </div>
                <div class="flex-1 overflow-y-auto grid grid-cols-2 md:grid-cols-4 xl:grid-cols-6 gap-3 content-start pr-1 custom-scrollbar">
                    <button v-for="w in filteredWeapons" :key="w.id" @click="startBuild(w.id)"
                        class="flex flex-col items-center gap-1 p-3 bg-black/40 border border-white/5 rounded hover:bg-emerald-500/10 hover:border-emerald-500/40 transition-colors">
                        <img :src="w.imageLink" class="h-16 w-full object-contain" loading="lazy" />
                        <span class="text-sm text-white/80 font-mono uppercase truncate w-full text-center">{{ w.shortName }}</span>
                        <span class="text-[10px] text-white/30 font-mono">{{ w.caliber }}</span>
                    </button>
                </div>
            </template>

            <!-- build editor -->
            <template v-else-if="current && weapon && data">
                <div class="flex items-center gap-3 mb-3 border-b border-white/5 pb-3">
                    <img :src="weapon.imageLink" class="h-14 w-32 object-contain" />
                    <div class="flex-1 min-w-0">
                        <input v-model="current.name" maxlength="60"
                            class="input input-sm w-full max-w-md bg-transparent border-transparent hover:border-white/10 focus:border-white/20 text-lg font-bold px-1" />
                        <div class="text-xs text-white/40 font-mono px-1 truncate">{{ weapon.name }}</div>
                    </div>
                    <span v-if="isDirty" class="text-[10px] uppercase tracking-widest text-yellow-500/80">unsaved</span>
                    <button @click="saveCurrent" class="btn btn-sm btn-primary" :disabled="!isDirty && isSaved">Save</button>
                    <details class="dropdown dropdown-end">
                        <summary class="btn btn-sm">More</summary>
                        <ul class="menu dropdown-content bg-base-200 rounded-box z-[1001] w-56 p-2 shadow-2xl border border-white/10">
                            <li v-for="p in weapon.presets ?? []" :key="p.id">
                                <a @click="loadPreset(p.mods)">Load preset: {{ p.isDefault ? 'Default' : p.name }}</a>
                            </li>
                            <li><a @click="clearMods">Remove all parts</a></li>
                            <li><a @click="duplicateCurrent">Duplicate build</a></li>
                            <li><a @click="copyCode">Copy build code</a></li>
                            <li><a @click="showWeaponPicker = true">Change weapon</a></li>
                        </ul>
                    </details>
                </div>

                <div class="flex-1 overflow-y-auto pr-2 custom-scrollbar">
                    <BuildSlot :node="current.root" :data="data" :conflicts="conflicts" :settings="settings" />
                </div>
            </template>
        </main>

        <!-- right: stats + cost -->
        <aside v-if="current && stats && weapon && !showWeaponPicker" class="w-72 shrink-0 flex flex-col gap-3 overflow-y-auto custom-scrollbar">
            <div class="bg-black/40 border border-white/5 rounded p-3 flex flex-col gap-3">
                <div class="text-[10px] uppercase tracking-[0.3em] text-white/30">Stats</div>

                <div>
                    <div class="flex justify-between text-xs uppercase tracking-widest">
                        <span class="text-white/50">Ergonomics</span>
                        <span class="font-mono text-white">{{ stats.ergonomics }}
                            <span class="text-[10px]" :class="stats.ergonomics >= stats.baseErgonomics ? 'text-emerald-400' : 'text-red-400'">
                                ({{ fmtSigned(stats.ergonomics - stats.baseErgonomics) }})</span></span>
                    </div>
                    <div class="h-1.5 bg-white/5 rounded mt-1"><div class="h-full bg-emerald-500 rounded" :style="{ width: pct(stats.ergonomics, 100) }"></div></div>
                </div>

                <div>
                    <div class="flex justify-between text-xs uppercase tracking-widest">
                        <span class="text-white/50">Vertical Recoil</span>
                        <span class="font-mono text-white">{{ stats.recoilVertical }}
                            <span class="text-[10px]" :class="stats.recoilModifier <= 0 ? 'text-emerald-400' : 'text-red-400'">({{ fmtPct(stats.recoilModifier) }})</span></span>
                    </div>
                    <div class="h-1.5 bg-white/5 rounded mt-1"><div class="h-full bg-sky-500 rounded" :style="{ width: pct(stats.recoilVertical, stats.baseRecoilVertical || 1) }"></div></div>
                </div>

                <div>
                    <div class="flex justify-between text-xs uppercase tracking-widest">
                        <span class="text-white/50">Horizontal Recoil</span>
                        <span class="font-mono text-white">{{ stats.recoilHorizontal }}</span>
                    </div>
                    <div class="h-1.5 bg-white/5 rounded mt-1"><div class="h-full bg-sky-500 rounded" :style="{ width: pct(stats.recoilHorizontal, stats.baseRecoilHorizontal || 1) }"></div></div>
                </div>

                <div class="grid grid-cols-2 gap-2 text-xs">
                    <div class="bg-white/5 p-2 rounded"><div class="text-white/30 uppercase text-[10px]">Weight</div><div class="font-mono">{{ stats.weight }} kg</div></div>
                    <div class="bg-white/5 p-2 rounded"><div class="text-white/30 uppercase text-[10px]">Accuracy</div><div class="font-mono">{{ fmtPct(stats.accuracyModifier) }}</div></div>
                    <div class="bg-white/5 p-2 rounded"><div class="text-white/30 uppercase text-[10px]">Fire Rate</div><div class="font-mono">{{ weapon.fireRate ?? '—' }} RPM</div></div>
                    <div class="bg-white/5 p-2 rounded"><div class="text-white/30 uppercase text-[10px]">Caliber</div><div class="font-mono truncate">{{ weapon.caliber ?? '—' }}</div></div>
                    <div v-if="magazine" class="bg-white/5 p-2 rounded col-span-2"><div class="text-white/30 uppercase text-[10px]">Magazine</div><div class="font-mono truncate">{{ magazine.capacity }} rds · {{ magazine.shortName }}</div></div>
                </div>
            </div>

            <div v-if="missing.length || conflicts.size" class="bg-red-950/30 border border-red-500/30 rounded p-3 text-xs flex flex-col gap-1">
                <div v-if="missing.length" class="text-red-400 uppercase tracking-widest text-[10px]">Missing required parts</div>
                <div v-for="m in missing" :key="m" class="text-red-300/80">• {{ m }}</div>
                <div v-if="conflicts.size" class="text-red-400 uppercase tracking-widest text-[10px] mt-1">Conflicting parts</div>
                <div v-for="id in conflicts" :key="id" class="text-red-300/80">• {{ data?.items[id]?.shortName }}</div>
            </div>

            <div class="bg-black/40 border border-white/5 rounded p-3 flex flex-col gap-2">
                <div class="flex justify-between items-baseline">
                    <span class="text-[10px] uppercase tracking-[0.3em] text-white/30">Total Cost</span>
                    <span class="text-lg font-mono text-yellow-500">{{ fmtPrice(totalCost) }}</span>
                </div>
                <div v-if="unavailableCount" class="text-[10px] text-red-400/80">
                    {{ unavailableCount }} part(s) not buyable with these settings (not counted)
                </div>
                <div class="flex flex-col gap-1 max-h-[40vh] overflow-y-auto custom-scrollbar">
                    <div v-for="(line, idx) in costLines" :key="idx" class="flex items-center gap-2 text-[11px]">
                        <img :src="line.item?.iconLink" class="w-6 h-6 object-contain shrink-0" />
                        <span class="flex-1 truncate text-white/70" :title="line.item?.name">{{ line.item?.shortName }}</span>
                        <span class="text-white/30 shrink-0">{{ line.price ? vendorLabel(line.price) : 'n/a' }}</span>
                        <span class="font-mono text-yellow-500/80 shrink-0 w-20 text-right">{{ line.price ? fmtPrice(line.price.price) : '—' }}</span>
                    </div>
                </div>
            </div>
            <div class="text-[9px] text-white/20 px-1">Data: tarkov.dev · Prices: cheapest trader offer within your LL{{ settings.useFlea ? ' or flea (lowest)' : '' }}</div>
        </aside>

        <!-- part picker -->
        <dialog ref="pickerModal" class="modal bg-black/80 backdrop-blur-md">
            <div class="modal-box bg-neutral-900 border border-white/10 max-w-3xl p-0 overflow-hidden flex flex-col max-h-[85vh]">
                <div class="flex items-center gap-2 p-4 border-b border-white/5 bg-black/20">
                    <h3 class="text-lg uppercase tracking-tight text-white flex-1">{{ pickerSlot?.name }}</h3>
                    <select v-model="pickerSort" class="select select-xs bg-black/50 border-white/10">
                        <option value="recoil">Best recoil</option>
                        <option value="ergo">Best ergonomics</option>
                        <option value="price">Cheapest</option>
                        <option value="name">Name</option>
                    </select>
                    <form method="dialog"><button class="btn btn-sm btn-circle btn-ghost text-white/50">✕</button></form>
                </div>
                <div class="p-3 flex gap-2">
                    <input v-model="pickerSearch" placeholder="Search..." class="input input-sm w-full bg-black/50 border-white/10" />
                    <button v-if="pickerTarget && pickerTarget.node.children[pickerTarget.slotNameId]" @click="clearSlot"
                        class="btn btn-sm btn-ghost text-red-400">Remove</button>
                </div>
                <div class="flex-1 overflow-y-auto px-3 pb-3 flex flex-col gap-1 custom-scrollbar">
                    <button v-for="entry in pickerItems" :key="entry.item.id" @click="pickPart(entry.item)"
                        class="flex items-center gap-3 p-2 rounded border text-left transition-colors"
                        :class="entry.conflict ? 'border-red-500/20 bg-red-950/20 opacity-60 hover:opacity-100'
                            : 'border-white/5 bg-white/[0.02] hover:bg-emerald-500/10 hover:border-emerald-500/40'">
                        <img :src="entry.item.iconLink" class="w-10 h-10 object-contain shrink-0" loading="lazy" />
                        <div class="flex-1 min-w-0">
                            <div class="text-sm text-white/90 truncate">{{ entry.item.name }}</div>
                            <div class="flex gap-3 text-[10px] font-mono text-white/40">
                                <span :class="entry.item.ergonomics > 0 ? 'text-emerald-400' : entry.item.ergonomics < 0 ? 'text-red-400' : ''">ERGO {{ fmtSigned(entry.item.ergonomics) }}</span>
                                <span :class="entry.item.recoilModifier < 0 ? 'text-emerald-400' : entry.item.recoilModifier > 0 ? 'text-red-400' : ''">RECOIL {{ fmtPct(entry.item.recoilModifier) }}</span>
                                <span>{{ entry.item.weight }} kg</span>
                                <span v-if="entry.item.capacity">{{ entry.item.capacity }} rds</span>
                                <span v-if="entry.item.slots.length" class="text-emerald-500/60">+{{ entry.item.slots.length }} slots</span>
                                <span v-if="entry.conflict" class="text-red-400">CONFLICTS WITH BUILD</span>
                            </div>
                        </div>
                        <div class="text-right shrink-0">
                            <div class="text-xs font-mono text-yellow-500/80">{{ entry.price ? fmtPrice(entry.price.price) : '—' }}</div>
                            <div class="text-[10px] text-white/30">{{ entry.price ? vendorLabel(entry.price) : 'not available' }}</div>
                        </div>
                    </button>
                    <div v-if="!pickerItems.length" class="text-xs text-white/30 italic p-4 text-center">Nothing found.</div>
                </div>
            </div>
            <form method="dialog" class="modal-backdrop"><button>close</button></form>
        </dialog>
    </div>
</template>
