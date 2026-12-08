<script setup lang="ts">
import { ref, onMounted } from "vue";
import { getCurrentWindow } from '@tauri-apps/api/window';
import { getSocketSignal } from "../modules/socket";

const loading = ref(true);

const socketSignal = getSocketSignal();
const socketId = ref<string | null>(socketSignal.id || null);
const socketActive = ref(socketSignal.connected);

onMounted(async () => {
    loading.value = true;

    socketSignal.on('connect', () => {
        socketActive.value = true;
        socketId.value = socketSignal.id || null;
    });

    socketSignal.on('disconnect', () => {
        socketActive.value = false;
        socketId.value = null;
    });

    if (socketSignal.connected) {
        socketActive.value = true;
        socketId.value = socketSignal.id || null;
    }
    loading.value = false;
});

const emit = defineEmits<{
    (e: 'openPage', page: string): void
}>()

function open(page: string) {
    emit('openPage', page)
}

const appWindow = getCurrentWindow();
async function exit() {
    appWindow.close();
}
</script>

<template>
    <div class="w-full h-full flex flex-col gap-4">
        <div class="sticky top-[10rem] flex flex-col items-center justify-center gap-1 select-none">
            <div class="flex w-[45rem] bg-orange-400/45 shadow-2xl mb-4 text-black">
                <div class="flex items-center justify-center bg-black/20 px-4 py-2">
                    <font-awesome-icon icon="triangle-exclamation" class="text-2xl" />
                </div>
                <div class="flex flex-col justify-center px-4 py-2 leading-tight">
                    <p class="text-base uppercase font-bold">
                        Attention! This is the Alpha version of "Tarkov Relay"
                    </p>
                    <p class="opacity-90">
                        This Alpha version doesn't represent the final quality of the product. Thank you for your
                        understanding and support. Good luck!
                    </p>
                    <p class="opacity-90 text-xs">
                        This funny box will be here for the next 10 years!
                    </p>
                </div>
            </div>
            <button @click="open('tacMap')"
                class="h-10 mb-10 text-[3.5vw] text-white/60 hover:scale-110 hover:text-white transition-all uppercase">
                <span>Maps</span>
            </button>

            <button @click="open('wiki')"
                class="h-10 m-2 text-[3vw] text-white/60 hover:scale-110 hover:text-white transition-all uppercase">
                <span>Wiki</span>
            </button>
            <button @click="open('itemWiki')"
                class="h-10 m-2 text-[3vw] text-white/60 hover:scale-110 hover:text-white transition-all uppercase">
                <span>Items</span>
            </button>
            <button @click="open('builder')"
                class="h-10 m-2 text-[3vw] text-white/60 hover:scale-110 hover:text-white transition-all uppercase">
                <span>Builder</span>
            </button>
            <button @click="exit"
                class="h-10 mt-10 text-[2.5vw] text-white/60 hover:scale-110 hover:text-white transition-all uppercase">
                <span>Exit</span>
            </button>
        </div>
    </div>
</template>