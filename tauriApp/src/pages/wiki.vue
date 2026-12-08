<script setup lang="ts">
import { ref, onMounted } from 'vue';
// queries
import {
    getTarkovBosses,
    type TarkovBosses,
    getTarkovTraders,
    type TarkovTrader
} from '../modules/tarkovFetch';
// wikiPages
import traders from './pageComponents/traders.vue';
import bosses from './pageComponents/bosses.vue';

const loading = ref(true);

const tarkovBosses = ref<TarkovBosses[]>([]);
const tarkovTrader = ref<TarkovTrader[]>([]);

onMounted(async () => {
    loading.value = true;
    tarkovBosses.value = await getTarkovBosses();
    tarkovTrader.value = await getTarkovTraders();
    loading.value = false;
});

const wikiPages = {
    traders,
    bosses
};

const currentPage = ref<keyof typeof wikiPages | "">("");

function openPage(name: string) {
    currentPage.value = name as keyof typeof wikiPages;
}
</script>

<template>
    <div class="flex flex-col h-full w-full overflow-hidden select-none">
        <div class="flex flex-col md:flex-row justify-between items-center gap-4 mb-6 border-b border-white/5 pb-4">
            <div>
                <h1 class="text-2xl uppercase tracking-[0.2em] font-black text-white ml-6">// Wiki</h1>
            </div>

            <div class="flex items-center gap-2 w-full max-w-[40rem]">
                <button @click="openPage('traders')" :disabled="loading"
                    class="btn btn-sm btn-outline border-white/10 hover:bg-white/5 text-white uppercase tracking-widest text-xs">Traders</button>
                <button @click="openPage('bosses')" :disabled="loading"
                    class="btn btn-sm btn-outline border-white/10 hover:bg-white/5 text-white uppercase tracking-widest text-xs">Bosses</button>

                <div class="relative flex-1">
                    <input type="text" placeholder="SEARCH_DATABASE..."
                        class="input input-bordered w-full bg-black/50 ..." />
                </div>
            </div>
        </div>


        <div v-if="loading" class="flex-1 flex flex-col items-center justify-center">
            <div class="loading loading-square loading-lg"></div>
            <p class="text-xs mt-4 tracking-[0.5em] animate-pulse">SYNCHRONIZING...</p>
        </div>
        <transition name="fade">
            <component v-if="currentPage !== ''" :is="wikiPages[currentPage]" class="h-full" />
        </transition>
    </div>
</template>