// Multiplayer game with Socket.io

class Game {
    constructor() {
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');
        
        // Game state
        this.gameState = 'connecting'; // connecting, playing, gameOver
        this.playerId = null;
        this.players = new Map();
        this.safeZone = null;
        this.zonePhase = 0;
        this.running = true;
        this.canvasWidth = 1000;
        this.canvasHeight = 800;
        
        // Set canvas size
        this.canvas.width = this.canvasWidth;
        this.canvas.height = this.canvasHeight;
        
        // Input handling
        this.keys = {};
        this.mouseX = this.canvasWidth / 2;
        this.mouseY = this.canvasHeight / 2;
        this.setupControls();
        
        // Connect to server
        this.socket = io();
        this.setupSocketListeners();
        
        // Start game loop
        this.gameLoop();
    }
    
    setupSocketListeners() {
        // Initial connection with game state
        this.socket.on('init', (data) => {
            this.playerId = data.playerId;
            this.canvasWidth = data.canvasWidth;
            this.canvasHeight = data.canvasHeight;
            this.safeZone = data.safeZone;
            this.zonePhase = data.zonePhase;
            
            // Initialize players map
            data.players.forEach(playerData => {
                this.players.set(playerData.id, playerData);
            });
            
            this.gameState = 'playing';
            console.log(`Connected with ID: ${this.playerId}`);
            document.getElementById('score').textContent = 'Connected!';
        });
        
        // Receive game state updates
        this.socket.on('gameState', (data) => {
            if (this.gameState !== 'gameOver') {
                this.safeZone = data.safeZone;
                this.zonePhase = data.zonePhase;
                
                // Update players
                data.players.forEach(playerData => {
                    this.players.set(playerData.id, playerData);
                });
            }
        });
        
        // New player joined
        this.socket.on('playerJoined', (playerData) => {
            this.players.set(playerData.id, playerData);
        });
        
        // Player disconnected
        this.socket.on('playerLeft', (playerId) => {
            this.players.delete(playerId);
        });
        
        // Game over
        this.socket.on('gameOver', (data) => {
            this.gameState = 'gameOver';
            this.winner = data.winner;
            console.log(`Game Over! Winner: ${this.winner}`);
        });
        
        // Connection error
        this.socket.on('connect_error', (error) => {
            console.error('Connection error:', error);
            document.getElementById('score').textContent = 'Connection Error';
        });
    }
    
    setupControls() {
        window.addEventListener('keydown', (e) => {
            this.keys[e.key] = true;
        });
        
        window.addEventListener('keyup', (e) => {
            this.keys[e.key] = false;
        });
        
        this.canvas.addEventListener('mousemove', (e) => {
            const rect = this.canvas.getBoundingClientRect();
            this.mouseX = e.clientX - rect.left;
            this.mouseY = e.clientY - rect.top;
        });
    }
    
    update() {
        if (this.gameState !== 'playing') return;
        
        // Calculate player velocity based on input
        let vx = 0;
        let vy = 0;
        
        if (this.keys['ArrowUp'] || this.keys['w'] || this.keys['W']) {
            vy = -5;
        }
        if (this.keys['ArrowDown'] || this.keys['s'] || this.keys['S']) {
            vy = 5;
        }
        if (this.keys['ArrowLeft'] || this.keys['a'] || this.keys['A']) {
            vx = -5;
        }
        if (this.keys['ArrowRight'] || this.keys['d'] || this.keys['D']) {
            vx = 5;
        }
        
        // Send movement to server
        this.socket.emit('move', {
            vx: vx,
            vy: vy,
            targetX: this.mouseX,
            targetY: this.mouseY
        });
    }
    
    draw() {
        // Clear canvas
        this.ctx.fillStyle = '#111';
        this.ctx.fillRect(0, 0, this.canvasWidth, this.canvasHeight);
        
        // Draw grid background
        this.drawGrid();
        
        // Draw safe zone
        if (this.safeZone) {
            this.drawSafeZone();
        }
        
        // Draw all players
        this.players.forEach(playerData => {
            this.drawPlayer(playerData);
        });
        
        // Draw UI
        this.drawUI();
        
        // Draw game over / win screen
        if (this.gameState === 'gameOver') {
            this.drawGameOver();
        }
    }
    
