const canvas = document.getElementById('poolCanvas');
const ctx = canvas.getContext('2d');

// 游戏状态
let gameRunning = true;
let currentPlayer = 1;
let player1Score = 0;
let player2Score = 0;
let power = 0;
let isCharging = false;
let cueAngle = 0;
let mouseX = 0;
let mouseY = 0;

// 物理常量
const friction = 0.98;
const minVelocity = 0.1;

// 台球桌尺寸
const tableWidth = 760;
const tableHeight = 360;
const tableX = 20;
const tableY = 20;

// 球洞位置
const pockets = [
    {x: tableX, y: tableY},                    // 左上
    {x: tableX + tableWidth/2, y: tableY},     // 中上
    {x: tableX + tableWidth, y: tableY},       // 右上
    {x: tableX, y: tableY + tableHeight},      // 左下
    {x: tableX + tableWidth/2, y: tableY + tableHeight}, // 中下
    {x: tableX + tableWidth, y: tableY + tableHeight}  // 右下
];

// 球的类
class Ball {
    constructor(x, y, number, color) {
        this.x = x;
        this.y = y;
        this.vx = 0;
        this.vy = 0;
        this.radius = 10;
        this.number = number;
        this.color = color;
        this.inPocket = false;
        this.isCue = number === 0;
    }

    update() {
        if (this.inPocket) return;

        // 应用摩擦力
        this.vx *= friction;
        this.vy *= friction;

        // 停止微小移动
        if (Math.abs(this.vx) < minVelocity) this.vx = 0;
        if (Math.abs(this.vy) < minVelocity) this.vy = 0;

        // 更新位置
        this.x += this.vx;
        this.y += this.vy;

        // 边界碰撞
        if (this.x - this.radius < tableX) {
            this.x = tableX + this.radius;
            this.vx = -this.vx * 0.8;
        }
        if (this.x + this.radius > tableX + tableWidth) {
            this.x = tableX + tableWidth - this.radius;
            this.vx = -this.vx * 0.8;
        }
        if (this.y - this.radius < tableY) {
            this.y = tableY + this.radius;
            this.vy = -this.vy * 0.8;
        }
        if (this.y + this.radius > tableY + tableHeight) {
            this.y = tableY + tableHeight - this.radius;
            this.vy = -this.vy * 0.8;
        }
    }

    draw() {
        if (this.inPocket) return;

        // 绘制球
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
        ctx.fillStyle = this.color;
        ctx.fill();
        ctx.strokeStyle = '#000';
        ctx.lineWidth = 1;
        ctx.stroke();

        // 绘制球号
        if (!this.isCue) {
            ctx.fillStyle = this.number > 8 ? '#fff' : '#000';
            ctx.font = '10px Arial';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(this.number, this.x, this.y);
        }
    }

    distanceTo(other) {
        const dx = this.x - other.x;
        const dy = this.y - other.y;
        return Math.sqrt(dx * dx + dy * dy);
    }
}

// 初始化球
let balls = [];

function initBalls() {
    balls = [];
    
    // 白球（主球）
    balls.push(new Ball(200, 200, 0, '#ffffff'));
    
    // 彩球颜色和定义
    const ballColors = [
        '#ffffff', '#ff0000', '#0000ff', '#ff00ff', '#ffff00', 
        '#ff8000', '#008000', '#800080', '#000000', '#ff0000',
        '#0000ff', '#ff00ff', '#ffff00', '#ff8000', '#008000', '#800080'
    ];
    
    // 排列球（三角形排列）
    const startX = 500;
    const startY = 200;
    let ballIndex = 1;
    
    for (let row = 0; row < 5; row++) {
        for (let col = 0; col <= row; col++) {
            const x = startX + row * 20;
            const y = startY + (col - row/2) * 20;
            balls.push(new Ball(x, y, ballIndex, ballColors[ballIndex]));
            ballIndex++;
        }
    }
}

