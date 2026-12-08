<script setup lang="ts">
import { ref, watch } from 'vue';
import { useUserStore, MAX_USERNAME_LENGTH } from '../stores/useUserStore';
import { updateSocketIdentity, currentUser } from '../modules/socket';

const userStore = useUserStore();
const input = ref(userStore.username ?? '');
const error = ref('');

watch(() => userStore.username, (name) => {
    input.value = name ?? '';
});

function save() {
    error.value = '';
    if (!userStore.setUsername(input.value)) {
        error.value = 'Please enter a valid name (letters, numbers, space, _ - .).';
        return;
    }
    updateSocketIdentity(userStore.username!);
}

function reset() {
    userStore.clearUsername();
    input.value = '';
}
</script>

<template>
    <input type="checkbox" id="identityModal" class="modal-toggle" />
    <div class="modal z-[1002]" role="dialog">
        <div class="modal-box relative bg-neutral-900/75 backdrop-blur-xl border border-base-content/20 shadow-2xl">
            <h3 class="text-lg font-bold select-none uppercase tracking-tighter">Identity</h3>
            <div class="divider"></div>

            <div class="flex flex-col gap-3">
                <div class="flex items-center gap-3 p-2 bg-neutral-800/40 rounded-lg border border-white/5 shadow-sm">
                    <div class="w-10 h-10 rounded-full border border-white/10 flex items-center justify-center bg-neutral-900 font-black"
                        :style="{ color: currentUser.color }">
                        {{ (userStore.username || currentUser.username).charAt(0).toUpperCase() }}
                    </div>
                    <div>
                        <div class="text-base font-bold text-white">{{ userStore.username || currentUser.username }}</div>
                        <div class="text-xs uppercase tracking-widest"
                            :class="userStore.hasUsername ? 'text-success' : 'opacity-40'">
                            {{ userStore.hasUsername ? 'Callsign set' : 'Random callsign' }}
                        </div>
                    </div>
                    <button v-if="userStore.hasUsername" @click="reset"
                        class="btn btn-xs btn-ghost ml-auto text-error">Reset</button>
                </div>

                <div class="join w-full">
                    <input v-model="input" :maxlength="MAX_USERNAME_LENGTH"
                        class="input input-sm join-item w-full font-mono focus:outline-none"
                        placeholder="ENTER USERNAME" @keyup.enter="save" />
                    <button @click="save" class="btn btn-sm join-item btn-primary">SAVE</button>
                </div>
                <p v-if="error" class="text-xs text-error">{{ error }}</p>
            </div>

            <div class="modal-action">
                <div class="flex justify-between items-center w-full">
                    <label for="identityModal" class="btn btn-sm px-6">CLOSE</label>
                </div>
            </div>
        </div>
    </div>
</template>
