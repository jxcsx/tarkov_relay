<template>
    <canvas ref="canvas"></canvas>
</template>

<script setup>
import { onMounted, ref } from 'vue'

const canvas = ref(null)
let ctx, w, h
const flakes = []

function resize() {
    w = canvas.value.width = window.innerWidth
    h = canvas.value.height = window.innerHeight
}

function createFlakes() {
    for (let i = 0; i < 120; i++) {
        flakes.push({
            x: Math.random() * w,
            y: Math.random() * h,
            r: 1 + Math.random() * 3,
            s: 0.05 + Math.random() * 0.2,
            o: 0.3 + Math.random() * 0.7
        })
    }
}

function update() {
    ctx.clearRect(0, 0, w, h)
    ctx.fillStyle = 'white'

    flakes.forEach(f => {
        ctx.fillStyle = `rgba(255, 255, 255, ${f.o})`
        ctx.beginPath()
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2)
        ctx.fill()
        f.y += f.s
        if (f.y > h) f.y = -10
    })

    requestAnimationFrame(update)
}

onMounted(() => {
    ctx = canvas.value.getContext('2d')
    resize()
    createFlakes()
    update()
    window.addEventListener('resize', resize)
})
</script>

<style scoped>
canvas {
    position: fixed;
    inset: 0;
    pointer-events: none;
}
</style>