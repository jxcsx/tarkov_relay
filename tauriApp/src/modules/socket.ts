import { io } from "socket.io-client";
import { reactive } from "vue";

const socket = io('http://localhost:2018/');

export function getSocketSignal() {
    return socket;
}

function initialUsername(): string {
    try {
        const saved = localStorage.getItem('tr_username');
        if (saved) return saved;
    } catch { /* ignore */ }
    return "PMC_" + Math.floor(Math.random() * 99);
}

export const currentUser = reactive({
    username: initialUsername(),
    avatar: null as string | null,
    color: '#ffffff'
});

let currentSquadId: number | null = null;

export function updateSocketIdentity(username: string) {
    currentUser.username = username;

    if (socket.connected && currentSquadId) {
        socket.emit('join_squad', {
            squadCode: currentSquadId,
            username: currentUser.username,
            avatar: currentUser.avatar
        });
    }
}

//#region socket main
socket.on('connect', () => {
    console.log(
        `%c[SOCKET] Connected`,
        'color: #22c55e; font-weight: bold;',
        socket.id
    );
});

socket.on('disconnect', (reason) => {
    console.warn('[SOCKET] Disconnected:', reason);
});

socket.on('connect_error', (err) => {
    console.error('[SOCKET] Connection failed:', err.message);
});

socket.on('receive_ping', (data) => {
    console.log('[PING RECEIVED]', data);
});

socket.on('init_player_state', (data) => {
    if (data.color) {
        currentUser.color = data.color;
    }
    if (data.username) {
        currentUser.username = data.username;
    }
});

socket.on('error_message', (msg) => {
    alert(msg);
});

socket.on('clear_all_pings', () => {

});
//#endregion

//#region socket functions
export function socketJoinSquad(id: number) {
    if (!id) return;
    currentSquadId = id;

    socket.emit('join_squad', {
        squadCode: id,
        username: currentUser.username,
        avatar: currentUser.avatar
    });
}
//#endregion