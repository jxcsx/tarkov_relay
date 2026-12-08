<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount, computed } from 'vue';
import { getTarkovTraders, type TarkovTrader } from '../../modules/tarkovFetch';

const tarkovTraders = ref<TarkovTrader[]>([]);
const loading = ref(true);
const currentTime = ref(Date.now());
let timerInterval: ReturnType<typeof setInterval>;

onMounted(async () => {
    loading.value = true;
    tarkovTraders.value = await getTarkovTraders();
    loading.value = false;

    timerInterval = setInterval(() => {
        currentTime.value = Date.now();
    }, 1000);
});

onBeforeUnmount(() => {
    clearInterval(timerInterval);
});

const getResetCountdown = (resetTimeISO: string) => {
    const target = new Date(resetTimeISO).getTime();
    const diff = target - currentTime.value;
    if (diff <= 0) return "00:00:00";

    const hours = Math.floor(diff / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    const seconds = Math.floor((diff % (1000 * 60)) / 1000);

    return [hours, minutes, seconds]
        .map(v => v.toString().padStart(2, '0'))
        .join(':');
};

const filteredTraders = computed(() => {
    const exclude = ['Radio station', 'Taran', 'Mr. Kerman', 'Voevoda', 'Fence', 'Lightkeeper', 'BTR Driver'];
    return tarkovTraders.value.filter(trader => !exclude.includes(trader.name));
});

const selectedTrader = ref<TarkovTrader | null>(null);
const traderModal = ref<HTMLDialogElement | null>(null);

const showDetailedModal = (item: TarkovTrader) => {
    selectedTrader.value = item;
    if (traderModal.value) {
        traderModal.value.showModal();
    }
};
</script>

<template>
    <div class="grid grid-cols-5 gap-4 bg-neutral-950 overflow-y-auto">
        <div v-for="trader in filteredTraders" :key="trader.name" class="flex flex-col items-center"
            @click="showDetailedModal(trader)">

            <div
                class="tarkov-trader-frame group relative w-[11.5rem] h-[14.5rem] border border-white/10 cursor-pointer">
                <div class="relative w-full h-[calc(100%-2rem)] overflow-hidden bg-neutral-950">
                    <img :src="trader.imageLink" :alt="trader.name"
                        class="w-full h-full object-cover grayscale-[0.2] group-hover:grayscale-0 group-hover:scale-105 transition-all duration-500" />

                    <div class="absolute inset-0 shadow-[inset_0_0_40px_rgba(0,0,0,0.7)] pointer-events-none"></div>
                    <div class="absolute bottom-0 w-full h-1/2 bg-gradient-to-t from-black/80 to-transparent"></div>
                </div>

                <div class="h-8 w-full bg-neutral-800 border-t border-white/10 flex items-center justify-center">
                    <span
                        class="text-sm font-medium text-white/60 group-hover:text-white uppercase transition-colors">
                        {{ trader.name }}
                    </span>
                </div>
            </div>

            <div class="flex justify-between w-[11.5rem] mt-1.5 px-0.5 font-mono">
                <div class="flex items-center gap-1.5 text-white/30 text-sm">
                    <font-awesome-icon :icon="['far', 'clock']" class="text-sm" />
                    <span
                        :class="{ 'text-tt-danger font-bold': getResetCountdown(trader.resetTime).startsWith('00:0') }">
                        {{ getResetCountdown(trader.resetTime) }}
                    </span>
                </div>
            </div>
        </div>

        <dialog ref="traderModal" class="modal bg-black/90 backdrop-blur-sm select-none">
            <div v-if="selectedTrader"
                class="modal-box bg-neutral-900 border border-white/10 !w-[90vw] !max-w-[75rem] h-[45rem] p-0 overflow-hidden rounded-none shadow-2xl">
                <div class="flex justify-between items-center p-4 border-b border-white/10 bg-neutral-950 shadow-lg">
                    <div class="flex items-center gap-4">
                        <div class="relative w-16 h-16 border-2 border-white/20 bg-black overflow-hidden group">
                            <img :src="selectedTrader.imageLink" :alt="selectedTrader.name"
                                class="w-full h-full object-cover grayscale-[0.3]" />
                            <div class="absolute inset-0 shadow-[inset_0_0_10px_rgba(0,0,0,0.8)]"></div>
                        </div>
                        <div class="flex flex-col">
                            <h3 class="text-3xl font-black uppercase tracking-tighter text-white leading-none">
                                {{ selectedTrader.name }}
                            </h3>
                        </div>
                    </div>
                    <form method="dialog" class="h-full">
                        <button
                            class="h-12 w-12 flex items-center justify-center text-white/20 hover:text-white hover:bg-red-900/20 transition-all border border-white/5">
                            <font-awesome-icon icon="xmark" class="text-xl" />
                        </button>
                    </form>
                </div>
                <div
                    class="p-8 h-[calc(100%-6rem)] overflow-y-auto tarkov-scroll-container bg-[url('./assets/images/dark-matter.png')]">
                    <div class="grid grid-cols-1 lg:grid-cols-2 gap-10 items-start">
                        <div class="flex flex-col gap-4">
                            <div class="flex items-center justify-between border-b border-tt-accent/30 pb-2 mb-2">
                                <span class="text-lg font-bold uppercase text-tt-accent tracking-widest">Available
                                    Offers</span>
                            </div>

                            <div class="grid gap-2">
                                <div v-for="(offer, index) in selectedTrader.cashOffers" :key="index"
                                    class="flex items-center gap-4 bg-neutral-900/60 max-w-[30rem] p-3 border border-white/5 hover:border-white/20 transition-all group">

                                    <div class="w-14 h-14 bg-black border border-white/10 p-1 shrink-0 relative">
                                        <img :src="offer.item.iconLink" class="w-full h-full object-contain" />
                                        <div class="absolute top-0 right-0 bg-black/80 px-1 text-xs text-white/40">LL-{{
                                            offer.minTraderLevel }}</div>
                                    </div>

                                    <div class="flex flex-col flex-grow min-w-0">
                                        <span
                                            class="text-sm text-white/90 font-bold uppercase truncate group-hover:text-white">
                                            {{ offer.item.name }}
                                        </span>
                                        <span class="text-xs text-tt-secaccent mt-1">
                                            {{ offer.item.basePrice?.toLocaleString() }} <span class="text-xs">{{
                                                selectedTrader.currency?.name }}</span>
                                        </span>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div class="flex flex-col gap-4">
                            <div class="flex items-center justify-between border-b border-tt-accent/30 pb-2 mb-2">
                                <span class="text-lg font-bold uppercase text-tt-accent tracking-widest">Barter
                                    Exchanges</span>
                            </div>
                            <div class="grid gap-4">
                                <div v-for="(barter, index) in selectedTrader.barters" :key="index"
                                    class="max-w-[30rem] bg-neutral-900/60 border border-white/5 hover:border-white/20 p-4 relative overflow-hidden">
                                    <div class="flex items-start gap-4 mb-4">
                                        <div class="w-14 h-14 bg-black border border-white/10 p-1 shrink-0 relative">
                                            <img :src="barter.rewardItems[0].item.iconLink"
                                                class="w-full h-full object-contain" />
                                            <div class="absolute top-0 right-0 bg-black/80 px-1 text-xs text-white/40">
                                                LL-{{
                                                    barter.level }}</div>
                                        </div>
                                        <div class="flex flex-col">
                                            <span class="text-xs text-tt-accent uppercase font-black">Trade
                                                Reward:</span>
                                            <span class="text-sm text-white uppercase font-bold">{{
                                                barter.rewardItems[0].item.name }}</span>
                                        </div>
                                    </div>

                                    <div class="bg-black/40 p-3 border-t border-white/10">
                                        <span
                                            class="text-xs text-white/20 uppercase tracking-[0.2em] block mb-2">Required
                                            items</span>
                                        <div class="flex flex-wrap gap-2">
                                            <div v-for="(req, reqIndex) in barter.requiredItems" :key="reqIndex"
                                                class="flex items-center gap-2 bg-neutral-900 border border-white/10 pr-2 group/req">
                                                <div class="w-8 h-8 bg-black p-1">
                                                    <img :src="req.item.iconLink"
                                                        class="w-full h-full object-contain" />
                                                </div>
                                                <div class="flex flex-col">
                                                    <span class="text-xs text-white/80 font-mono">x{{ req.count }} {{ req.item.name }}</span>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>

                    </div>
                </div>
            </div>
        </dialog>
    </div>
</template>

<style scoped>
.tarkov-trader-frame {
    background-color: #111;
    background-image: repeating-linear-gradient(45deg,
            transparent,
            transparent 2px,
            rgba(255, 255, 255, 0.02) 2px,
            rgba(255, 255, 255, 0.02) 4px);
    box-shadow: 0 4px 15px rgba(0, 0, 0, 0.5);
}

.tarkov-trader-frame:hover {
    border-color: rgba(255, 255, 255, 0.3);
    box-shadow: 0 0 20px rgba(255, 255, 255, 0.05);
}

.modal-box {
    max-width: 75rem !important;
    height: 40rem;
    max-height: 40rem !important;
}
</style>