// 碰撞检测和处理
function handleCollisions() {
    for (let i = 0; i < balls.length; i++) {
        for (let j = i + 1; j < balls.length; j++) {
            const ball1 = balls[i];
            const ball2 = balls[j];
            
            if (ball1.inPocket || ball2.inPocket) continue;
            
            const distance = ball1.distanceTo(ball2);
            const minDistance = ball1.radius + ball2.radius;
            
            if (distance < minDistance) {
                // 处理碰撞
                const overlap = minDistance - distance;
                const dx = ball2.x - ball1.x;
                const dy = ball2.y - ball1.y;
                const angle = Math.atan2(dy, dx);
                
                // 分离球
                const separateX = Math.cos(angle) * overlap / 2;
                const separateY = Math.sin(angle) * overlap / 2;
                ball1.x -= separateX;
                ball1.y -= separateY;
                ball2.x += separateX;
                ball2.y += separateY;
                
                // 计算碰撞后的速度
                const v1 = Math.sqrt(ball1.vx * ball1.vx + ball1.vy * ball1.vy);
                const v2 = Math.sqrt(ball2.vx * ball2.vx + ball2.vy * ball2.vy);
                const dir1 = Math.atan2(ball1.vy, ball1.vx);
                const dir2 = Math.atan2(ball2.vy, ball2.vx);
                
                const newVx1 = v2 * Math.cos(dir2 - angle) * Math.cos(angle) + v1 * Math.sin(dir1 - angle) * Math.cos(angle + Math.PI/2);
                const newVy1 = v2 * Math.cos(dir2 - angle) * Math.sin(angle) + v1 * Math.sin(dir1 - angle) * Math.sin(angle + Math.PI/2);
                const newVx2 = v1 * Math.cos(dir1 - angle) * Math.cos(angle) + v2 * Math.sin(dir2 - angle) * Math.cos(angle + Math.PI/2);
                const newVy2 = v1 * Math.cos(dir1 - angle) * Math.sin(angle) + v2 * Math.sin(dir2 - angle) * Math.sin(angle + Math.PI/2);
                
                ball1.vx = newVx1;
                ball1.vy = newVy1;
                ball2.vx = newVx2;
                ball2.vy = newVy2;
            }
        }
    }
}

// 检查球是否进洞
function checkPockets() {
    balls.forEach(ball => {
        if (ball.inPocket) return;
        
        pockets.forEach(pocket => {
            const distance = Math.sqrt((ball.x - pocket.x) ** 2 + (ball.y - pocket.y) ** 2);
            if (distance < 15) {
                ball.inPocket = true;
                
                if (ball.number === 0) {
                    // 白球进洞，犯规
                    resetCueBall();
                } else if (ball.number === 8) {
                    // 8号球进洞，游戏结束
                    endGame(currentPlayer);
                } else {
                    // 计分
                    if (ball.number >= 1 && ball.number <= 7) {
                        player1Score++;
                    } else if (ball.number >= 9 && ball.number <= 15) {
                        player2Score++;
                    }
                    updateScore();
                }
            }
        });
    });
}

// 重置白球位置
function resetCueBall() {
    const cueBall = balls.find(ball => ball.isCue);
    if (cueBall) {
        cueBall.x = 200;
        cueBall.y = 200;
        cueBall.vx = 0;
        cueBall.vy = 0;
    }
}

// 检查是否所有球都停止移动
function allBallsStopped() {
    return balls.every(ball => Math.abs(ball.vx) < minVelocity && Math.abs(ball.vy) < minVelocity);
}

// 更新游戏状态
function update() {
    if (!gameRunning) return;
    
    balls.forEach(ball => ball.update());
    handleCollisions();
    checkPockets();
    
    // 切换玩家
    if (allBallsStopped() && !isCharging) {
        // 这里可以添加更复杂的规则判断
    }
}

