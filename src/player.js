// Player class

class Player {
    constructor(x, y, isPlayer = true) {
        this.x = x;
        this.y = y;
        this.vx = 0;
        this.vy = 0;
        this.radius = 15;
        this.color = isPlayer ? '#4ade80' : '#ff6b6b';
        this.targetX = x;
        this.targetY = y;
        this.isPlayer = isPlayer;
        this.health = 100;
        this.maxHealth = 100;
        this.alive = true;
        this.lastDamageTime = 0;
        this.damageFlashDuration = 200;
    }
    
    update(canvasWidth, canvasHeight, safeZone = null) {
        if (!this.alive) return;
        
        // Apply velocity
        this.x += this.vx;
        this.y += this.vy;
        
        // Boundary collision
        if (this.x - this.radius < 0) {
            this.x = this.radius;
            this.vx = 0;
        }
        if (this.x + this.radius > canvasWidth) {
            this.x = canvasWidth - this.radius;
            this.vx = 0;
        }
        if (this.y - this.radius < 0) {
            this.y = this.radius;
            this.vy = 0;
        }
        if (this.y + this.radius > canvasHeight) {
            this.y = canvasHeight - this.radius;
            this.vy = 0;
        }
        
        // Safe zone damage
        if (safeZone && !this.isInSafeZone(safeZone)) {
            this.takeDamage(2);
        }
    }
    
    isInSafeZone(safeZone) {
        const distance = getDistance(this.x, this.y, safeZone.x, safeZone.y);
        return distance + this.radius <= safeZone.radius;
    }
    
    takeDamage(amount) {
        if (!this.alive) return;
        this.health = Math.max(0, this.health - amount);
        this.lastDamageTime = Date.now();
        if (this.health <= 0) {
            this.alive = false;
        }
    }
    
    heal(amount) {
        if (!this.alive) return;
        this.health = Math.min(this.maxHealth, this.health + amount);
    }
    
    draw(ctx) {
        if (!this.alive) return;
        
        // Flash when damaged
        let fillColor = this.color;
        const timeSinceDamage = Date.now() - this.lastDamageTime;
        if (timeSinceDamage < this.damageFlashDuration) {
            fillColor = timeSinceDamage % 100 < 50 ? '#fff' : this.color;
        }
        
        // Draw player circle
        ctx.fillStyle = fillColor;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
        ctx.fill();
        
        // Draw outline
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 2;
        ctx.stroke();
        
        // Draw health bar
        const healthPercent = this.health / this.maxHealth;
        const barWidth = this.radius * 2;
        const barHeight = 4;
        const barX = this.x - barWidth / 2;
        const barY = this.y - this.radius - 15;
        
        ctx.fillStyle = '#333';
        ctx.fillRect(barX, barY, barWidth, barHeight);
        
        ctx.fillStyle = healthPercent > 0.5 ? '#4ade80' : healthPercent > 0.25 ? '#fbbf24' : '#ef4444';
        ctx.fillRect(barX, barY, barWidth * healthPercent, barHeight);
        
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 1;
        ctx.strokeRect(barX, barY, barWidth, barHeight);
        
        // Draw direction indicator
        ctx.strokeStyle = this.color;
        ctx.lineWidth = 2;
        const angle = Math.atan2(this.targetY - this.y, this.targetX - this.x);
        const indicatorLength = this.radius + 10;
        ctx.beginPath();
        ctx.moveTo(this.x, this.y);
        ctx.lineTo(
            this.x + Math.cos(angle) * indicatorLength,
            this.y + Math.sin(angle) * indicatorLength
        );
        ctx.stroke();
    }
}
