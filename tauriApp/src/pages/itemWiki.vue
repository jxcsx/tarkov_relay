<script setup lang="ts">
import { ref, onMounted, computed, watch } from 'vue';
import { getTarkovItems, type TarkovItem } from '../modules/tarkovFetch';

const items = ref<TarkovItem[]>([]);
const title = ref('');
const isPvE = ref(false);
const searchQuery = ref('');
const loading = ref(true);

const currentPage = ref(1);
const itemsPerPage = 50;

const selectedType = ref<string | null>(null);

const activeDropdown = ref<string | null>(null);

const toggleDropdown = (name: string, event: Event) => {
    event.preventDefault();
    if (activeDropdown.value === name) {
        activeDropdown.value = null;
    } else {
        activeDropdown.value = name;
    }
};

onMounted(async () => {
    loading.value = true;
    items.value = await getTarkovItems('regular');
    title.value = 'Items PVP';
    loading.value = false;
});

watch(isPvE, (newValue) => {
    const mode = newValue ? 'pve' : 'regular';
    setGameMode(mode);
});

const setGameMode = async (gameMode: string) => {
    title.value = gameMode === 'regular' ? 'Items PVP' : 'Items PVE';
    currentPage.value = 1;
    loading.value = true;
    items.value = await getTarkovItems(gameMode);
    loading.value = false;
}

const filteredItems = computed(() => {
    return items.value.filter(item => {
        const matchesSearch = item.name.toLowerCase().includes(searchQuery.value.toLowerCase()) ||
            item.shortName.toLowerCase().includes(searchQuery.value.toLowerCase());

        const matchesType = !selectedType.value || item.types.includes(selectedType.value);

        return matchesSearch && matchesType;
    });
});

const setFilter = (type: string | null) => {
    selectedType.value = type;
    activeDropdown.value = null;
    currentPage.value = 1;
};

const resetAllFilters = () => {
    searchQuery.value = '';
    selectedType.value = null;
    currentPage.value = 1;
};

const totalPages = computed(() => Math.ceil(filteredItems.value.length / itemsPerPage));

const paginatedItems = computed(() => {
    const start = (currentPage.value - 1) * itemsPerPage;
    const end = start + itemsPerPage;
    return filteredItems.value.slice(start, end);
});

const displayedPages = computed(() => {
    const range = [];
    const maxVisible = 5;
    let start = Math.max(1, currentPage.value - 2);
    let end = Math.min(totalPages.value, start + maxVisible - 1);

    if (end - start < maxVisible - 1) {
        start = Math.max(1, end - maxVisible + 1);
    }

    for (let i = start; i <= end; i++) {
        range.push(i);
    }
    return range;
});

watch(searchQuery, () => {
    currentPage.value = 1;
});

const selectedItem = ref<TarkovItem | null>(null);

const itemModal = ref<HTMLDialogElement | null>(null);
const modalBody = ref<HTMLElement | null>(null);

// items you clicked through inside the modal, for the back button
const itemHistory = ref<TarkovItem[]>([]);

const showDetailedModal = (item: TarkovItem) => {
    itemHistory.value = [];
    selectedItem.value = item;
    if (itemModal.value) {
        itemModal.value.showModal();
    }
};

//#region compatibility
const itemsById = computed(() => new Map(items.value.map(i => [i.id, i])));

// mod id -> everything it can be attached to (reverse of the slot lists)
const fitsOnIndex = computed(() => {
    const index = new Map<string, { parent: TarkovItem; slot: string }[]>();
    for (const parent of items.value) {
        for (const slot of parent.slots ?? []) {
            for (const id of slot.allowed) {
                const list = index.get(id) ?? [];
                list.push({ parent, slot: slot.name });
                index.set(id, list);
            }
        }
    }
    return index;
});

const resolveItems = (ids: string[] = []) =>
    ids.map(id => itemsById.value.get(id)).filter((i): i is TarkovItem => !!i);