// 绘制游戏
function render() {
    // 清空画布
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    // 绘制台球桌
    ctx.fillStyle = '#228b22';
    ctx.fillRect(tableX, tableY, tableWidth, tableHeight);
    
    // 绘制边框
    ctx.strokeStyle = '#8b4513';
    ctx.lineWidth = 8;
    ctx.strokeRect(tableX - 4, tableY - 4, tableWidth + 8, tableHeight + 8);
    
    // 绘制球洞
    pockets.forEach(pocket => {
        ctx.beginPath();
        ctx.arc(pocket.x, pocket.y, 12, 0, Math.PI * 2);
        ctx.fillStyle = '#000';
        ctx.fill();
    });
    
    // 绘制球
    balls.forEach(ball => ball.draw());
    
    // 绘制瞄准线
    if (gameRunning && allBallsStopped()) {
        const cueBall = balls.find(ball => ball.isCue);
        if (cueBall) {
            const dx = mouseX - cueBall.x;
            const dy = mouseY - cueBall.y;
            const distance = Math.sqrt(dx * dx + dy * dy);
            const angle = Math.atan2(dy, dx);
            
            ctx.beginPath();
            ctx.moveTo(cueBall.x, cueBall.y);
            ctx.lineTo(
                cueBall.x + Math.cos(angle) * 100,
                cueBall.y + Math.sin(angle) * 100
            );
            ctx.strokeStyle = '#fff';
            ctx.lineWidth = 2;
            ctx.setLineDash([5, 5]);
            ctx.stroke();
            ctx.setLineDash([]);
            
            // 绘制球杆
            if (isCharging) {
                const cueLength = 80 + power / 2;
                ctx.beginPath();
                ctx.moveTo(
                    cueBall.x - Math.cos(angle) * (20 + power / 2),
                    cueBall.y - Math.sin(angle) * (20 + power / 2)
                );
                ctx.lineTo(
                    cueBall.x - Math.cos(angle) * (cueLength + power),
                    cueBall.y - Math.sin(angle) * (cueLength + power)
                );
                ctx.strokeStyle = '#8b4513';
                ctx.lineWidth = 4;
                ctx.stroke();
            }
        }
    }
}

// 鼠标事件
canvas.addEventListener('mousemove', (e) => {
    const rect = canvas.getBoundingClientRect();
    mouseX = e.clientX - rect.left;
    mouseY = e.clientY - rect.top;
});

window.addEventListener('keydown', (e) => {
    if (e.code === 'Space' && allBallsStopped()) {
        e.preventDefault();
        isCharging = true;
    }
});

window.addEventListener('keyup', (e) => {
    if (e.code === 'Space' && isCharging) {
        e.preventDefault();
        isCharging = false;
        
        const cueBall = balls.find(ball => ball.isCue);
        if (cueBall) {
            const dx = mouseX - cueBall.x;
            const dy = mouseY - cueBall.y;
            const distance = Math.sqrt(dx * dx + dy * dy);
            
            if (distance > 0) {
                const powerMultiplier = power / 100;
                cueBall.vx = (dx / distance) * powerMultiplier * 15;
                cueBall.vy = (dy / distance) * powerMultiplier * 15;
            }
        }
        
        power = 0;
    }
});

// 力度更新
function updatePower() {
    if (isCharging) {
        power = Math.min(100, power + 2);
        document.getElementById('power-fill').style.width = power + '%';
        document.getElementById('power-text').textContent = Math.round(power) + '%';
    }
}

// 更新得分
function updateScore() {
    document.getElementById('player1-score').textContent = player1Score;
    document.getElementById('player2-score').textContent = player2Score;
    document.getElementById('current-player').textContent = `轮到: 玩家${currentPlayer}`;
}

// 游戏结束
function endGame(winner) {
    gameRunning = false;
    document.getElementById('winnerText').textContent = `玩家${winner} 获胜！`;
    document.getElementById('gameOver').style.display = 'block';
}

// 重新开始游戏
function restartGame() {
    player1Score = 0;
    player2Score = 0;
    currentPlayer = 1;
    gameRunning = true;
    power = 0;
    isCharging = false;
    
    document.getElementById('gameOver').style.display = 'none';
    document.getElementById('power-fill').style.width = '0%';
    document.getElementById('power-text').textContent = '0%';
    
    initBalls();
    updateScore();
}

// 游戏循环
function gameLoop() {
    update();
    render();
    updatePower();
    requestAnimationFrame(gameLoop);
}

// 初始化游戏
initBalls();
updateScore();
gameLoop();