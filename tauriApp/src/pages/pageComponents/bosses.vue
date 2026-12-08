<script setup lang="ts">
import { ref, onMounted, computed } from 'vue';
import { getTarkovBosses, type TarkovBosses } from '../../modules/tarkovFetch';
import { bossData } from '../../constants/tarkovBossData';
import HealthSkeleton from './HealthSkeleton.vue';

const tarkovbosses = ref<TarkovBosses[]>([]);
const loading = ref(true);

onMounted(async () => {
    loading.value = true;
    tarkovbosses.value = await getTarkovBosses();
    loading.value = false;
    console.log(tarkovbosses);
});

interface EnhancedBoss extends TarkovBosses {
    squad: TarkovBosses[];
}

const groupedBosses = computed<EnhancedBoss[]>(() => {
    const allBosses = tarkovbosses.value;
    const followerIds = Object.values(BOSS_GROUPS).flat();

    return allBosses
        .filter(boss => !followerIds.includes(boss.id) && boss.name !== 'AF')
        .map(boss => {
            const followerNames = BOSS_GROUPS[boss.id];
            const squad = followerNames
                ? allBosses.filter(b => followerNames.includes(b.id))
                : [];

            return {
                ...boss,
                squad
            };
        });
});

const BOSS_GROUPS: Record<string, string[]> = {
    'bossKnight': ['followerBigPipe', 'followerBirdEye'],
    'bossBully': ['followerBully'],
    'sectantPriest': ['sectantWarrior'],
    'bossKojaniy': ['followerKojaniy'],
    'bossZryachiy': ['followerZryachiy'],
    'bossSanitar': ['followerSanitar'],
    'bossGluhar': ['followerGluharAssault', 'followerGluharSecurity', 'followerGluharScout'],
    'bossBoar': ['followerBoar', 'followerBoarClose1', 'followerBoarClose2', 'bossBoarSniper'],
    'bossKolontay': ['followerKolontayAssault', 'followerKolontaySecurity'],
    'AF': ['AF'],

};

const BOSS_SQUAD_MULTIPLIER: Record<string, number> = {
    'bossBully': 4,
    'bossKojaniy': 2,
};

const BOSS_SQUAD_DISPLAY_OVERRIDES: Record<string, string[]> = {
    'bossBoar': ['4 follower Scout', '2 follower Security', '4 follower Assault']
};

const getSquadMemberLabel = (bossId: string, memberName: string) => {
    const multiplier = BOSS_SQUAD_MULTIPLIER[bossId];
    return multiplier ? `${multiplier} ${memberName}` : memberName;
};

const getSquadDisplayLabels = (bossId: string, squad: TarkovBosses[]) => {
    const override = BOSS_SQUAD_DISPLAY_OVERRIDES[bossId];
    if (override) return override;
    return squad.map(member => getSquadMemberLabel(bossId, member.name));
};

const selectedBoss = ref<EnhancedBoss | null>(null);
const bossModal = ref<HTMLDialogElement | null>(null);

const showDetailedModal = (item: EnhancedBoss) => {
    selectedBoss.value = item;
    if (bossModal.value) {
        bossModal.value.showModal();
    }
};

const selectedBossInfo = computed(() => {
    if (!selectedBoss.value) return null;

    return bossData.find(b => b.boss === selectedBoss.value?.name) || {
        desc: "No data available",
        behavior: "No behavioral data recorded.",
        healthImg: "",
        tactics: "No tactical data recorded."
    };
});
</script>

