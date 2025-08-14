// 游戏配置和状态
let canvas, ctx;
let gameState = 'menu';
let player1, player2;

// 角色数据
const characters = [
    {
        id: 'fire',
        name: '烈焰拳王',
        icon: '🔥',
        color: '#ff4757',
        attack: 8,
        speed: 6,
        range: 7,
        abilities: {
            damageMultiplier: 1.3,
            speedMultiplier: 1.0,
            rangeMultiplier: 1.1
        }
    },
    {
        id: 'lightning',
        name: '雷电快拳',
        icon: '⚡',
        color: '#5f27cd',
        attack: 6,
        speed: 9,
        range: 5,
        abilities: {
            damageMultiplier: 1.0,
            speedMultiplier: 1.4,
            rangeMultiplier: 0.9
        }
    },
    {
        id: 'shadow',
        name: '暗影拳师',
        icon: '🌑',
        color: '#2f3542',
        attack: 7,
        speed: 8,
        range: 6,
        abilities: {
            damageMultiplier: 1.1,
            speedMultiplier: 1.2,
            rangeMultiplier: 1.0
        }
    },
    {
        id: 'ice',
        name: '冰霜拳皇',
        icon: '❄️',
        color: '#70a1ff',
        attack: 9,
        speed: 5,
        range: 8,
        abilities: {
            damageMultiplier: 1.2,
            speedMultiplier: 0.9,
            rangeMultiplier: 1.2
        }
    }
];

// 玩家类
class Player {
    constructor(x, y, color, character) {
        this.x = x;
        this.y = y;
        this.width = 60;
        this.height = 80;
        this.color = color;
        this.character = character;
        this.velocityX = 0;
        this.velocityY = 0;
        this.health = 100;
        this.maxHealth = 100;
        this.energy = 0;
        this.maxEnergy = 100;
        this.onGround = false;
        this.floor = 0;
        this.facingRight = true;
        this.attacking = false;
        this.attackCooldown = 0;
        this.invulnerable = 0;
        
        // 攻击特效
        this.attackEffect = {
            active: false,
            type: '',
            x: 0,
            y: 0,
            width: 0,
            height: 0,
            duration: 0,
            maxDuration: 0,
            color: '',
            particles: []
        };
        
        // 角色能力
        this.damageMultiplier = character ? character.abilities.damageMultiplier : 1.0;
        this.speedMultiplier = character ? character.abilities.speedMultiplier : 1.0;
        this.rangeMultiplier = character ? character.abilities.rangeMultiplier : 1.0;
    }

    update() {
        // 重力
        if (!this.onGround) {
            this.velocityY += 0.5;
        }

        // 更新位置
        this.x += this.velocityX;
        this.y += this.velocityY;

        // 边界检查
        if (this.x < 0) this.x = 0;
        if (this.x + this.width > canvas.width) this.x = canvas.width - this.width;

        // 地面碰撞
        const groundY = this.floor === 0 ? canvas.height - 100 : canvas.height - 300;
        if (this.y + this.height > groundY) {
            this.y = groundY - this.height;
            this.velocityY = 0;
            this.onGround = true;
        }

        // 更新冷却
        if (this.attackCooldown > 0) this.attackCooldown--;
        if (this.invulnerable > 0) this.invulnerable--;

        // 更新攻击特效
        this.updateAttackEffect();
    }

