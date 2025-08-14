// 极简版拳击游戏 - 只有冰柱和冰裂效果
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

// 游戏状态
let gameState = 'menu';
let player1, player2;

// 角色数据
const characters = [
    { id: 'fire', name: '烈焰拳王', attack: 12, speed: 4, range: 6, color: '#ff4757', icon: '🔥' },
    { id: 'lightning', name: '雷电快拳', attack: 8, speed: 8, range: 5, color: '#feca57', icon: '⚡' },
    { id: 'shadow', name: '暗影拳师', attack: 10, speed: 6, range: 7, color: '#a55eea', icon: '🌑' },
    { id: 'ice', name: '冰霜拳皇', attack: 9, speed: 5, range: 8, color: '#70a1ff', icon: '❄️' }
];

// 玩家类
class Player {
    constructor(x, y, color, character, controls) {
        this.x = x;
        this.y = y;
        this.width = 40;
        this.height = 60;
        this.color = color;
        this.character = character;
        this.controls = controls;
        this.health = 100;
        this.energy = 0;
        this.speed = character.speed;
        this.floor = 1;
        this.vx = 0;
        this.vy = 0;
        this.onGround = false;
        this.facingRight = true;
        this.attacking = false;
        this.attackCooldown = 0;
        this.attackEffect = { active: false, particles: [] };
    }

    update() {
        // 重力
        if (!this.onGround) {
            this.vy += 0.5;
        }

        // 更新位置
        this.x += this.vx;
        this.y += this.vy;

        // 边界检查
        if (this.x < 0) this.x = 0;
        if (this.x + this.width > canvas.width) this.x = canvas.width - this.width;

        // 地面碰撞
        const groundY = this.floor === 1 ? canvas.height - 100 : canvas.height - 300;
        if (this.y + this.height > groundY) {
            this.y = groundY - this.height;
            this.vy = 0;
            this.onGround = true;
        }

        // 冷却时间
        if (this.attackCooldown > 0) this.attackCooldown--;

        // 更新攻击特效
        this.updateAttackEffect();
    }

    updateAttackEffect() {
        this.attackEffect.particles = this.attackEffect.particles.filter(particle => {
            particle.life--;
            if (particle.life <= 0) return false;

            particle.x += particle.vx;
            particle.y += particle.vy;
            return true;
        });
    }

    attack(type) {
        if (this.attackCooldown > 0 || this.attacking) return;

        let damage = 0, range = 0, knockback = 0;

        switch(type) {
            case 'light':
                damage = 15;
                range = 100;
                knockback = 5;
                this.attackCooldown = 15;
                break;
            case 'heavy':
                damage = 25;
                range = 120;
                knockback = 10;
                this.attackCooldown = 25;
                break;
            case 'special':
                if (this.energy >= 50) {
                    damage = 40;
                    range = 150;
                    knockback = 15;
                    this.energy -= 50;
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
            type: 'pillar'
        });
    }

    draw() {
        // 绘制玩家
        ctx.fillStyle = this.color;
        ctx.fillRect(this.x, this.y, this.width, this.height);

        // 绘制血条
        ctx.fillStyle = '#ff4757';
        ctx.fillRect(this.x, this.y - 10, this.width * (this.health / 100), 5);

        // 绘制能量条
        ctx.fillStyle = '#feca57';
        ctx.fillRect(this.x, this.y - 15, this.width * (this.energy / 100), 3);

        // 绘制攻击特效
        this.drawAttackEffect();
    }

    drawAttackEffect() {
        this.attackEffect.particles.forEach(particle => {
            if (particle.type === 'pillar') {
                ctx.fillStyle = particle.color;
                ctx.fillRect(particle.x, particle.y, particle.width, particle.height);
            }
        });
    }

    handleInput(keys) {
        this.vx = 0;
        this.vy = 0;

        if (keys[this.controls.left]) {
            this.vx = -this.speed;
            this.facingRight = false;
        }
        if (keys[this.controls.right]) {
            this.vx = this.speed;
            this.facingRight = true;
        }
        if (keys[this.controls.jump] && this.onGround) {
            this.vy = -12;
            this.onGround = false;
        }
        if (keys[this.controls.switch]) {
            this.floor = this.floor === 1 ? 2 : 1;
        }
    }
}

// 游戏循环
function gameLoop() {
    if (gameState !== 'playing') return;

    // 清空画布
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // 绘制背景
    ctx.fillStyle = '#1a1a2e';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // 绘制地面
    ctx.fillStyle = '#2c2c54';
    ctx.fillRect(0, canvas.height - 100, canvas.width, 100);
    ctx.fillStyle = '#40407a';
    ctx.fillRect(0, canvas.height - 300, canvas.width, 100);

    // 更新玩家
    player1.update();
    player2.update();

    // 绘制玩家
    player1.draw();
    player2.draw();

    // 碰撞检测
    checkCollisions();

    // 检查游戏结束
    checkGameOver();

    requestAnimationFrame(gameLoop);
}

function checkCollisions() {
    // 检查攻击碰撞
    [player1, player2].forEach(player => {
        player.attackEffect.particles.forEach(particle => {
            if (particle.type === 'pillar') {
                const target = player === player1 ? player2 : player1;
                if (particle.x < target.x + target.width &&
                    particle.x + particle.width > target.x &&
                    particle.y < target.y + target.height &&
                    particle.y + particle.height > target.y) {
                    
                    target.health -= particle.damage;
                    if (target.health < 0) target.health = 0;
                    
                    // 移除命中的冰柱
                    particle.life = 0;
                }
            }
        });
    });
}

function checkGameOver() {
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

// 初始化游戏
function startGame() {
    gameState = 'playing';
    document.getElementById('menu').style.display = 'none';

    player1 = new Player(100, canvas.height - 160, '#ff4757', characters[0], {
        left: 'KeyA', right: 'KeyD', jump: 'KeyW', switch: 'KeyE', light: 'KeyJ', heavy: 'KeyK', special: 'KeyL'
    });

    player2 = new Player(canvas.width - 140, canvas.height - 160, '#5f27cd', characters[1], {
        left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', switch: 'ShiftLeft', light: 'Numpad1', heavy: 'Numpad2', special: 'Numpad3'
    });

    // 键盘监听
    const keys = {};
    window.addEventListener('keydown', e => keys[e.code] = true);
    window.addEventListener('keyup', e => keys[e.code] = false);

    // 游戏更新
    setInterval(() => {
        if (gameState === 'playing') {
            player1.handleInput(keys);
            player2.handleInput(keys);
        }
    }, 1000/60);

    gameLoop();
}

// 简单的HTML结构
if (typeof document !== 'undefined') {
    document.addEventListener('DOMContentLoaded', () => {
        const startBtn = document.getElementById('startBtn');
        if (startBtn) {
            startBtn.addEventListener('click', startGame);
        }
    });
}