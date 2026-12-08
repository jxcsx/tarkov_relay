const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const app = express();
const server = http.createServer(app);
const io = new Server(server, {
    cors: { origin: "*" }
});

//#region Socket stuff
const SQUAD_PMC_COLORS = ['#e6f13d', '#109856', '#68a3e5', '#eda38', '#803ca1'];
const MAX_SQUAD_SIZE = 5;

const MAX_USERNAME_LENGTH = 24;

const activePlayers = {};

const sanitizeUsername = (raw) => {
    const name = String(raw ?? '').replace(/[^\p{L}\p{N} _\-.]/gu, '').trim().slice(0, MAX_USERNAME_LENGTH);
    return name || `PMC_${Math.floor(Math.random() * 1000)}`;
};

// Make sure no two PMCs in the same squad share a name
const uniqueInSquad = (name, squadMembers) => {
    const taken = new Set(squadMembers.map(p => p.username.toLowerCase()));
    if (!taken.has(name.toLowerCase())) return name;
    let i = 2;
    while (taken.has(`${name}#${i}`.toLowerCase())) i++;
    return `${name}#${i}`;
};

const updateSquadMembers = (squadCode) => {
    if (!squadCode) return;
    //const squadCodeStr = squadCode.toString();
    const members = Object.values(activePlayers).filter(p => p.squadCode === squadCode);
    io.to(squadCode).emit('squad_update', members);
};

io.on('connection', (socket) => {
    console.log(`PMC connected: ${socket.id}`);

    socket.on('join_squad', ({ squadCode, username: rawUsername }) => {
        //const squadCodeStr = squadCode.toString();
        let username = sanitizeUsername(rawUsername);
        console.log(`${username} tries to join ${squadCode}`);
        const oldPlayerRecord = activePlayers[socket.id];
        if (oldPlayerRecord && oldPlayerRecord.squadCode) {
            const oldCode = oldPlayerRecord.squadCode;
            socket.leave(oldCode);
            delete activePlayers[socket.id];
            updateSquadMembers(oldCode);
        }
        const squadMembers = Object.values(activePlayers).filter(p => p.squadCode === squadCode);
        if (squadMembers.length >= MAX_SQUAD_SIZE) {
            socket.emit('error_message', 'SQUAD FULL: Maximum 5 PMCs allowed.');
            return;
        }
        username = uniqueInSquad(username, squadMembers);
        const takenColors = squadMembers.map(p => p.color);
        const assignedColor = SQUAD_PMC_COLORS.find(c => !takenColors.includes(c)) || SQUAD_PMC_COLORS[0];
        socket.join(squadCode);
        activePlayers[socket.id] = {
            username,
            avatar: null,
            squadCode: squadCode,
            color: assignedColor
        };
        updateSquadMembers(squadCode);
        socket.emit('init_player_state', { color: assignedColor, username });
    });

    socket.on('leave_squad', () => {
        const player = activePlayers[socket.id];
        if (player) {
            const oldCode = player.squadCode;
            socket.leave(oldCode);
            delete activePlayers[socket.id];
            updateSquadMembers(oldCode);
            console.log(`${player.username} left squad ${oldCode}`);
        }
    });

    socket.on('send_ping', (pingData) => {
        const player = activePlayers[socket.id];
        if (player && player.squadCode) {
            socket.to(player.squadCode).emit('receive_ping', {
                ...pingData,
                username: player.username,
                avatar: player.avatar,
                color: player.color
            });
        }
    });

    socket.on('send_draw', (drawData) => {
        const player = activePlayers[socket.id];
        if (player && player.squadCode) {
            socket.to(player.squadCode).emit('receive_draw', drawData);
        }
    });

    socket.on('disconnect', () => {
        const player = activePlayers[socket.id];
        if (player) {
            const code = player.squadCode;
            delete activePlayers[socket.id];
            io.to(code).emit('squad_update',
                Object.values(activePlayers).filter(p => p.squadCode === code)
            );
            console.log(`PMC disconnected: ${socket.id}`);
        }
    });
});
//#endregion

//#region Express setup
const PORT = 2018;

server.listen(PORT, () => {
    console.log(`Tarkov Relay listening on port ${PORT}`);
});
//#endregion