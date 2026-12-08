<script setup lang="ts">
import { getVersion } from '@tauri-apps/api/app';
import { ref, onMounted } from 'vue';
import { getCurrentWindow } from '@tauri-apps/api/window';
import { getSocketSignal } from '../modules/socket';

const socketSignal = getSocketSignal();
const socketId = ref<string | null>(socketSignal.id || null);
const socketActive = ref(socketSignal.connected);

const appVersion = ref<string>('');

const appWindow = getCurrentWindow();
const isFullscreen = ref(false);

async function minimizeWindow() {
    appWindow.minimize();
}

async function maximizeWindow() {
    isFullscreen.value = !isFullscreen.value;
    await appWindow.toggleMaximize();
}

async function closeWindow() {
    appWindow.close();
}

onMounted(async () => {
    appVersion.value = await getVersion();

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
});
</script>

<template>
    <div class="absolute top-0 right-0 flex gap-2 p-2 z-50">
        <button @click="minimizeWindow"
            class="w-10 h-8 flex items-center justify-center bg-neutral-100/0 outline-none border-none hover:bg-neutral-100/15 transition">
            <font-awesome-icon icon="window-minimize" />
        </button>
        <button @click="maximizeWindow"
            class="w-10 h-8 flex items-center justify-center bg-neutral-100/0 outline-none border-none hover:bg-neutral-100/15 transition">
            <font-awesome-icon :icon="isFullscreen ? 'window-restore' : 'window-maximize'" />
        </button>
        <button @click="closeWindow"
            class="w-10 h-8 flex items-center justify-center bg-neutral-100/0 outline-none border-none hover:bg-neutral-100/15 transition">
            <font-awesome-icon icon="square-xmark" />
        </button>
    </div>
    <div class="absolute top-12 right-2 hidden md:flex items-center gap-6 text-[10px] font-mono opacity-50 select-none">
        <span v-if="socketActive" class="font-bold text-green-500">
            SIGNAL: CONNECTED | UID: {{ socketId }}
        </span>
        <span v-else class="font-bold text-red-500">
            SIGNAL: DISCONNECTED
        </span>
        <span>v{{ appVersion }}_PRE-RELEASE</span>
    </div>
</template>