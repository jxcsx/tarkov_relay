<script setup lang="ts">
import { ref } from 'vue';

const nuclearConfirm = ref(false);
let resetTimeout: number | null = null;

const prepareReset = () => {
    nuclearConfirm.value = true;

    resetTimeout = window.setTimeout(() => {
        nuclearConfirm.value = false;
    }, 15000);
};

const cancelReset = () => {
    nuclearConfirm.value = false;
    if (resetTimeout) clearTimeout(resetTimeout);
};

const executeHardReset = () => {
    localStorage.clear();
    window.location.reload();
};
</script>

<template>
    <input type="checkbox" id="settingsModal" class="modal-toggle" />
    <div class="modal z-[1002] bg-black/90 backdrop-blur-sm select-none" role="dialog">
        <div class="modal-box bg-[#0d0d0d] border border-white/10 p-0 overflow-hidden rounded-none shadow-2xl max-w-md">

            <div class="flex justify-between items-center p-4 border-b border-white/10 bg-[#111] shadow-lg">
                <div class="flex items-center gap-3">
                    <div class="w-1 h-3 bg-green-600"></div>
                    <h3 class="text-sm font-black uppercase tracking-[0.2em] text-white/90">
                        Configuration
                    </h3>
                </div>
                <label for="settingsModal"
                    class="h-10 w-10 flex items-center justify-center text-white/20 hover:text-white hover:bg-red-900/40 transition-all border border-white/5 cursor-pointer">
                    ✕
                </label>
            </div>

            <div class="p-6 space-y-8">
                <section class="space-y-4">
                    <div class="flex items-center gap-2">
                        <span class="text-[10px] font-black text-green-500/50 uppercase tracking-[0.3em]">01 -
                            General</span>
                        <div class="h-[1px] flex-1 bg-white/5"></div>
                    </div>

                    <div
                        class="p-4 bg-white/[0.02] border border-white/5 space-y-3 transition-colors hover:border-white/10">
                        <div class="flex justify-between items-end">
                            <span class="text-[11px] font-bold uppercase text-white/60 tracking-wider">UI Marker
                                Scale</span>
                            <span class="text-xs font-mono text-green-500 italic">100%</span>
                        </div>
                        <input type="range" min="50" max="150" value="100"
                            class="range-custom w-full h-1 bg-white/10 appearance-none outline-none cursor-crosshair" />
                        <p class="text-[9px] font-mono text-white/20 uppercase tracking-tighter">[ Feature Under
                            Construction ]</p>
                    </div>
                </section>

                <section class="space-y-4">
                    <div class="flex items-center gap-2">
                        <span class="text-[10px] font-black text-red-500/50 uppercase tracking-[0.3em]">02 -
                            Maintenance</span>
                        <div class="h-[1px] flex-1 bg-white/5"></div>
                    </div>

                    <div :class="[
                        'p-4 border transition-all duration-500',
                        nuclearConfirm ? 'bg-red-950/20 border-red-500 shadow-[0_0_20px_rgba(239,68,68,0.1)]' : 'bg-white/[0.02] border-white/5'
                    ]">
                        <div class="flex items-start gap-4">
                            <div class="flex flex-col gap-1 flex-1">
                                <span class="text-[11px] font-black text-red-500 uppercase tracking-widest">Protocol:
                                    Nuclear</span>
                                <p class="text-[10px] text-white/40 leading-relaxed uppercase">
                                    {{ nuclearConfirm ? 'System override required. All local intelligence and session tokens will be purged.' : 'Clear all locally stored data and reset interface state.' }}
                                </p>
                            </div>
                        </div>

                        <div class="mt-6 flex flex-col gap-2">
                            <button v-if="!nuclearConfirm" @click="prepareReset"
                                class="w-full py-2 bg-red-500/10 border border-red-500/40 text-red-500 text-[10px] font-black tracking-[0.2em] hover:bg-red-500 hover:text-white transition-all uppercase">
                                Initiate Hard Reset
                            </button>

                            <div v-else class="space-y-2 animate-in fade-in slide-in-from-top-2 duration-300">
                                <button @click="executeHardReset"
                                    class="w-full py-2 bg-red-600 text-white text-[10px] font-black tracking-[0.2em] animate-pulse border border-red-400">
                                    Confirm Purge
                                </button>
                                <button @click="cancelReset"
                                    class="w-full py-2 text-[9px] font-bold text-white/30 hover:text-white transition-colors uppercase tracking-widest">
                                    Abort Operation
                                </button>
                            </div>
                        </div>
                    </div>
                </section>
            </div>
        </div>
    </div>
</template>

<style scoped>
/* Matching the Radio Modal range style */
.range-custom::-webkit-slider-thumb {
    -webkit-appearance: none;
    height: 12px;
    width: 6px;
    background: #16a34a;
    /* green-600 */
    cursor: pointer;
    box-shadow: 0 0 5px rgba(22, 163, 74, 0.4);
}

.range-custom::-moz-range-thumb {
    height: 12px;
    width: 6px;
    background: #16a34a;
    border: none;
    cursor: pointer;
}

/* Hard Reset Background Pulse when active */
@keyframes warning-pulse {
    0% {
        border-color: rgba(239, 68, 68, 0.2);
    }

    50% {
        border-color: rgba(239, 68, 68, 0.6);
    }

    100% {
        border-color: rgba(239, 68, 68, 0.2);
    }
}

.protocol-active {
    animation: warning-pulse 2s infinite;
}
</style>