    drawPlayer(playerData) {
        if (!playerData.alive) {
            // Draw dead player as grey
            this.ctx.fillStyle = '#444';
            this.ctx.beginPath();
            this.ctx.arc(playerData.x, playerData.y, playerData.radius, 0, Math.PI * 2);
            this.ctx.fill();
            
            this.ctx.strokeStyle = '#222';
            this.ctx.lineWidth = 2;
            this.ctx.stroke();
            
            // Draw skull X
            this.ctx.strokeStyle = '#666';
            this.ctx.lineWidth = 2;
            this.ctx.beginPath();
            this.ctx.moveTo(playerData.x - 5, playerData.y - 5);
            this.ctx.lineTo(playerData.x + 5, playerData.y + 5);
            this.ctx.stroke();
            this.ctx.beginPath();
            this.ctx.moveTo(playerData.x + 5, playerData.y - 5);
            this.ctx.lineTo(playerData.x - 5, playerData.y + 5);
            this.ctx.stroke();
            return;
        }
        
        // Determine color (different for local player)
        const isLocalPlayer = playerData.id === this.playerId;
        const color = isLocalPlayer ? '#4ade80' : '#60a5fa';
        
        // Draw player circle
        this.ctx.fillStyle = color;
        this.ctx.beginPath();
        this.ctx.arc(playerData.x, playerData.y, playerData.radius, 0, Math.PI * 2);
        this.ctx.fill();
        
        // Draw outline
        this.ctx.strokeStyle = '#fff';
        this.ctx.lineWidth = 2;
        this.ctx.stroke();
        
        // Draw health bar
        const healthPercent = playerData.health / 100;
        const barWidth = playerData.radius * 2;
        const barHeight = 4;
        const barX = playerData.x - barWidth / 2;
        const barY = playerData.y - playerData.radius - 15;
        
        this.ctx.fillStyle = '#333';
        this.ctx.fillRect(barX, barY, barWidth, barHeight);
        
        this.ctx.fillStyle = healthPercent > 0.5 ? '#4ade80' : healthPercent > 0.25 ? '#fbbf24' : '#ef4444';
        this.ctx.fillRect(barX, barY, barWidth * healthPercent, barHeight);
        
        this.ctx.strokeStyle = '#fff';
        this.ctx.lineWidth = 1;
        this.ctx.strokeRect(barX, barY, barWidth, barHeight);
        
        // Label local player
        if (isLocalPlayer) {
            this.ctx.fillStyle = '#4ade80';
            this.ctx.font = 'bold 12px Arial';
            this.ctx.textAlign = 'center';
            this.ctx.fillText('YOU', playerData.x, playerData.y + playerData.radius + 20);
            this.ctx.textAlign = 'left';
        }
    }
    
    drawSafeZone() {
        // Draw danger zone (red)
        const dangerColor = `rgba(239, 68, 68, ${0.1 + (0.1 * Math.sin(Date.now() / 500))})`;
        this.ctx.fillStyle = dangerColor;
        this.ctx.beginPath();
        this.ctx.arc(this.safeZone.x, this.safeZone.y, 400, 0, Math.PI * 2);
        this.ctx.fill();
        
        // Draw safe zone circle (green outline)
        this.ctx.strokeStyle = '#4ade80';
        this.ctx.lineWidth = 3;
        this.ctx.beginPath();
        this.ctx.arc(this.safeZone.x, this.safeZone.y, this.safeZone.radius, 0, Math.PI * 2);
        this.ctx.stroke();
        
        // Draw center point
        this.ctx.fillStyle = '#4ade80';
        this.ctx.beginPath();
        this.ctx.arc(this.safeZone.x, this.safeZone.y, 5, 0, Math.PI * 2);
        this.ctx.fill();
    }
    