    updateAttackEffect() {
        if (this.attackEffect.particles.length > 0) {
            this.attackEffect.particles.forEach((particle, index) => {
                if (particle.type === 'pillar') {
                    particle.x += particle.vx;
                    particle.life--;

                    const target = this === player1 ? player2 : player1;
                    if (target && 
                        particle.x >= target.x && particle.x <= target.x + target.width &&
                        particle.y >= target.y && particle.y <= target.y + target.height &&
                        this.floor === target.floor && target.invulnerable <= 0) {
                        
                        target.health = Math.max(0, target.health - particle.damage);
                        target.velocityX = this.facingRight ? particle.knockback : -particle.knockback;
                        target.invulnerable = 30;
                        
                        // 冰裂特效
                        this.createIceCrack(target.x + target.width/2, target.y + target.height/2);
                        
                        this.attackEffect.particles.splice(index, 1);
                        this.energy = Math.min(this.maxEnergy, this.energy + 15);
                    } else if (particle.life <= 0 || 
                             particle.x < 0 || particle.x > canvas.width) {
                        // 冰柱消失时分裂成雪花
                        this.splitPillarIntoSnowflakes(particle);
                        this.attackEffect.particles.splice(index, 1);
                    }
                } else if (particle.type === 'snowflake') {
                    // 雪花飘动
                    particle.x += particle.vx;
                    particle.y += particle.vy;
                    particle.life--;
                    
                    // 检查雪花碰撞
                    const target = this === player1 ? player2 : player1;
                    const distance = Math.sqrt(
                        Math.pow(particle.x - (target.x + target.width/2), 2) + 
                        Math.pow(particle.y - (target.y + target.height/2), 2)
                    );
                    
                    if (distance < 30 && this.floor === target.floor && target.invulnerable <= 0) {
                        target.health = Math.max(0, target.health - particle.damage);
                        target.velocityX = particle.vx > 0 ? particle.knockback : -particle.knockback;
                        target.invulnerable = 20;
                        
                        // 小冰裂
                        this.createIceCrack(target.x + target.width/2, target.y + target.height/2);
                        
                        this.attackEffect.particles.splice(index, 1);
                    }
                    
                    // 雪花自然消失
                    if (particle.life <= 0) {
                        this.attackEffect.particles.splice(index, 1);
                    }
                } else if (particle.type === 'crack') {
                    // 冰裂碎片
                    particle.x += particle.vx;
                    particle.y += particle.vy;
                    particle.rotation += particle.rotationSpeed;
                    particle.life--;
                    
                    if (particle.life <= 0) {
                        this.attackEffect.particles.splice(index, 1);
                    }
                }
            });
        }
    }

    attack(type) {
        if (this.attackCooldown > 0 || this.attacking) return;

        let damage = 0;
        let range = 0;
        let knockback = 0;
        let energyGain = 0;
        let isIceCharacter = this.character && this.character.id === 'ice';

        switch(type) {
            case 'light':
                damage = 15;
                range = 100;
                knockback = 5;
                energyGain = 15;
                this.attackCooldown = 15;
                break;
            case 'heavy':
                damage = 25;
                range = 120;
                knockback = 10;
                energyGain = 25;
                this.attackCooldown = 25;
                break;
            case 'special':
                if (this.energy >= 50) {
                    damage = 40;
                    range = 150;
                    knockback = 15;
                    this.energy -= 50;
                    energyGain = 0;
                    this.attackCooldown = 30;
                } else {
                    return;
                }
                break;
        }

        if (damage > 0) {
            this.attacking = true;
            this.createIcePillar(type);
            setTimeout(() => { this.attacking = false; }, 200);
        }
    }

    createIcePillar(type) {
        const pillarWidth = type === 'light' ? 20 : type === 'heavy' ? 30 : 40;
        const pillarHeight = type === 'light' ? 60 : type === 'heavy' ? 80 : 100;
        const range = type === 'light' ? 100 : type === 'heavy' ? 120 : 150;

        this.attackEffect.particles.push({
            x: this.facingRight ? this.x + this.width : this.x - pillarWidth,
            y: this.y + this.height/2 - pillarHeight/2,
            vx: this.facingRight ? 8 : -8,
            vy: 0,
            width: pillarWidth,
            height: pillarHeight,
            color: '#87ceeb',
            life: 20,
            damage: type === 'light' ? 15 : type === 'heavy' ? 25 : 40,
            knockback: type === 'light' ? 5 : type === 'heavy' ? 10 : 15,
            type: 'pillar'
        });
    }

    draw() {
        ctx.save();
        
        if (this.invulnerable > 0 && this.invulnerable % 10 < 5) {
            ctx.globalAlpha = 0.5;
        }
        
        // 绘制角色
        ctx.fillStyle = this.color;
        ctx.fillRect(this.x, this.y, this.width, this.height);
        
        // 绘制角色图标
        if (this.character) {
            ctx.fillStyle = '#fff';
            ctx.font = '30px Arial';
            ctx.textAlign = 'center';
            ctx.fillText(this.character.icon, this.x + this.width/2, this.y + this.height/2 + 10);
        }
        
        // 血条背景
        const barWidth = 60;
        const barHeight = 8;
        const barX = this.x + (this.width - barWidth) / 2;
        const barY = this.y - 20;
        
        ctx.fillStyle = '#333';
        ctx.fillRect(barX, barY, barWidth, barHeight);
        ctx.fillStyle = '#ff4757';
        ctx.fillRect(barX, barY, (this.health / this.maxHealth) * barWidth, barHeight);
        
        // 能量条
        const energyY = barY - 12;
        ctx.fillStyle = '#333';
        ctx.fillRect(barX, energyY, barWidth, 4);
        ctx.fillStyle = '#3742fa';
        ctx.fillRect(barX, energyY, (this.energy / this.maxEnergy) * barWidth, 4);
        
        // 绘制所有特效
        this.attackEffect.particles.forEach(particle => {
            if (particle.type === 'pillar') {
                // 冰柱特效
                const gradient = ctx.createLinearGradient(
                    particle.x, particle.y,
                    this.facingRight ? particle.x + particle.width : particle.x - particle.width,
                    particle.y
                );
                gradient.addColorStop(0, '#87ceeb');
                gradient.addColorStop(1, 'transparent');
                
                ctx.fillStyle = gradient;
                ctx.fillRect(particle.x, particle.y, particle.width, particle.height);
            } else if (particle.type === 'snowflake') {
                // 雪花特效
                this.drawSnowflake(particle.x, particle.y, particle.size, particle.alpha, particle.rotation);
            } else if (particle.type === 'crack') {
                // 冰裂特效
                this.drawIceCrack(particle.x, particle.y, particle.size, particle.alpha, particle.rotation);
            }
        });
        
        ctx.restore();
    }
}

