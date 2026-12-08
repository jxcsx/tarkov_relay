<script setup lang="ts">

const emit = defineEmits<{
    (e: 'openPage', page: string): void
}>()

function open(page: string) {
    emit('openPage', page)
}
</script>

<template>
    <div class="fixed bottom-0 left-0 w-full h-10 bg-black/25 border-t border-tarkov-accent/45 backdrop-blur-sm z-[2000] shadow-2xl shadow-tarkov-accent select-none">
        <div class="flex items-center justify-between h-full px-4">

            <div class="flex items-center gap-2">
                <button @click="open('Dashboard')"
                    class="flex items-center px-3 h-10 text-sm text-white/60 hover:bg-tarkov-accent/45 hover:text-white transition-all uppercase">
                    <font-awesome-icon icon="bars" class="mr-1 opacity-50" />
                    <span>Main Menu</span>
                </button>
                <label for="identityModal"
                    class="flex items-center px-3 h-10 text-sm text-white/60 hover:bg-tarkov-accent/45 hover:text-white transition-all uppercase">
                    <font-awesome-icon icon="user" class="mr-1 opacity-50" />
                    <span>Identity</span>
                </label>
                <label for="squadModal"
                    class="flex items-center px-3 h-10 text-sm text-white/60 hover:bg-tarkov-accent/45 hover:text-white transition-all uppercase">
                    <font-awesome-icon :icon="['far', 'square-plus']" class="mr-1 opacity-50" />
                    <span>Squad</span>
                </label>
            </div>

            <div class="flex items-center">
                <button @click="open('tacMap')"
                    class="flex items-center px-3 h-10 text-sm text-white/60 hover:bg-tarkov-accent/45 hover:text-white transition-all uppercase">
                    <font-awesome-icon icon="map" class="mr-1 opacity-50" />
                    <span>Maps</span>
                </button>
                <button @click="open('wiki')"
                    class="flex items-center px-3 h-10 text-sm text-white/60 hover:bg-tarkov-accent/45 hover:text-white transition-all uppercase">
                    <font-awesome-icon icon="database" class="mr-1 opacity-50" />
                    <span>Wiki</span>
                </button>
                <button @click="open('builder')"
                    class="flex items-center px-3 h-10 text-sm text-white/60 hover:bg-tarkov-accent/45 hover:text-white transition-all uppercase">
                    <font-awesome-icon icon="screwdriver-wrench" class="mr-1 opacity-50" />
                    <span>Builder</span>
                </button>
                <button @click="open('itemWiki')"
                    class="flex items-center px-3 h-10 text-sm text-white/60 hover:bg-tarkov-accent/45 hover:text-white transition-all uppercase">
                    <font-awesome-icon icon="database" class="mr-1 opacity-50" />
                    <span>Items</span>
                </button>

                <label for="radioModal" class="flex items-center px-3 h-10 text-sm text-white/60 hover:bg-tarkov-accent/45 hover:text-white transition-all uppercase">
                    <font-awesome-icon icon="radio" class="mr-1 opacity-50" />
                </label>

                <label for="settingsModal" class="flex items-center px-3 h-10 text-sm text-white/60 hover:bg-tarkov-accent/45 hover:text-white transition-all uppercase">
                    <font-awesome-icon icon="cog" class="mr-1 opacity-50" />
                </label>
            </div>
        </div>
    </div>
</template>

<style scoped>
.tooltip::backdrop {
    background-color: beige;
}
</style>