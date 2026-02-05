const express = require('express');
const http = require('http');
const socketIO = require('socket.io');
const path = require('path');

const app = express();
const server = http.createServer(app);
const io = socketIO(server, {
    cors: {
        origin: "*",
        methods: ["GET", "POST"]
    }
});

// Serve static files
app.use(express.static(path.join(__dirname)));

// Game configuration
const CANVAS_WIDTH = 1000;
const CANVAS_HEIGHT = 800;
const SAFE_ZONE_INITIAL_RADIUS = 300;
const SAFE_ZONE_MIN_RADIUS = 50;
const ZONE_PHASE_DURATION = 30000; // 30 seconds

// Game state
const gameState = {
    players: new Map(),
    zonePhase: 0,
    phaseStartTime: Date.now(),
    safeZone: {
        x: CANVAS_WIDTH / 2,
        y: CANVAS_HEIGHT / 2,
        radius: SAFE_ZONE_INITIAL_RADIUS,
        minRadius: SAFE_ZONE_MIN_RADIUS
    }
};

// Player class
class Player {
    constructor(id, x, y) {
        this.id = id;
        this.x = x;
        this.y = y;
        this.vx = 0;
        this.vy = 0;
        this.targetX = x;
        this.targetY = y;
        this.health = 100;
        this.maxHealth = 100;
        this.alive = true;
        this.radius = 15;
        this.lastUpdateTime = Date.now();
    }

    update(deltaTime, safeZone) {
        if (!this.alive) return;

        // Apply velocity with friction
        this.x += this.vx;
        this.y += this.vy;
        this.vx *= 0.95;
        this.vy *= 0.95;

        // Boundary collision
        if (this.x - this.radius < 0) {
            this.x = this.radius;
            this.vx = 0;
        }
        if (this.x + this.radius > CANVAS_WIDTH) {
            this.x = CANVAS_WIDTH - this.radius;
            this.vx = 0;
        }
        if (this.y - this.radius < 0) {
            this.y = this.radius;
            this.vy = 0;
        }
        if (this.y + this.radius > CANVAS_HEIGHT) {
            this.y = CANVAS_HEIGHT - this.radius;
            this.vy = 0;
        }

        // Safe zone damage
        const distance = Math.sqrt(
            Math.pow(this.x - safeZone.x, 2) + Math.pow(this.y - safeZone.y, 2)
        );
        if (distance + this.radius > safeZone.radius) {
            this.takeDamage(0.5);
        }
    }

    takeDamage(amount) {
        if (!this.alive) return;
        this.health = Math.max(0, this.health - amount);
        if (this.health <= 0) {
            this.alive = false;
        }
    }

    toJSON() {
        return {
            id: this.id,
            x: Math.round(this.x * 100) / 100,
            y: Math.round(this.y * 100) / 100,
            health: Math.round(this.health),
            alive: this.alive,
            radius: this.radius
        };
    }
}

// Socket.io connection handler
io.on('connection', (socket) => {
    console.log(`New player connected: ${socket.id}`);

    // Spawn new player at random location away from center
    let x, y, distance;
    do {
        x = Math.random() * CANVAS_WIDTH;
        y = Math.random() * CANVAS_HEIGHT;
        distance = Math.sqrt(
            Math.pow(x - CANVAS_WIDTH / 2, 2) + Math.pow(y - CANVAS_HEIGHT / 2, 2)
        );
    } while (distance < 100);

    const player = new Player(socket.id, x, y);
    gameState.players.set(socket.id, player);

    // Send initial game state to new player
    socket.emit('init', {
        playerId: socket.id,
        canvasWidth: CANVAS_WIDTH,
        canvasHeight: CANVAS_HEIGHT,
        players: Array.from(gameState.players.values()).map(p => p.toJSON()),
        safeZone: gameState.safeZone,
        zonePhase: gameState.zonePhase
    });

    // Notify other players of new player
    socket.broadcast.emit('playerJoined', player.toJSON());

    // Handle player movement input
    socket.on('move', (input) => {
        const player = gameState.players.get(socket.id);
        if (player && player.alive) {
            player.vx = input.vx;
            player.vy = input.vy;
            player.targetX = input.targetX;
            player.targetY = input.targetY;
        }
    });

    // Handle disconnection
    socket.on('disconnect', () => {
        console.log(`Player disconnected: ${socket.id}`);
        gameState.players.delete(socket.id);
        io.emit('playerLeft', socket.id);
    });
});

// Game update loop
setInterval(() => {
    const deltaTime = 16; // ~60 FPS

    // Update zone
    const timeSincePhaseStart = Date.now() - gameState.phaseStartTime;
    if (timeSincePhaseStart > ZONE_PHASE_DURATION) {
        gameState.zonePhase++;
        gameState.phaseStartTime = Date.now();
    }

    const shrinkRate = (SAFE_ZONE_INITIAL_RADIUS - SAFE_ZONE_MIN_RADIUS) / ZONE_PHASE_DURATION;
    gameState.safeZone.radius = Math.max(
        SAFE_ZONE_MIN_RADIUS,
        SAFE_ZONE_INITIAL_RADIUS - (gameState.zonePhase * 50) - (timeSincePhaseStart * shrinkRate)
    );

    // Update all players
    gameState.players.forEach(player => {
        player.update(deltaTime, gameState.safeZone);
    });

    // Check collisions between players
    const playersArray = Array.from(gameState.players.values());
    for (let i = 0; i < playersArray.length; i++) {
        for (let j = i + 1; j < playersArray.length; j++) {
            const p1 = playersArray[i];
            const p2 = playersArray[j];
            if (p1.alive && p2.alive) {
                const dx = p2.x - p1.x;
                const dy = p2.y - p1.y;
                const distance = Math.sqrt(dx * dx + dy * dy);
                if (distance < p1.radius + p2.radius) {
                    p1.takeDamage(5);
                    p2.takeDamage(5);
                }
            }
        }
    }

    // Broadcast game state to all clients
    io.emit('gameState', {
        players: playersArray.map(p => p.toJSON()),
        safeZone: gameState.safeZone,
        zonePhase: gameState.zonePhase
    });

    // Check win condition (only 1 player alive or 0 players)
    const alivePlayers = playersArray.filter(p => p.alive);
    if (alivePlayers.length <= 1 && playersArray.length > 1) {
        io.emit('gameOver', {
            winner: alivePlayers[0]?.id || null,
            players: playersArray.map(p => p.toJSON())
        });
    }
}, 16);

// Start server
const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
    console.log(`🎮 Battle Royale Server running on http://localhost:${PORT}`);
});