const selectedSlots = computed(() =>
    (selectedItem.value?.slots ?? []).map(slot => ({ ...slot, items: resolveItems(slot.allowed) }))
);

const selectedAmmo = computed(() => resolveItems(selectedItem.value?.allowedAmmo));

const FITS_ON_PREVIEW = 48;
const showAllFitsOn = ref(false);
const selectedFitsOn = computed(() => {
    const list = fitsOnIndex.value.get(selectedItem.value?.id ?? '') ?? [];
    // one entry per parent item, guns first
    const seen = new Set<string>();
    return list
        .filter(e => (seen.has(e.parent.id) ? false : (seen.add(e.parent.id), true)))
        .sort((a, b) => Number(b.parent.types.includes('gun')) - Number(a.parent.types.includes('gun'))
            || a.parent.shortName.localeCompare(b.parent.shortName));
});
const visibleFitsOn = computed(() =>
    showAllFitsOn.value ? selectedFitsOn.value : selectedFitsOn.value.slice(0, FITS_ON_PREVIEW)
);

const hasCompat = computed(() =>
    selectedSlots.value.length > 0 || selectedAmmo.value.length > 0 || selectedFitsOn.value.length > 0
);

function openRelated(item: TarkovItem) {
    if (selectedItem.value) itemHistory.value.push(selectedItem.value);
    selectedItem.value = item;
    showAllFitsOn.value = false;
    modalBody.value?.scrollTo({ top: 0 });
}

function goBack() {
    const prev = itemHistory.value.pop();
    if (prev) {
        selectedItem.value = prev;
        showAllFitsOn.value = false;
        modalBody.value?.scrollTo({ top: 0 });
    }
}
//#endregion
</script>

