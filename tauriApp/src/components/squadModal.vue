<script setup lang="ts">
import { socketJoinSquad } from '../modules/socket';
import { useSquadStore } from '../stores/useSquadStore';
import { ref, watch } from 'vue';
import { storeToRefs } from 'pinia';

const squadStore = useSquadStore();
const { players } = storeToRefs(squadStore);
const squadCode = ref<number>();

watch(() => squadStore.players, (newVal) => {
    console.log("MODAL DETECTED PLAYER CHANGE:", newVal.length);
}, { deep: true });

function joinSquad() {
    if (!squadCode.value) return;

    squadStore.setFrequency(squadCode.value);
    socketJoinSquad(squadCode.value);
}
</script>

<template>
    <input type="checkbox" id="squadModal" class="modal-toggle" />
    <div class="modal z-[1002]" role="dialog">
        <div class="modal-box relative bg-neutral-900/75 backdrop-blur-xl border border-base-content/20 shadow-2xl">

            <h3 class="text-lg font-bold select-none">Squad</h3>
            <div class="divider">Join</div>

            <div class="join w-full">
                <input v-model="squadCode" class="input input-sm join-item w-full font-mono focus:outline-none"
                    placeholder="ENTER FREQUENCY" type="number" min="1" @keyup.enter="joinSquad" />
                <button @click="joinSquad" class="btn btn-sm join-item btn-primary">
                    JOIN
                </button>
            </div>
            <div v-if="players.length > 0" class="divider">Active</div>
            <div class="flex flex-col gap-2 pt-2">
                <template v-if="players.length > 0">
                    <div v-for="player in players" :key="player.username"
                        class="flex items-center gap-3 p-2 bg-neutral-800/40 rounded-lg border border-white/5 mb-1 shadow-sm animate-fadein" :style="{ boxShadow: `0 0 10px ${player.color}33` }">

                        <div class="relative flex-shrink-0">
                            <div class="w-9 h-9 rounded-full border border-white/10 overflow-hidden flex items-center justify-center bg-neutral-900"
                                :style="{ boxShadow: `0 0 10px ${player.color}33` }">

                                <img v-if="player.avatar" :src="player.avatar" class="w-full h-full object-cover">
                                <span v-else class="text-xs font-black" :style="{ color: player.color }">
                                    {{ player.username.charAt(0).toUpperCase() }}
                                </span>
                            </div>

                            <div class="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full border-2 border-neutral-800"
                                :style="{ backgroundColor: player.color }"></div>
                        </div>

                        <div class="flex flex-col">
                            <div class="flex items-center gap-2">
                                <span class="text-[11px] font-black uppercase tracking-tight"
                                    :style="{ color: player.color }">
                                    {{ player.username }}
                                </span>
                                <span v-if="player.isLeader"
                                    class="text-[7px] bg-yellow-600/20 text-yellow-500 px-1 rounded border border-yellow-500/20 font-black">
                                    LD
                                </span>
                            </div>
                            <span class="text-[8px] opacity-40 font-mono tracking-widest leading-none">
                                PLAYER STATUS: ACTIVE
                            </span>
                        </div>
                    </div>
                </template>

                <div v-else class="text-[10px] italic opacity-30 px-2">
                    No active signal on frequency...
                </div>
            </div>

            <div class="modal-action">
                <div class="flex justify-between items-center w-full">
                    <label for="squadModal" class="btn btn-sm px-6">CLOSE</label>
                </div>
            </div>
        </div>
    </div>
</template>