// 游戏变量
let keys = {};

// 初始化
document.addEventListener('DOMContentLoaded', function() {
    canvas = document.getElementById('game');
    ctx = canvas.getContext('2d');
    canvas.width = 800;
    canvas.height = 600;
    
    initUI();
    setupControls();
    generateCharacterCards();
});

function initUI() {
    document.getElementById('menu').style.display = 'flex';
    document.getElementById('characterSelect').style.display = 'none';
    document.getElementById('controlsOverlay').style.display = 'none';
}

function setupControls() {
    window.addEventListener('keydown', e => keys[e.code] = true);
    window.addEventListener('keyup', e => keys[e.code] = false);
}

function generateCharacterCards() {
    const player1Grid = document.getElementById('player1Grid');
    const player2Grid = document.getElementById('player2Grid');
    
    characters.forEach(character => {
        const card1 = createCharacterCard(character, 1);
        const card2 = createCharacterCard(character, 2);
        player1Grid.appendChild(card1);
        player2Grid.appendChild(card2);
    });
}

function createCharacterCard(character, playerNum) {
    const card = document.createElement('div');
    card.className = 'character-card';
    card.innerHTML = `
        <div class="character-icon">${character.icon}</div>
        <h3>${character.name}</h3>
        <p>攻击: ${character.attack}</p>
        <p>速度: ${character.speed}</p>
        <p>范围: ${character.range}</p>
    `;
    
    card.addEventListener('click', () => selectCharacter(character, playerNum));
    return card;
}

function selectCharacter(character, playerNum) {
    if (playerNum === 1) {
        window.characterSelection.player1 = character;
    } else {
        window.characterSelection.player2 = character;
    }
    
    document.querySelectorAll(`#player${playerNum}Grid .character-card`).forEach(card => {
        card.classList.remove('selected');
    });
    
    event.target.closest('.character-card').classList.add('selected');
    checkStartButton();
}

function checkStartButton() {
    const startBtn = document.getElementById('startGameBtn');
    if (window.characterSelection.player1 && window.characterSelection.player2) {
        startBtn.disabled = false;
        startBtn.style.opacity = 1;
    } else {
        startBtn.disabled = true;
        startBtn.style.opacity = 0.5;
    }
}

function confirmCharacterSelection() {
    const characterSelect = document.getElementById('characterSelect');
    const controlsOverlay = document.getElementById('controlsOverlay');
    
    characterSelect.style.display = 'none';
    controlsOverlay.style.display = 'flex';
    
    let count = 3;
    const countdown = document.getElementById('controlsCountdown');
    
    const timer = setInterval(() => {
        count--;
        if (countdown) countdown.textContent = count;
        if (count <= 0) {
            clearInterval(timer);
            startGame();
        }
    }, 1000);
}

function startGame() {
    gameState = 'playing';
    document.getElementById('menu').style.display = 'none';
    document.getElementById('characterSelect').style.display = 'none';
    document.getElementById('controlsOverlay').style.display = 'none';
    
    const char1 = window.characterSelection.player1;
    const char2 = window.characterSelection.player2;
    
    player1 = new Player(100, canvas.height - 160, char1.color, char1);
    player2 = new Player(700, canvas.height - 160, char2.color, char2);
    
    gameLoop();
}

