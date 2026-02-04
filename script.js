/** * CONFIGURAÇÕES GERAIS
 */
const GameState = { MENU: 0, JOGANDO: 1, GAME_OVER: 2 };
let currentState = GameState.MENU;

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

// Ajuste inicial do Canvas
canvas.width = window.innerWidth;
canvas.height = window.innerHeight;

const FPS = 30;
const FRICTION = 0.7; 
const SHIP_SIZE = 30;
const TURN_SPEED = 360; 
const SHIP_THRUST = 5; 

const ASTEROID_NUM = 5; 
const ASTEROID_SIZE = 100; 
const ASTEROID_SPD = 50; 
const ASTEROID_VERT = 10; 

const LASER_MAX = 10; 
const LASER_SPD = 500; 
const LASER_DIST = 0.6; 

const audioCtx = new (window.AudioContext || window.webkitAudioContext)();

/** * VARIÁVEIS DE JOGO
 */
let score = 0;
let ship, asteroids, particles;

// Inicializa ou Reseta o Jogo
function resetGame() {
    score = 0;
    particles = [];
    ship = {
        x: canvas.width / 2,
        y: canvas.height / 2,
        r: SHIP_SIZE / 2,
        a: 90 / 180 * Math.PI, 
        rot: 0,
        thrusting: false,
        thrust: { x: 0, y: 0 },
        lasers: []
    };
    createAsteroids();
}

/** * LOOP PRINCIPAL
 */
setInterval(update, 1000 / FPS);
resetGame(); // Garante que tudo comece limpo

function update() {
    // 1. Limpar Fundo
    ctx.fillStyle = "black";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    if (currentState === GameState.MENU) {
        drawMenu();
    } else if (currentState === GameState.JOGANDO) {
        updatePhysics();
        drawGame();
        checkCollisions();
    } else if (currentState === GameState.GAME_OVER) {
        drawGameOver();
    }
}

/** * FÍSICA E MOVIMENTAÇÃO
 */
function updatePhysics() {
    // Nave
    if (ship.thrusting) {
        ship.thrust.x += SHIP_THRUST * Math.cos(ship.a) / FPS;
        ship.thrust.y -= SHIP_THRUST * Math.sin(ship.a) / FPS;
        createThrustParticles();
    } else {
        ship.thrust.x -= FRICTION * ship.thrust.x / FPS;
        ship.thrust.y -= FRICTION * ship.thrust.y / FPS;
    }

    ship.a += ship.rot;
    ship.x += ship.thrust.x;
    ship.y += ship.thrust.y;
    handleScreenWrap(ship);

    // Asteroides
    asteroids.forEach(a => {
        a.x += a.xv;
        a.y += a.yv;
        handleScreenWrap(a);
    });

    // Lasers
    for (let i = ship.lasers.length - 1; i >= 0; i--) {
        let l = ship.lasers[i];
        l.x += l.xv;
        l.y += l.yv;
        l.dist += Math.sqrt(l.xv**2 + l.yv**2);

        if (l.dist > LASER_DIST * canvas.width) {
            ship.lasers.splice(i, 1);
        } else {
            handleScreenWrap(l);
        }
    }

    // Partículas
    for (let i = particles.length - 1; i >= 0; i--) {
        let p = particles[i];
        p.x += p.xv;
        p.y += p.yv;
        p.life -= 0.05;
        if (p.life <= 0) particles.splice(i, 1);
    }
}

/** * RENDERIZAÇÃO
 */