    drawGrid() {
        this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
        this.ctx.lineWidth = 1;
        
        const gridSize = 50;
        
        // Vertical lines
        for (let i = 0; i < this.canvas.width; i += gridSize) {
            this.ctx.beginPath();
            this.ctx.moveTo(i, 0);
            this.ctx.lineTo(i, this.canvas.height);
            this.ctx.stroke();
        }
        
        // Horizontal lines
        for (let i = 0; i < this.canvas.height; i += gridSize) {
            this.ctx.beginPath();
            this.ctx.moveTo(0, i);
            this.ctx.lineTo(this.canvas.width, i);
            this.ctx.stroke();
        }
    }
    
    drawUI() {
        const aliveCount = Array.from(this.players.values()).filter(p => p.alive).length;
        
        this.ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
        this.ctx.fillRect(0, 0, 350, 150);
        
        this.ctx.fillStyle = '#fff';
        this.ctx.font = 'bold 20px Arial';
        this.ctx.fillText(`Players Alive: ${aliveCount}/${this.players.size}`, 20, 30);
        
        const localPlayer = this.players.get(this.playerId);
        if (localPlayer && localPlayer.alive) {
            this.ctx.fillStyle = '#4ade80';
            this.ctx.font = 'bold 18px Arial';
            this.ctx.fillText(`Health: ${Math.ceil(localPlayer.health)}/100`, 20, 60);
        }
        
        this.ctx.fillStyle = '#fbbf24';
        this.ctx.fillText(`Zone Phase: ${this.zonePhase + 1}`, 20, 90);
        
        this.ctx.fillStyle = '#60a5fa';
        this.ctx.font = '12px Arial';
        this.ctx.fillText(`ID: ${this.playerId ? this.playerId.substring(0, 8) : 'connecting'}`, 20, 120);
    }
    
    drawGameOver() {
        // Semi-transparent overlay
        this.ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
        this.ctx.fillRect(0, 0, this.canvasWidth, this.canvasHeight);
        
        const localPlayer = this.players.get(this.playerId);
        const isWinner = this.playerId === this.winner;
        
        if (isWinner && localPlayer?.alive) {
            // Victory
            this.ctx.fillStyle = '#4ade80';
            this.ctx.font = 'bold 60px Arial';
            this.ctx.textAlign = 'center';
            this.ctx.fillText('VICTORY!', this.canvasWidth / 2, this.canvasHeight / 2 - 50);
            
            this.ctx.fillStyle = '#fff';
            this.ctx.font = '24px Arial';
            this.ctx.fillText('You are the last one standing!', this.canvasWidth / 2, this.canvasHeight / 2 + 30);
        } else {
            // Defeat
            this.ctx.fillStyle = '#ef4444';
            this.ctx.font = 'bold 60px Arial';
            this.ctx.textAlign = 'center';
            this.ctx.fillText('GAME OVER', this.canvasWidth / 2, this.canvasHeight / 2 - 50);
            
            this.ctx.fillStyle = '#fff';
            this.ctx.font = '24px Arial';
            this.ctx.fillText('You were defeated!', this.canvasWidth / 2, this.canvasHeight / 2 + 30);
        }
        
        const aliveCount = Array.from(this.players.values()).filter(p => p.alive).length;
        this.ctx.fillStyle = '#aaa';
        this.ctx.font = '18px Arial';
        this.ctx.fillText(`Players remaining: ${aliveCount}`, this.canvasWidth / 2, this.canvasHeight / 2 + 70);
        
        this.ctx.fillText('Refresh page to play again', this.canvasWidth / 2, this.canvasHeight / 2 + 120);
        this.ctx.textAlign = 'left';
    }
    
    gameLoop = () => {
        this.update();
        this.draw();
        
        if (this.running) {
            requestAnimationFrame(this.gameLoop);
        }
    }
}

// Initialize game when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.game = new Game();
});
