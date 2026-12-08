<script setup lang="ts">
import { onMounted, ref } from "vue";
// Components
import WindowsButtons from "./components/windowsButtons.vue";
import SettingsModal from "./components/settingsModal.vue";
import SnowFall from "./components/snowFall.vue";
import sideBar from "./components/sideBar.vue";
import SquadModal from "./components/squadModal.vue";
import IdentityModal from "./components/identityModal.vue";
// Pages
import Dashboard from "./pages/dashboard.vue";
import tacMap from "./pages/tacMap.vue";
import itemWiki from "./pages/itemWiki.vue";
import wiki from "./pages/wiki.vue";
import builder from "./pages/builder.vue";

async function checkInternet() {
  try {
    await fetch('1.1.1.1');
    return true;
  } catch (error) {
    return false;
  }
}

onMounted(async () => {
  const online = await checkInternet();
  if (online) {
    isConnected.value = true;
    console.log("Online");
  } else {
    isConnected.value = false;
    console.log("Offline");
  }
  setInterval(async () => {
    const online = await checkInternet();
    if (online) {
      isConnected.value = true;
      console.log("Online");
    } else {
      isConnected.value = false;
      console.log("Offline");
    }
  }, 10000);
});

const isConnected = ref(false);
const isLoading = ref(true);
const isLoadingActive = ref(false);

const loadingMessages = [
  "Loading forever and ever and ever and ever...",
  "When are they going to invent instant loading..?",
  "Apologies! Scav ran away with your data. Catching and loading...",
  "Escaping From Reality now loading...",
  "Counting your Roubles..."
];

const loadingText = ref(loadingMessages[0]);

onMounted(() => {
  let i = 0;

  const interval = setInterval(() => {
    i++;
    if (i < loadingMessages.length) {
      loadingText.value = loadingMessages[i];
    } else {
      clearInterval(interval);
    }
  }, 2000);

  setTimeout(() => {
    isLoading.value = false;
  }, loadingMessages.length * 2000 + 500);
});

const pages = {
  Dashboard,
  tacMap,
  itemWiki,
  wiki,
  builder
};

const currentPage = ref<keyof typeof pages>("Dashboard");

function openPage(name: string) {
  currentPage.value = name as keyof typeof pages;
}
</script>

<template>
  <SnowFall />

  <transition name="fade">
    <div v-if="!isConnected" key="offline-banner"
      class="fixed inset-0 z-100 flex items-center justify-center bg-black/85 backdrop-blur-xl">
      <p class="text-xl font-medium select-none">You are currently offline. Tarkov Relay currently wont work without an
        internet
        connection.</p>
    </div>
  </transition>

  <transition name="fade">
    <div v-if="isLoading && isLoadingActive" key="loader"
      class="fixed inset-0 z-150 flex items-center justify-center bg-black/85 backdrop-blur-xl select-none"
      data-tauri-drag-region>
      <div class="flex flex-col items-center gap-4 animate-fadein">
        <div class="text-6xl font-bold tracking-widest opacity-60">Tarkov Relay</div>
        <span class="loading loading-spinner loading-lg text-neutral-600"></span>
        <p class="text-xl opacity-40">{{ loadingText }}</p>
      </div>
    </div>
  </transition>

  <transition name="fade">
    <div class="drawer lg:drawer-open">
      <input id="sideBar:main" type="checkbox" class="drawer-toggle" />
      <div class="drawer-content flex flex-col h-screen overflow-hidden">
        <nav class="navbar w-full flex-none grid grid-cols-3 items-center" data-tauri-drag-region>
          <div class="flex-none w-[120px]" data-tauri-drag-region></div>

          <div class="text-center select-none font-bold uppercase tracking-widest text-lg opacity-50"
            data-tauri-drag-region>
            Tarkov Relay
          </div>

          <div class="flex justify-end">
            <WindowsButtons />
          </div>
        </nav>

        <main class="flex-1 min-h-0 relative mb-[40px]">
          <transition name="fade">
            <component :is="pages[currentPage]" @openPage="openPage" class="h-full" />
          </transition>

          <SettingsModal />
          <SquadModal />
          <IdentityModal />
        </main>
      </div>

      <sideBar @openPage="openPage" />
    </div>
  </transition>
</template>

<style scoped>
/* Tailwind CSS is being used for styling */
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.4s ease, transform 0.4s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
  transform: scale(0.98);
}

.fade-enter-to,
.fade-leave-from {
  opacity: 1;
  transform: scale(1);
}
</style>