<template>
    <div class="flex flex-col h-full w-full overflow-hidden p-2 select-none">
        <div class="flex flex-col md:flex-row justify-between items-center gap-4 mb-6 border-b border-white/5 pb-4">
            <div>
                <h1 class="text-2xl uppercase tracking-[0.2em] font-black text-white">//{{ title }}</h1>
            </div>

            <div class="flex items-center gap-2 w-full max-w-[40rem]">

                <button v-show="searchQuery || selectedType" @click="resetAllFilters"
                    class="btn btn-sm btn-outline border-white/10 hover:bg-red-500/5 text-red-500 uppercase tracking-widest text-xs"
                    :class="{ 'pointer-events-none opacity-0': !searchQuery && !selectedType }">
                    Reset Filter
                </button>
                <label
                    class="swap btn btn-sm btn-outline border-white/10 hover:bg-white/5 text-white uppercase tracking-widest text-xs">
                    <input type="checkbox" v-model="isPvE" />
                    <div class="swap-on text-emerald-500 font-bold">PVE</div>
                    <div class="swap-off text-white">PVP</div>
                </label>

                <details class="dropdown dropdown-hover" :open="activeDropdown === 'gear'">
                    <summary @click="toggleDropdown('gear', $event)"
                        class="btn btn-sm btn-outline border-white/10 hover:bg-white/5 text-white uppercase tracking-widest text-xs">
                        Gear
                    </summary>
                    <ul class="menu dropdown-content bg-base-100 rounded-box z-1 w-52 p-2 shadow-sm">
                        <li><a @click="setFilter('headphones')">Headsets</a></li>
                        <li><a @click="setFilter('helmet')">Helmets</a></li>
                        <li><a @click="setFilter('glasses')">Glasses</a></li>
                        <li><a @click="setFilter('armor')">Armors</a></li>
                        <li><a @click="setFilter('rig')">Rigs</a></li>
                        <li><a @click="setFilter('backpack')">Backpacks</a></li>
                    </ul>
                </details>
                <details class="dropdown" :open="activeDropdown === 'weaponry'">
                    <summary @click="toggleDropdown('weaponry', $event)"
                        class="btn btn-sm btn-outline border-white/10 hover:bg-white/5 text-white uppercase tracking-widest text-xs">
                        Weaponry
                    </summary>
                    <ul class="menu dropdown-content bg-base-100 rounded-box z-1 w-52 p-2 shadow-sm">
                        <li><a @click="setFilter('ammo')">Ammo</a></li>
                        <li><a @click="setFilter('gun')">Guns</a></li>
                        <li><a @click="setFilter('mods')">Mods</a></li>
                        <li><a @click="setFilter('pistolGrip')">Pistol Grips</a></li>
                        <li><a @click="setFilter('suppressor')">Suppressors</a></li>
                    </ul>
                </details>
                <details class="dropdown" :open="activeDropdown === 'equipandtools'">
                    <summary @click="toggleDropdown('equipandtools', $event)"
                        class="btn btn-sm btn-outline border-white/10 hover:bg-white/5 text-white uppercase tracking-widest text-xs">
                        Equipment & Tools
                    </summary>
                    <ul class="menu dropdown-content bg-base-100 rounded-box z-1 w-52 p-2 shadow-sm">
                        <li><a @click="setFilter('grenade')">Grenades</a></li>
                        <li><a @click="setFilter('container')">Containers</a></li>
                        <li><a @click="setFilter('barter')">Barter Items</a></li>
                        <li><a @click="setFilter('keys')">Keys</a></li>
                        <li><a @click="setFilter('provisions')">Provisions</a></li>
                    </ul>
                </details>

                <div class="relative flex-1">
                    <input v-model="searchQuery" type="text" placeholder="SEARCH_DATABASE..."
                        class="input input-bordered w-full bg-black/50 ..." />
                </div>
            </div>
        </div>

        <div v-if="loading" class="flex-1 flex flex-col items-center justify-center">
            <div class="loading loading-square loading-lg"></div>
            <p class="text-xs mt-4 tracking-[0.5em] animate-pulse">SYNCHRONIZING...</p>
        </div>

        <div v-else class="flex-1 flex flex-col overflow-hidden">
            <div class="flex-1 overflow-y-auto pr-2 custom-scrollbar">
                <div class="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
                    <div v-for="item in paginatedItems" :key="item.id" @click="showDetailedModal(item)"
                        class="group relative bg-black/40 border border-white/5 p-3 rounded-lg transition-all hover:bg-black/60">
                        <div class="aspect-square rounded flex items-center justify-center mb-2">
                            <img :src="item.image512pxLink"
                                class="w-full h-full object-contain group-hover:scale-110 transition-transform" />
                        </div>
                        <div class="text-base uppercase truncate text-white/80 font-mono font-bold">{{ item.shortName }}
                        </div>
                        <div class="text-md mt-1">{{ item.basePrice.toLocaleString() }} ₽</div>
                    </div>
                </div>

                <div v-if="filteredItems.length === 0" class="text-center py-20 opacity-30">
                    <p class="text-xs uppercase tracking-widest">No Records Found // Check Syntax</p>
                </div>
            </div>

            <div
                class="flex flex-col md:flex-row justify-between items-center p-4 bg-black/40 border border-white/5 rounded-xl mt-4 gap-4">
                <div class="text-xs uppercase tracking-widest">
                    Showing {{ paginatedItems.length }} / {{ filteredItems.length }} Entries
                </div>

                <div class="join border border-white/5">
                    <button @click="currentPage = 1" :disabled="currentPage === 1"
                        class="join-item btn btn-sm bg-neutral-900 disabled:opacity-20">
                        |< </button>

                            <button @click="currentPage--" :disabled="currentPage === 1"
                                class="join-item btn btn-sm bg-neutral-900 disabled:opacity-20">
                                «
                            </button>

                            <button v-for="page in displayedPages" :key="page" @click="currentPage = page"
                                class="join-item btn btn-sm"
                                :class="currentPage === page ? 'text-black ' : 'bg-neutral-900 border-white/5'">
                                {{ page }}
                            </button>

                            <button @click="currentPage++" :disabled="currentPage >= totalPages"
                                class="join-item btn btn-sm bg-neutral-900 disabled:opacity-20">
                                »
                            </button>

                            <button @click="currentPage = totalPages" :disabled="currentPage >= totalPages"
                                class="join-item btn btn-sm bg-neutral-900 disabled:opacity-20">
                                >|
                            </button>
                </div>
            </div>
        </div>
        <dialog ref="itemModal" class="modal bg-black/80 backdrop-blur-md">
            <div v-if="selectedItem"
                class="modal-box bg-neutral-900 border border-white/10 p-0 overflow-hidden"
                :class="hasCompat ? 'max-w-4xl' : 'max-w-2xl'">
                <div class="flex justify-between items-center p-6 border-b border-white/5 bg-black/20">
                    <button v-if="itemHistory.length" @click="goBack"
                        class="btn btn-sm btn-ghost text-white/50 hover:text-white mr-3 uppercase tracking-widest text-xs">
                        ← Back
                    </button>
                    <div class="flex-1 min-w-0">
                        <h3 class="text-xl uppercase tracking-tighter text-white">
                            {{ selectedItem.name }}
                        </h3>
                        <span class="text-xs font-mono text-emerald-500/60 tracking-widest">{{ selectedItem.shortName
                        }}</span>
                    </div>
                    <form method="dialog">
                        <button class="btn btn-sm btn-circle btn-ghost text-white/50 hover:text-white">✕</button>
                    </form>
                </div>

                <div ref="modalBody" class="p-6 max-h-[70vh] overflow-y-auto custom-scrollbar">
                    <div class="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">

                        <div
                            class="bg-black/40 p-8 rounded-lg border border-white/5 flex items-center justify-center aspect-square shadow-inner">
                            <img :src="selectedItem.image512pxLink" :alt="selectedItem.name"
                                class="max-w-full max-h-full object-contain drop-shadow-[0_0_20px_rgba(255,255,255,0.1)]" />
                        </div>

                        <div class="flex flex-col gap-4">
                            <div class="bg-black/20 p-3 border border-white/5 rounded">
                                <div class="text-sm uppercase tracking-[0.2em] text-white/40 mb-1">Description</div>
                                <p class="text-sm leading-relaxed text-white/70 font-mono italic">
                                    {{ selectedItem.description }}
                                </p>
                            </div>

                            <div class="grid grid-cols-2 gap-2">
                                <div class="bg-white/5 p-2 rounded">
                                    <div class="text-sm uppercase text-white/30">Base Price</div>
                                    <div class="text-sm font-bold text-yellow-500">{{
                                        selectedItem.basePrice.toLocaleString() }} ₽</div>
                                </div>
                                <div class="bg-white/5 p-2 rounded">
                                    <div class="text-sm uppercase text-white/30">Average 24h</div>
                                    <div class="text-sm font-bold text-yellow-500">{{
                                        selectedItem.avg24hPrice?.toLocaleString() ?? '—' }} ₽</div>
                                </div>
                                <div class="bg-white/5 p-2 rounded border-l-2 border-red-900">
                                    <div class="text-sm uppercase text-white/30">Lowest 24h</div>
                                    <div class="text-sm font-bold text-white/80">{{
                                        selectedItem.low24hPrice?.toLocaleString() ?? '—' }} ₽</div>
                                </div>
                                <div class="bg-white/5 p-2 rounded border-l-2 border-emerald-900">
                                    <div class="text-sm uppercase text-white/30">Highest 24h</div>
                                    <div class="text-sm font-bold text-white/80">{{
                                        selectedItem.high24hPrice?.toLocaleString() ?? '—' }} ₽</div>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div v-if="hasCompat" class="mt-6 flex flex-col gap-4">
                        <div v-if="selectedItem.caliber || selectedAmmo.length" class="bg-black/20 p-3 border border-white/5 rounded">
                            <div class="text-sm uppercase tracking-[0.2em] text-white/40 mb-2">
                                Ammo <span v-if="selectedItem.caliber" class="text-emerald-500/70 font-mono normal-case tracking-normal ml-2">{{ selectedItem.caliber }}</span>
                            </div>
                            <div class="grid grid-cols-3 md:grid-cols-6 gap-2">
                                <button v-for="ammo in selectedAmmo" :key="ammo.id" @click="openRelated(ammo)"
                                    class="compat-chip" :title="ammo.name">
                                    <img :src="ammo.iconLink" class="w-10 h-10 object-contain" loading="lazy" />
                                    <span class="truncate w-full">{{ ammo.shortName }}</span>
                                </button>
                            </div>
                        </div>

                        <div v-if="selectedSlots.length" class="bg-black/20 p-3 border border-white/5 rounded">
                            <div class="text-sm uppercase tracking-[0.2em] text-white/40 mb-2">Compatible Attachments</div>
                            <details v-for="slot in selectedSlots" :key="slot.nameId"
                                class="group border-t border-white/5 first-of-type:border-t-0">
                                <summary class="flex items-center justify-between py-2 cursor-pointer list-none select-none">
                                    <span class="text-sm uppercase tracking-widest text-white/80">
                                        {{ slot.name }}
                                        <span v-if="slot.required" class="text-[10px] text-red-400/80 ml-2">REQUIRED</span>
                                    </span>
                                    <span class="text-xs font-mono text-white/30">
                                        {{ slot.items.length }} <span class="inline-block transition-transform group-open:rotate-90">›</span>
                                    </span>
                                </summary>
                                <div class="grid grid-cols-3 md:grid-cols-6 gap-2 pb-3">
                                    <button v-for="mod in slot.items" :key="mod.id" @click="openRelated(mod)"
                                        class="compat-chip" :title="mod.name">
                                        <img :src="mod.iconLink" class="w-10 h-10 object-contain" loading="lazy" />
                                        <span class="truncate w-full">{{ mod.shortName }}</span>
                                        <span v-if="mod.slots?.length" class="text-[9px] text-emerald-500/60">+{{ mod.slots.length }} slots</span>
                                    </button>
                                </div>
                            </details>
                        </div>

                        <div v-if="selectedFitsOn.length" class="bg-black/20 p-3 border border-white/5 rounded">
                            <div class="text-sm uppercase tracking-[0.2em] text-white/40 mb-2">
                                Fits On <span class="font-mono text-white/30 normal-case tracking-normal ml-2">{{ selectedFitsOn.length }}</span>
                            </div>
                            <div class="grid grid-cols-3 md:grid-cols-6 gap-2">
                                <button v-for="entry in visibleFitsOn" :key="entry.parent.id" @click="openRelated(entry.parent)"
                                    class="compat-chip" :title="`${entry.parent.name} (${entry.slot})`">
                                    <img :src="entry.parent.iconLink" class="w-10 h-10 object-contain" loading="lazy" />
                                    <span class="truncate w-full">{{ entry.parent.shortName }}</span>
                                    <span class="text-[9px] text-white/30 truncate w-full">{{ entry.slot }}</span>
                                </button>
                            </div>
                            <button v-if="selectedFitsOn.length > FITS_ON_PREVIEW && !showAllFitsOn" @click="showAllFitsOn = true"
                                class="btn btn-xs btn-ghost mt-2 text-white/50 uppercase tracking-widest">
                                Show all {{ selectedFitsOn.length }}
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </dialog>
    </div>
</template>

<style scoped>
.compat-chip {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 2px;
    padding: 6px 4px;
    background: rgba(255, 255, 255, 0.03);
    border: 1px solid rgba(255, 255, 255, 0.05);
    border-radius: 4px;
    font-size: 10px;
    font-family: monospace;
    text-transform: uppercase;
    color: rgba(255, 255, 255, 0.7);
    cursor: pointer;
    transition: background 0.15s, border-color 0.15s;
}

.compat-chip:hover {
    background: rgba(16, 185, 129, 0.1);
    border-color: rgba(16, 185, 129, 0.4);
    color: #fff;
}
</style>
