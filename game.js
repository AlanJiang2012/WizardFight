const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

// 游戏状态
let gameRunning = true;

// 玩家类
class Player {
    constructor(x, y, color, controls) {
        this.x = x;
        this.y = y;
        this.width = 40;
        this.height = 40;
        this.color = color;
        this.health = 100;
        this.speed = 5;
        this.bullets = [];
        this.controls = controls;
        this.lastShot = 0;
        this.shootDelay = 200; // 射击延迟（毫秒）
    }

    draw() {
        // 绘制玩家
        ctx.fillStyle = this.color;
        ctx.fillRect(this.x, this.y, this.width, this.height);
        
        // 绘制生命条
        ctx.fillStyle = 'red';
        ctx.fillRect(this.x, this.y - 10, this.width, 5);
        ctx.fillStyle = 'green';
        ctx.fillRect(this.x, this.y - 10, (this.health / 100) * this.width, 5);
        
        // 绘制子弹
        this.bullets.forEach(bullet => {
            ctx.fillStyle = this.color;
            ctx.fillRect(bullet.x, bullet.y, 8, 8);
        });
    }

    update() {
        // 更新子弹位置
        this.bullets.forEach((bullet, index) => {
            bullet.x += bullet.dx;
            bullet.y += bullet.dy;
            
            // 移除超出边界的子弹
            if (bullet.x < 0 || bullet.x > canvas.width || 
                bullet.y < 0 || bullet.y > canvas.height) {
                this.bullets.splice(index, 1);
            }
        });
    }

    move(keys) {
        if (keys[this.controls.up] && this.y > 0) {
            this.y -= this.speed;
        }
        if (keys[this.controls.down] && this.y < canvas.height - this.height) {
            this.y += this.speed;
        }
        if (keys[this.controls.left] && this.x > 0) {
            this.x -= this.speed;
        }
        if (keys[this.controls.right] && this.x < canvas.width - this.width) {
            this.x += this.speed;
        }
    }

    shoot(direction) {
        const now = Date.now();
        if (now - this.lastShot < this.shootDelay) return;
        
        this.lastShot = now;
        
        let dx = 0, dy = 0;
        switch(direction) {
            case 'up': dy = -8; break;
            case 'down': dy = 8; break;
            case 'left': dx = -8; break;
            case 'right': dx = 8; break;
        }
        
        this.bullets.push({
            x: this.x + this.width / 2 - 4,
            y: this.y + this.height / 2 - 4,
            dx: dx,
            dy: dy
        });
    }

    takeDamage(damage) {
        this.health -= damage;
        if (this.health < 0) this.health = 0;
    }
}

// 键盘输入
const keys = {};

window.addEventListener('keydown', (e) => {
    keys[e.key.toLowerCase()] = true;
    keys[e.code] = true;
    
    // 防止页面滚动
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.code)) {
        e.preventDefault();
    }
});

window.addEventListener('keyup', (e) => {
    keys[e.key.toLowerCase()] = false;
    keys[e.code] = false;
});

// 创建玩家
const player1 = new Player(100, 300, '#ff6b6b', {
    up: 'KeyW',
    down: 'KeyS',
    left: 'KeyA',
    right: 'KeyD',
    shoot: 'Space'
});

const player2 = new Player(660, 300, '#4ecdc4', {
    up: 'ArrowUp',
    down: 'ArrowDown',
    left: 'ArrowLeft',
    right: 'ArrowRight',
    shoot: 'Enter'
});

// 碰撞检测
function checkCollision(rect1, rect2) {
    return rect1.x < rect2.x + rect2.width &&
           rect1.x + rect1.width > rect2.x &&
           rect1.y < rect2.y + rect2.height &&
           rect1.y + rect1.height > rect2.y;
}

// 更新游戏
function update() {
    if (!gameRunning) return;

    // 玩家1移动
    player1.move(keys);
    
    // 玩家1射击
    if (keys[' ']) {
        let direction = 'right';
        if (keys['KeyW']) direction = 'up';
        else if (keys['KeyS']) direction = 'down';
        else if (keys['KeyA']) direction = 'left';
        
        player1.shoot(direction);
    }

    // 玩家2移动
    player2.move(keys);
    
    // 玩家2射击
    if (keys['Enter']) {
        let direction = 'left';
        if (keys['ArrowUp']) direction = 'up';
        else if (keys['ArrowDown']) direction = 'down';
        else if (keys['ArrowRight']) direction = 'right';
        
        player2.shoot(direction);
    }

    // 更新玩家和子弹
    player1.update();
    player2.update();

    // 检测子弹碰撞
    // 玩家1的子弹击中玩家2
    player1.bullets.forEach((bullet, bulletIndex) => {
        const bulletRect = { x: bullet.x, y: bullet.y, width: 8, height: 8 };
        const player2Rect = { x: player2.x, y: player2.y, width: player2.width, height: player2.height };
        
        if (checkCollision(bulletRect, player2Rect)) {
            player2.takeDamage(10);
            player1.bullets.splice(bulletIndex, 1);
        }
    });

    // 玩家2的子弹击中玩家1
    player2.bullets.forEach((bullet, bulletIndex) => {
        const bulletRect = { x: bullet.x, y: bullet.y, width: 8, height: 8 };
        const player1Rect = { x: player1.x, y: player1.y, width: player1.width, height: player1.height };
        
        if (checkCollision(bulletRect, player1Rect)) {
            player1.takeDamage(10);
            player2.bullets.splice(bulletIndex, 1);
        }
    });

    // 更新生命值显示
    document.getElementById('player1-health').textContent = player1.health;
    document.getElementById('player2-health').textContent = player2.health;

    // 检查游戏结束
    if (player1.health <= 0 || player2.health <= 0) {
        gameRunning = false;
        const winner = player1.health > 0 ? '玩家1 (红色)' : '玩家2 (青色)';
        document.getElementById('winnerText').textContent = `${winner} 获胜！`;
        document.getElementById('gameOver').style.display = 'block';
    }
}

// 渲染游戏
function render() {
    // 清空画布
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    // 绘制背景网格
    ctx.strokeStyle = '#333';
    ctx.lineWidth = 1;
    for (let i = 0; i < canvas.width; i += 50) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i, canvas.height);
        ctx.stroke();
    }
    for (let i = 0; i < canvas.height; i += 50) {
        ctx.beginPath();
        ctx.moveTo(0, i);
        ctx.lineTo(canvas.width, i);
        ctx.stroke();
    }
    
    // 绘制玩家
    player1.draw();
    player2.draw();
}

// 游戏循环
function gameLoop() {
    update();
    render();
    requestAnimationFrame(gameLoop);
}

// 重新开始游戏
function restartGame() {
    player1.health = 100;
    player2.health = 100;
    player1.x = 100;
    player1.y = 300;
    player2.x = 660;
    player2.y = 300;
    player1.bullets = [];
    player2.bullets = [];
    gameRunning = true;
    document.getElementById('gameOver').style.display = 'none';
}

// 启动游戏
gameLoop();