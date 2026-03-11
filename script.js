const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const timeEl = document.getElementById('time');
const scoreEl = document.getElementById('score');
const gameOverScreen = document.getElementById('game-over');
const finalTimeEl = document.getElementById('final-time');
const finalScoreEl = document.getElementById('final-score');
// ==================== GAME VARIABLES ====================
let player = {
    x: canvas.width / 2,
    y: canvas.height / 2,
    radius: 16,
    speed: 5,
    color: '#00ccff'
};

let enemies = [];      // ← Array of enemies (like cards array in Blackjack)
let projectiles = [];  // ← Array of flying knives
let keys = {};
let score = 0;
let survivedTime = 0;
let frame = 0;
let gameRunning = true;
let lastSpawn = 0;

// ==================== KEYBOARD (like Blackjack buttons) ====================
window.addEventListener('keydown', e => keys[e.key.toLowerCase()] = true);
window.addEventListener('keyup',   e => keys[e.key.toLowerCase()] = false);

// ==================== MAIN GAME LOOP (requestAnimationFrame) ====================
function gameLoop() {
    if (!gameRunning) return;

    frame++;

    updatePlayerMovement();
    updateTimeAndScore();
    spawnEnemies();
    updateEnemies();
    updateProjectiles();
    checkCollisions();
    drawEverything();

    requestAnimationFrame(gameLoop);
}

// ==================== PLAYER MOVEMENT ====================
function updatePlayerMovement() {
    if (keys['arrowup']    || keys['w']) player.y -= player.speed;
    if (keys['arrowdown']  || keys['s']) player.y += player.speed;
    if (keys['arrowleft']  || keys['a']) player.x -= player.speed;
    if (keys['arrowright'] || keys['d']) player.x += player.speed;

    // Keep player inside screen
    player.x = Math.max(player.radius, Math.min(canvas.width - player.radius, player.x));
    player.y = Math.max(player.radius, Math.min(canvas.height - player.radius, player.y));
}

// ==================== AUTO SHOOTING (every ~0.5 seconds) ====================
function updateProjectiles() {
    // Auto-fire in 4 directions (classic Vampire Survivors style!)
    if (frame % 30 === 0) {
        const speed = 8;
        projectiles.push({x: player.x, y: player.y, vx: speed,  vy: 0});   // right
        projectiles.push({x: player.x, y: player.y, vx: -speed, vy: 0});   // left
        projectiles.push({x: player.x, y: player.y, vx: 0,      vy: speed}); // down
        projectiles.push({x: player.x, y: player.y, vx: 0,      vy: -speed});// up
    }

    // Move & remove off-screen projectiles
    for (let i = projectiles.length - 1; i >= 0; i--) {
        let p = projectiles[i];
        p.x += p.vx;
        p.y += p.vy;

        if (p.x < 0 || p.x > canvas.width || p.y < 0 || p.y > canvas.height) {
            projectiles.splice(i, 1);
        }
    }
}

// ==================== ENEMIES ====================
function spawnEnemies() {
    if (frame - lastSpawn > Math.max(40, 90 - survivedTime / 2)) { // gets faster over time
        lastSpawn = frame;

        let enemy = { radius: 13, speed: 1.4 + survivedTime / 100 };
        
        // Spawn from random edge
        const side = Math.floor(Math.random() * 4);
        if (side === 0) { enemy.x = -20; enemy.y = Math.random() * canvas.height; }           // left
        else if (side === 1) { enemy.x = canvas.width + 20; enemy.y = Math.random() * canvas.height; } // right
        else if (side === 2) { enemy.y = -20; enemy.x = Math.random() * canvas.width; }        // top
        else { enemy.y = canvas.height + 20; enemy.x = Math.random() * canvas.width; }         // bottom

        enemies.push(enemy);
    }
}

function updateEnemies() {
    for (let i = 0; i < enemies.length; i++) {
        let e = enemies[i];
        const dx = player.x - e.x;
        const dy = player.y - e.y;
        const dist = Math.hypot(dx, dy);

        if (dist > 0) {
            e.x += (dx / dist) * e.speed;
            e.y += (dy / dist) * e.speed;
        }
    }
}

// ==================== COLLISIONS ====================
function checkCollisions() {
    // Projectile vs Enemy
    for (let i = projectiles.length - 1; i >= 0; i--) {
        let p = projectiles[i];
        for (let j = enemies.length - 1; j >= 0; j--) {
            let e = enemies[j];
            const dx = p.x - e.x;
            const dy = p.y - e.y;
            if (Math.hypot(dx, dy) < p.radius || 8 + e.radius) {  // 8 = projectile size
                projectiles.splice(i, 1);
                enemies.splice(j, 1);
                score += 10;
                scoreEl.textContent = score;
                break;
            }
        }
    }

    // Player vs Enemy = GAME OVER
    for (let i = enemies.length - 1; i >= 0; i--) {
        let e = enemies[i];
        const dx = player.x - e.x;
        const dy = player.y - e.y;
        if (Math.hypot(dx, dy) < player.radius + e.radius) {
            gameRunning = false;
            showGameOver();
        }
    }
}

// ==================== DRAWING ====================
function drawEverything() {
    // Background
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Draw projectiles (yellow knives)
    ctx.fillStyle = '#ffeb3b';
    for (let p of projectiles) {
        ctx.fillRect(p.x - 6, p.y - 2, 12, 4);
    }

    // Draw player (blue hero with eyes)
    ctx.shadowBlur = 25;
    ctx.shadowColor = '#00ccff';
    ctx.fillStyle = player.color;
    ctx.beginPath();
    ctx.arc(player.x, player.y, player.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;

    ctx.fillStyle = 'white';
    ctx.beginPath(); ctx.arc(player.x - 6, player.y - 5, 4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(player.x + 6, player.y - 5, 4, 0, Math.PI * 2); ctx.fill();

    // Draw enemies (red bats)
    ctx.fillStyle = '#ff3366';
    for (let e of enemies) {
        ctx.shadowBlur = 15;
        ctx.shadowColor = '#ff3366';
        ctx.beginPath();
        ctx.arc(e.x, e.y, e.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
        
        // tiny wings
        ctx.fillStyle = '#cc1122';
        ctx.fillRect(e.x - 13, e.y - 6, 8, 4);
        ctx.fillRect(e.x + 5, e.y - 6, 8, 4);
    }
}

// ==================== TIME & UI ====================
function updateTimeAndScore() {
    if (frame % 60 === 0) {
        survivedTime++;
        timeEl.textContent = survivedTime;
    }
}

// ==================== GAME OVER ====================
function showGameOver() {
    finalTimeEl.textContent = survivedTime;
    finalScoreEl.textContent = score;
    gameOverScreen.style.display = 'block';
}

function restartGame() {
    // Reset everything
    enemies = [];
    projectiles = [];
    player.x = canvas.width / 2;
    player.y = canvas.height / 2;
    score = 0;
    survivedTime = 0;
    frame = 0;
    scoreEl.textContent = '0';
    timeEl.textContent = '0';
    gameOverScreen.style.display = 'none';
    gameRunning = true;
    gameLoop();
}

// ==================== START THE GAME ====================
gameLoop();