function drawGame() {
    // Score
    ctx.fillStyle = "white";
    ctx.font = "20px Courier New";
    ctx.fillText("Score: " + score, 30, 40);

    // Desenhar tudo
    asteroids.forEach(drawAsteroid);
    
    ship.lasers.forEach(l => {
        ctx.fillStyle = "salmon";
        ctx.beginPath();
        ctx.arc(l.x, l.y, SHIP_SIZE / 15, 0, Math.PI * 2);
        ctx.fill();
    });

    particles.forEach(p => {
        ctx.fillStyle = p.color || `rgba(150, 150, 150, ${p.life})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 2, 0, Math.PI * 2);
        ctx.fill();
    });

    if (ship.thrusting) drawThrustEffect();
    drawShip();
}

function drawShip() {
    ctx.strokeStyle = "white";
    ctx.lineWidth = SHIP_SIZE / 20;
    ctx.beginPath();
    ctx.moveTo(ship.x + 4/3 * ship.r * Math.cos(ship.a), ship.y - 4/3 * ship.r * Math.sin(ship.a));
    ctx.lineTo(ship.x - ship.r * (2/3 * Math.cos(ship.a) + Math.sin(ship.a)), ship.y + ship.r * (2/3 * Math.sin(ship.a) - Math.cos(ship.a)));
    ctx.lineTo(ship.x - ship.r * (2/3 * Math.cos(ship.a) - Math.sin(ship.a)), ship.y + ship.r * (2/3 * Math.sin(ship.a) + Math.cos(ship.a)));
    ctx.closePath();
    ctx.stroke();
}

function drawAsteroid(a) {
    ctx.strokeStyle = "slategrey";
    ctx.lineWidth = SHIP_SIZE / 20;
    ctx.beginPath();
    ctx.moveTo(a.x + a.r * a.offs[0] * Math.cos(a.a), a.y + a.r * a.offs[0] * Math.sin(a.a));
    for (let j = 1; j < a.vert; j++) {
        ctx.lineTo(a.x + a.r * a.offs[j] * Math.cos(a.a + j * Math.PI * 2 / a.vert), a.y + a.r * a.offs[j] * Math.sin(a.a + j * Math.PI * 2 / a.vert));
    }
    ctx.closePath();
    ctx.stroke();
}

function drawThrustEffect() {
    ctx.fillStyle = "red";
    ctx.strokeStyle = "yellow";
    ctx.beginPath();
    ctx.moveTo(ship.x - ship.r * (2/3 * Math.cos(ship.a) + 0.5 * Math.sin(ship.a)), ship.y + ship.r * (2/3 * Math.sin(ship.a) - 0.5 * Math.cos(ship.a)));
    ctx.lineTo(ship.x - ship.r * 5/3 * Math.cos(ship.a), ship.y + ship.r * 5/3 * Math.sin(ship.a));
    ctx.lineTo(ship.x - ship.r * (2/3 * Math.cos(ship.a) - 0.5 * Math.sin(ship.a)), ship.y + ship.r * (2/3 * Math.sin(ship.a) + 0.5 * Math.cos(ship.a)));
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
}

/** * COLISÕES E LÓGICA DE OBJETO
 */
function checkCollisions() {
    // Lasers vs Asteroides
    for (let i = ship.lasers.length - 1; i >= 0; i--) {
        for (let j = asteroids.length - 1; j >= 0; j--) {
            let l = ship.lasers[i];
            let a = asteroids[j];
            if (distBetweenPoints(l.x, l.y, a.x, a.y) < a.r) {
                destroyAsteroid(j);
                ship.lasers.splice(i, 1);
                break;
            }
        }
    }

    // Nave vs Asteroides
    for (let a of asteroids) {
        if (distBetweenPoints(ship.x, ship.y, a.x, a.y) < ship.r + a.r) {
            gameOver();
        }
    }
}

function destroyAsteroid(index) {
    let a = asteroids[index];
    playExplosionSound();
    createExplosion(a.x, a.y, "slategrey");
    
    if (a.r > ASTEROID_SIZE / 4) {
        asteroids.push(newAsteroid(a.x, a.y, a.r / 2));
        asteroids.push(newAsteroid(a.x, a.y, a.r / 2));
    }
    
    score += (a.r > ASTEROID_SIZE / 3) ? 20 : 50;
    asteroids.splice(index, 1);
    if (asteroids.length === 0) createAsteroids();
}

function handleScreenWrap(obj) {
    if (obj.x < 0 - obj.r) obj.x = canvas.width + obj.r;
    else if (obj.x > canvas.width + obj.r) obj.x = 0 - obj.r;
    if (obj.y < 0 - obj.r) obj.y = canvas.height + obj.r;
    else if (obj.y > canvas.height + obj.r) obj.y = 0 - obj.r;
}

/** * UTILITÁRIOS (SOM, PARTICULAS, CRIAÇÃO)
 */
function createAsteroids() {
    asteroids = [];
    let x, y;
    for (let i = 0; i < ASTEROID_NUM; i++) {
        do {
            x = Math.floor(Math.random() * canvas.width);
            y = Math.floor(Math.random() * canvas.height);
        } while (distBetweenPoints(ship.x, ship.y, x, y) < ASTEROID_SIZE * 2);
        asteroids.push(newAsteroid(x, y));
    }
}

function newAsteroid(x, y, r = null) {
    let radius = r ? r : ASTEROID_SIZE / 2;
    let speedMult = r ? 1.5 : 1;
    let ast = {
        x: x, y: y,
        xv: (Math.random() * ASTEROID_SPD * speedMult / FPS) * (Math.random() < 0.5 ? 1 : -1),
        yv: (Math.random() * ASTEROID_SPD * speedMult / FPS) * (Math.random() < 0.5 ? 1 : -1),
        r: radius,
        a: Math.random() * Math.PI * 2,
        vert: Math.floor(Math.random() * (ASTEROID_VERT + 1) + ASTEROID_VERT / 2),
        offs: []
    };
    for (let i = 0; i < ast.vert; i++) ast.offs.push(Math.random() * 0.4 * 2 + 1 - 0.4);
    return ast;
}

function createThrustParticles() {
    for (let i = 0; i < 2; i++) {
        particles.push({
            x: ship.x - ship.r * Math.cos(ship.a),
            y: ship.y + ship.r * Math.sin(ship.a),
            xv: -Math.cos(ship.a) * 2 + (Math.random() - 0.5),
            yv: Math.sin(ship.a) * 2 + (Math.random() - 0.5),
            life: 0.6,
            color: Math.random() > 0.5 ? "orange" : "yellow"
        });
    }
}

function createExplosion(x, y, color) {
    for (let i = 0; i < 15; i++) {
        particles.push({
            x: x, y: y,
            xv: (Math.random() - 0.5) * 10,
            yv: (Math.random() - 0.5) * 10,
            life: 1.0,
            color: color
        });
    }
}

function playExplosionSound() {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.connect(gain); gain.connect(audioCtx.destination);
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(150, audioCtx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.5);
    gain.gain.setValueAtTime(0.3, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.5);
    osc.start(); osc.stop(audioCtx.currentTime + 0.5);
}

function playLaserSound() {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.connect(gain); gain.connect(audioCtx.destination);
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(800, audioCtx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.1);
    gain.gain.setValueAtTime(0.1, audioCtx.currentTime);
    osc.start(); osc.stop(audioCtx.currentTime + 0.1);
}

function distBetweenPoints(x1, y1, x2, y2) {
    return Math.sqrt(Math.pow(x2 - x1, 2) + Math.pow(y2 - y1, 2));
}

/** * MENUS E INTERFACE
 */
function drawMenu() {
    ctx.textAlign = "center";
    ctx.fillStyle = "white";
    ctx.font = "bold 60px Courier New";
    ctx.fillText("ASTEROIDS JS", canvas.width / 2, canvas.height / 2 - 50);
    ctx.font = "20px Courier New";
    ctx.fillText("Pressione ESPAÇO para Iniciar", canvas.width / 2, canvas.height / 2 + 50);
}

function drawGameOver() {
    ctx.textAlign = "center";
    ctx.fillStyle = "red";
    ctx.font = "bold 60px Courier New";
    ctx.fillText("GAME OVER", canvas.width / 2, canvas.height / 2 - 50);
    ctx.fillStyle = "white";
    ctx.font = "20px Courier New";
    ctx.fillText("Score Final: " + score, canvas.width / 2, canvas.height / 2 + 20);
    ctx.fillText("Pressione ESPAÇO para Reiniciar", canvas.width / 2, canvas.height / 2 + 80);
}

function gameOver() {
    playExplosionSound();
    currentState = GameState.GAME_OVER;
}

/** * INPUTS (TECLADO)
 */
document.addEventListener("keydown", (ev) => {
    if (audioCtx.state === 'suspended') audioCtx.resume();

    if (ev.keyCode === 32) { // ESPAÇO
        if (currentState === GameState.MENU || currentState === GameState.GAME_OVER) {
            resetGame();
            currentState = GameState.JOGANDO;
        } else {
            shootLaser();
        }
    }

    switch (ev.keyCode) {
        case 37: ship.rot = TURN_SPEED / 180 * Math.PI / FPS; break;
        case 38: ship.thrusting = true; break;
        case 39: ship.rot = -TURN_SPEED / 180 * Math.PI / FPS; break;
        case 70: toggleFullScreen(); break;
    }
});

document.addEventListener("keyup", (ev) => {
    switch (ev.keyCode) {
        case 37: case 39: ship.rot = 0; break;
        case 38: ship.thrusting = false; break;
    }
});

function shootLaser() {
    if (ship.lasers.length < LASER_MAX) {
        playLaserSound();
        ship.lasers.push({
            x: ship.x + 4 / 3 * ship.r * Math.cos(ship.a),
            y: ship.y - 4 / 3 * ship.r * Math.sin(ship.a),
            xv: LASER_SPD * Math.cos(ship.a) / FPS,
            yv: -LASER_SPD * Math.sin(ship.a) / FPS,
            dist: 0
        });
    }
}

function toggleFullScreen() {
    if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen();
    } else {
        document.exitFullscreen();
    }
}

window.addEventListener("resize", () => {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
});