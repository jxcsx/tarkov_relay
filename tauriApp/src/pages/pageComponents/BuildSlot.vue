<script setup lang="ts">
// One level of the build tree: the slots of `node`, recursively rendering attached parts.
import { computed, inject } from 'vue';
import { bestPrice, type BuildNode, type BuilderData, type PriceSettings } from '../../modules/weaponData';

const props = defineProps<{
    node: BuildNode;
    data: BuilderData;
    conflicts: Set<string>;
    settings: PriceSettings;
    depth?: number;
}>();

const openPicker = inject<(node: BuildNode, slotNameId: string) => void>('openPicker')!;

const item = computed(() => props.data.items[props.node.id]);
const slots = computed(() => item.value?.slots ?? []);

function removePart(slotNameId: string) {
    delete props.node.children[slotNameId];
}

const fmtPct = (v: number) => `${v > 0 ? '+' : ''}${Math.round(v * 100)}%`;
const fmtNum = (v: number) => `${v > 0 ? '+' : ''}${Math.round(v * 10) / 10}`;
const fmtPrice = (v: number) => `${v.toLocaleString()} ₽`;
</script>

<template>
    <div class="flex flex-col" :class="(depth ?? 0) > 0 ? 'ml-5 pl-3 border-l border-white/10' : ''">
        <div v-for="slot in slots" :key="slot.nameId" class="flex flex-col">
            <div class="flex items-center gap-3 py-1.5 group">
                <div class="w-28 shrink-0 text-[10px] uppercase tracking-widest truncate"
                    :class="slot.required && !node.children[slot.nameId] ? 'text-red-400' : 'text-white/40'"
                    :title="slot.name">
                    {{ slot.name }}<span v-if="slot.required">*</span>
                </div>

                <template v-if="node.children[slot.nameId]">
                    <button @click="openPicker(node, slot.nameId)"
                        class="flex-1 min-w-0 flex items-center gap-3 px-2 py-1 rounded border transition-colors text-left"
                        :class="conflicts.has(node.children[slot.nameId].id)
                            ? 'border-red-500/60 bg-red-950/30 hover:bg-red-950/50'
                            : 'border-white/5 bg-white/[0.03] hover:bg-emerald-500/10 hover:border-emerald-500/40'">
                        <img :src="data.items[node.children[slot.nameId].id]?.iconLink"
                            class="w-9 h-9 object-contain shrink-0" loading="lazy" />
                        <div class="min-w-0 flex-1">
                            <div class="text-sm text-white/90 truncate">
                                {{ data.items[node.children[slot.nameId].id]?.name ?? node.children[slot.nameId].id }}
                            </div>
                            <div class="flex gap-3 text-[10px] font-mono text-white/40">
                                <span v-if="data.items[node.children[slot.nameId].id]?.ergonomics"
                                    :class="data.items[node.children[slot.nameId].id].ergonomics > 0 ? 'text-emerald-400' : 'text-red-400'">
                                    ERGO {{ fmtNum(data.items[node.children[slot.nameId].id].ergonomics) }}
                                </span>
                                <span v-if="data.items[node.children[slot.nameId].id]?.recoilModifier"
                                    :class="data.items[node.children[slot.nameId].id].recoilModifier < 0 ? 'text-emerald-400' : 'text-red-400'">
                                    RECOIL {{ fmtPct(data.items[node.children[slot.nameId].id].recoilModifier) }}
                                </span>
                                <span v-if="conflicts.has(node.children[slot.nameId].id)" class="text-red-400">CONFLICT</span>
                            </div>
                        </div>
                        <div class="text-xs font-mono text-yellow-500/80 shrink-0">
                            {{ bestPrice(data.items[node.children[slot.nameId].id], settings)
                                ? fmtPrice(bestPrice(data.items[node.children[slot.nameId].id], settings)!.price) : '—' }}
                        </div>
                    </button>
                    <button @click="removePart(slot.nameId)" title="Remove"
                        class="btn btn-xs btn-ghost text-white/30 hover:text-red-400 opacity-0 group-hover:opacity-100">✕</button>
                </template>

                <button v-else @click="openPicker(node, slot.nameId)"
                    class="flex-1 text-left px-3 py-2 rounded border border-dashed text-xs uppercase tracking-widest transition-colors"
                    :class="slot.required
                        ? 'border-red-500/40 text-red-400/70 hover:bg-red-500/10'
                        : 'border-white/10 text-white/30 hover:bg-white/5 hover:text-white/60'">
                    + Add <span class="normal-case tracking-normal opacity-60">({{ slot.allowed.length }})</span>
                </button>
            </div>

            <BuildSlot v-if="node.children[slot.nameId] && data.items[node.children[slot.nameId].id]?.slots.length"
                :node="node.children[slot.nameId]" :data="data" :conflicts="conflicts" :settings="settings"
                :depth="(depth ?? 0) + 1" />
        </div>
    </div>
</template>