function gameLoop() {
    if (gameState !== 'playing') return;
    
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    // 背景
    ctx.fillStyle = '#1a1a2e';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    // 地面
    ctx.fillStyle = '#2c2c54';
    ctx.fillRect(0, canvas.height - 100, canvas.width, 100);
    ctx.fillStyle = '#40407a';
    ctx.fillRect(0, canvas.height - 300, canvas.width, 100);
    
    // 更新玩家
    [player1, player2].forEach(player => {
        if (player) {
            // 处理输入
            if (player === player1) {
                player.velocityX = 0;
                if (keys['KeyA']) player.velocityX = -player.speed;
                if (keys['KeyD']) player.velocityX = player.speed;
                if (keys['KeyW'] && player.onGround) player.velocityY = -12;
                if (keys['KeyE']) player.floor = player.floor === 0 ? 1 : 0;
                if (keys['KeyJ']) player.attack('light');
                if (keys['KeyK']) player.attack('heavy');
                if (keys['KeyL']) player.attack('special');
            } else {
                player.velocityX = 0;
                if (keys['ArrowLeft']) player.velocityX = -player.speed;
                if (keys['ArrowRight']) player.velocityX = player.speed;
                if (keys['ArrowUp'] && player.onGround) player.velocityY = -12;
                if (keys['ShiftLeft']) player.floor = player.floor === 0 ? 1 : 0;
                if (keys['Numpad1']) player.attack('light');
                if (keys['Numpad2']) player.attack('heavy');
                if (keys['Numpad3']) player.attack('special');
            }
            
            player.update();
            player.draw();
        }
    });
    
    // 检查游戏结束
    if (player1 && player2) {
        if (player1.health <= 0) {
            gameState = 'gameOver';
            setTimeout(() => {
                alert('玩家2获胜！');
                location.reload();
            }, 1000);
        } else if (player2.health <= 0) {
            gameState = 'gameOver';
            setTimeout(() => {
                alert('玩家1获胜！');
                location.reload();
            }, 1000);
        }
    }
    
    requestAnimationFrame(gameLoop);
}

// 全局变量
window.characterSelection = {
    player1: null,
    player2: null
};

// 冰柱分裂成雪花 - 恢复20个雪花版本
    splitPillarIntoSnowflakes(pillar) {
        const particleCount = 20; // 恢复20个雪花
        
        for (let i = 0; i < particleCount; i++) {
            const angle = (Math.PI * 2 * i) / particleCount;
            const speed = 2 + Math.random() * 3;
            const size = 3 + Math.random() * 5;
            
            this.attackEffect.particles.push({
                x: pillar.x + pillar.width/2,
                y: pillar.y + pillar.height/2,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed - 1,
                size: size,
                color: '#ffffff',
                life: 60,
                maxLife: 60,
                alpha: 1,
                rotation: Math.random() * Math.PI * 2,
                rotationSpeed: (Math.random() - 0.5) * 0.2,
                type: 'snowflake',
                damage: 3,
                knockback: 2
            });
        }
    }

    // 冰裂特效
    createIceCrack(x, y) {
        const crackCount = 15; // 冰裂碎片数量
        
        for (let i = 0; i < crackCount; i++) {
            const angle = (Math.PI * 2 * i) / crackCount + Math.random() * 0.5;
            const speed = 3 + Math.random() * 4;
            const size = 2 + Math.random() * 4;
            
            this.attackEffect.particles.push({
                x: x,
                y: y,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed,
                size: size,
                color: '#87ceeb',
                life: 30,
                maxLife: 30,
                alpha: 1,
                rotation: Math.random() * Math.PI * 2,
                rotationSpeed: (Math.random() - 0.5) * 0.3,
                type: 'crack'
            });
        }
    }

    // 雪花绘制方法
    drawSnowflake(x, y, size, alpha, rotation) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(rotation);
        ctx.globalAlpha = alpha;
        
        // 绘制雪花图案
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        
        // 六边形雪花
        for (let i = 0; i < 6; i++) {
            ctx.save();
            ctx.rotate((Math.PI * 2 * i) / 6);
            
            // 主干
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.lineTo(0, -size);
            ctx.stroke();
            
            // 分支
            ctx.beginPath();
            ctx.moveTo(0, -size * 0.3);
            ctx.lineTo(-size * 0.2, -size * 0.5);
            ctx.moveTo(0, -size * 0.3);
            ctx.lineTo(size * 0.2, -size * 0.5);
            ctx.stroke();
            
            ctx.restore();
        }
        
        ctx.restore();
    }

    // 冰裂碎片绘制
    drawIceCrack(x, y, size, alpha, rotation) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(rotation);
        ctx.globalAlpha = alpha;
        
        ctx.fillStyle = '#87ceeb';
        ctx.beginPath();
        ctx.moveTo(0, -size);
        ctx.lineTo(-size/2, 0);
        ctx.lineTo(0, size);
        ctx.lineTo(size/2, 0);
        ctx.closePath();
        ctx.fill();
        
        ctx.restore();
    }