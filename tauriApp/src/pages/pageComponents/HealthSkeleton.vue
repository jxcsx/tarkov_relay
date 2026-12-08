<script setup lang="ts">
import { computed } from 'vue';

const props = defineProps<{
    healthData: { id: string, max: number, bodyPart: string }[]
}>();

const totalHP = computed(() => props.healthData.reduce((acc, p) => acc + p.max, 0));

const getLabelPosition = (name: string) => {
    const positions: Record<string, string> = {
        'head': 'top-[8%] left-[47.5%]',
        'thorax': 'top-[22%] left-[46.5%]',
        'stomach': 'top-[35%] left-[45.5%]',
        'left arm': 'top-[35%] left-[65%]',
        'right arm': 'top-[35%] left-[25%]',
        'left leg': 'bottom-[25%] left-[60%]',
        'right leg': 'bottom-[25%] left-[30%]',
    };
    return positions[name.toLowerCase()] || 'hidden';
};
</script>

<template>
    <div class="relative bg-[#1a1a1a]/60 border border-green-900/20 overflow-hidden group">
        <div class="absolute top-6 left-6 space-y-1">
            <div class="text-3xl">
                {{ totalHP }}<span class="text-base text-white/30 ml-1">/HP</span>
            </div>
        </div>

        <div class="relative h-full flex items-center justify-center translate-x-[-10%]">
            <img src="../../assets/images/bodyParts/background.webp" alt="Skeleton" class="w-full h-auto opacity-25" />

            <div v-for="part in healthData" :key="part.id"
                :class="['absolute group-hover:scale-105 transition-transform duration-500', getLabelPosition(part.bodyPart)]">
                <div class="flex flex-col gap-0.5">
                    <div class="flex flex-col items-center">
                        <span class="text-[10px] font-bold uppercase tracking-widest text-white">
                            {{ part.bodyPart }}
                        </span>
                        <span class="text-xl text-green-400 font-black leading-none mt-0.5">
                            {{ part.max }}
                        </span>
                    </div>
                </div>
            </div>
        </div>
    </div>
</template>