<template>
    <div class="grid grid-cols-6 gap-1 bg-[#0a0a0a] overflow-y-auto p-4 custom-scrollbar">
        <div v-for="boss in groupedBosses" :key="boss.name" class="flex flex-col items-center group"
            @click="showDetailedModal(boss)">

            <div class="tarkov-trader-frame relative w-32 h-46 border border-white/10 cursor-pointer overflow-hidden">
                <div class="relative w-32 h-32 overflow-hidden bg-[#111]">
                    <img :src="boss.imagePortraitLink" :alt="boss.name"
                        class="w-32 h-32 object-cover grayscale-[0.2] group-hover:grayscale-0 group-hover:scale-105 transition-all duration-500" />

                    <div class="absolute inset-0 shadow-[inset_0_0_40px_rgba(0,0,0,0.7)] pointer-events-none"></div>
                    <div class="absolute bottom-0 w-full h-1/2 bg-gradient-to-t from-black/80 to-transparent"></div>

                    <div v-if="boss.squad?.length"
                        class="absolute top-2 right-2 bg-red-900/80 border border-red-500/50 px-2 py-0.5 text-[10px] font-bold text-white uppercase tracking-widest">
                        Hostile Squad
                    </div>
                </div>
                <div
                    class="h-12 w-full bg-[#161616] border-t border-white/10 flex flex-col items-center justify-center">
                    <span
                        class="text-[14px] font-black text-white/60 group-hover:text-white uppercase tracking-[0.15em] transition-colors">
                        {{ boss.name }}
                    </span>
                </div>
            </div>
        </div>

        <dialog ref="bossModal" class="modal bg-black/90 backdrop-blur-sm select-none">
            <div v-if="selectedBoss"
                class="modal-box bg-[#0d0d0d] border border-white/10 !w-[90vw] !max-w-[75rem] h-[45rem] p-0 overflow-hidden rounded-none shadow-2xl">

                <div class="flex justify-between items-center p-4 border-b border-white/10 bg-[#111] shadow-lg">
                    <div class="flex items-center gap-4">
                        <div class="relative w-16 h-16 border-2 border-white/20 bg-black overflow-hidden shrink-0">
                            <img :src="selectedBoss.imagePortraitLink" :alt="selectedBoss.name"
                                class="w-full h-full object-cover" />
                            <div class="absolute inset-0 shadow-[inset_0_0_10px_rgba(0,0,0,0.8)]"></div>
                        </div>

                        <div class="flex flex-col">
                            <h3 class="text-3xl font-black uppercase tracking-tighter text-white leading-none">
                                {{ selectedBoss.name }}
                            </h3>
                        </div>
                    </div>

                    <form method="dialog">
                        <button
                            class="h-12 w-12 flex items-center justify-center text-white/20 hover:text-white hover:bg-red-900/20 transition-all border border-white/5">✕</button>
                    </form>
                </div>

                <div class="p-8 h-[calc(100%-6rem)] overflow-y-auto tarkov-scroll-container">
                    <div class="grid grid-cols-1 lg:grid-cols-2 gap-10 items-start">

                        <div class="flex flex-col gap-6">
                            <div class="flex flex-col gap-4">
                                <div class="border-l-2 border-[#dbd3a3] pl-3">
                                    <h4 class="text-[#dbd3a3] uppercase font-black tracking-widest text-sm">Combat
                                        Behavior</h4>
                                </div>
                                <div
                                    class="bg-[#1a1a1a]/60 p-4 border border-white/5 font-mono text-xs leading-relaxed text-white/70">
                                    {{ selectedBossInfo?.behavior }}
                                </div>

                                <div class="border-l-2 border-red-600 pl-3 mt-2">
                                    <h4 class="text-red-500 uppercase font-black tracking-widest text-sm">
                                        Followers/Squad</h4>
                                </div>
                                <div class="bg-[#1a1a1a]/60 p-4 border border-white/5 flex flex-col gap-3">
                                    <div v-if="selectedBoss.squad && selectedBoss.squad.length > 0"
                                        class="flex flex-col gap-2">
                                        <div v-for="label in getSquadDisplayLabels(selectedBoss.id, selectedBoss.squad)"
                                            :key="label"
                                            class="flex items-center gap-3 bg-black/40 p-2 border border-white/5 group">

                                            <div class="w-1.5 h-1.5 bg-red-600 shadow-[0_0_5px_rgba(220,38,38,0.8)]">
                                            </div>

                                            <span
                                                class="text-xs font-mono uppercase text-white/80 group-hover:text-red-400 transition-colors">
                                                {{ label }}
                                            </span>
                                        </div>
                                    </div>

                                    <div v-else
                                        class="text-xs font-mono text-white/30 italic uppercase tracking-widest">
                                        No subordinates detected. Unit operates solo.
                                    </div>
                                </div>
                            </div>

                            <div class="border border-white/10 p-1 bg-black shadow-inner">
                                <img :src="selectedBoss.imagePosterLink" :alt="selectedBoss.name"
                                    class="w-full h-auto grayscale-[0.2]" />
                            </div>
                        </div>

                        <div class="flex flex-col gap-6">
                            <div class="border-l-2 border-white/40 pl-3">
                                <h4 class="text-white/80 uppercase font-black tracking-widest text-sm">Personnel
                                    Description</h4>
                            </div>
                            <div
                                class="bg-[#1a1a1a]/60 p-4 border border-white/5 font-mono text-xs leading-relaxed text-white/60 italic">
                                "{{ selectedBossInfo?.desc }}"
                            </div>

                            <div class="border-l-2 border-green-600 pl-3 mt-2">
                                <h4 class="text-green-500 uppercase font-black tracking-widest text-sm">Vitals</h4>
                            </div>
                            <HealthSkeleton :healthData="selectedBoss.health" />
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
    transition: all 0.3s ease;
}

.tarkov-trader-frame:hover {
    border-color: rgba(219, 211, 163, 0.4);
    box-shadow: 0 0 20px rgba(219, 211, 163, 0.05);
}

.modal-box::after {
    content: "";
    position: absolute;
    inset: 0;
    background: linear-gradient(rgba(18, 16, 16, 0) 50%, rgba(0, 0, 0, 0.1) 50%),
        linear-gradient(90deg, rgba(255, 0, 0, 0.01), rgba(0, 255, 0, 0.01), rgba(0, 0, 255, 0.01));
    background-size: 100% 3px, 3px 100%;
    pointer-events: none;
    z-index: 50;
}
</style>
