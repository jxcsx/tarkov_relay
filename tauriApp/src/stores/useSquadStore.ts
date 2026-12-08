import { defineStore } from 'pinia';
import { ref } from 'vue';
import { getSocketSignal, currentUser } from '../modules/socket';

export const useSquadStore = defineStore('squad', () => {
    const socket = getSocketSignal();
    const players = ref<any[]>([]);
    const currentFrequency = ref<number | null>(null);

    const handleUpdate = (data: any) => {
        console.log("REACTIVE UPDATE:", data);
        players.value = [...(Array.isArray(data) ? data : (data.players || []))];
    };

    const initListeners = () => {
        socket.off('init_player_state');
        socket.off('squad_update', handleUpdate);
        //socket.on('squad_update', handleUpdate);

        socket.on('squad_update', (data: any) => {
            console.log("SQUAD UPDATE RECEIVED:", data);
            players.value = [...(Array.isArray(data) ? data : (data.players || []))];
        });

        socket.on('init_player_state', (data: any) => {
            if (data.color) currentUser.color = data.color;
        });
    };

    if (socket.connected) {
        initListeners();
    } else {
        socket.on('connect', () => {
            console.log("Socket connected, initializing listeners...");
            initListeners();
        });
    }

    function setFrequency(code: number) {
        players.value = [];
        currentFrequency.value = code;
    }

    function leaveSquad() {
        socket.emit('leave_squad');
        players.value = [];
        currentFrequency.value = null;
    }

    return { players, currentFrequency, setFrequency, leaveSquad };
});