
const game = document.getElementById("game");
const startButton = document.getElementById("startButton");

const canvas = document.createElement("canvas");
const ctx = canvas.getContext("2d");

game.innerHTML = "";
game.appendChild(canvas);

canvas.style.width = "100%";
canvas.style.height = "100%";
canvas.style.display = "block";
canvas.style.touchAction = "none";

let running = false;
let score = 0;
let speed = 7;
let lane = 0;
let jump = 0;
let sliding = false;
let obstacles = [];
let coins = [];

let lastTiltMove = 0;
let lastFrame = 0;
let spawnTimer = 0;
let tiltEnabled = false;

function resize() {
    canvas.width = game.clientWidth;
    canvas.height = game.clientHeight;
}

window.addEventListener("resize", resize);
resize();

function laneX(lane, depth = 1) {
    return canvas.width / 2 +
        lane * canvas.width * 0.19 * depth;
}

function moveLeft() {
    if (running) lane = Math.max(-1, lane - 1);
}

function moveRight() {
    if (running) lane = Math.min(1, lane + 1);
}

function doJump() {
    if (running && jump === 0 && !sliding) {
        jump = 100;
    }
}

function doSlide() {
    if (running && jump === 0 && !sliding) {
        sliding = true;
        setTimeout(() => sliding = false, 650);
    }
}

// TILT CONTROL

async function enableTilt() {
    if (tiltEnabled) return true;

    try {
        if (
            typeof DeviceOrientationEvent !== "undefined" &&
            typeof DeviceOrientationEvent.requestPermission === "function"
        ) {
            const permission =
                await DeviceOrientationEvent.requestPermission();

            if (permission !== "granted") return false;
        }

        if (typeof DeviceOrientationEvent === "undefined") {
            return false;
        }

        window.addEventListener("deviceorientation", handleTilt);
        tiltEnabled = true;
        return true;
    } catch (error) {
        console.log("Tilt kunde inte aktiveras:", error);
        return false;
    }
}

function handleTilt(event) {
    if (!running || event.gamma === null) return;

    const now = Date.now();

    if (now - lastTiltMove < 450) return;

    if (event.gamma < -20) {
        moveLeft();
        lastTiltMove = now;
    }

    if (event.gamma > 20) {
        moveRight();
        lastTiltMove = now;
    }
}

// KEYBOARD

window.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft" || e.key === "a") moveLeft();
    if (e.key === "ArrowRight" || e.key === "d") moveRight();
    if (e.key === "ArrowUp" || e.key === "w" || e.key === " ") doJump();
    if (e.key === "ArrowDown" || e.key === "s") doSlide();
});

// TOUCH SWIPES

let touchStartX = 0;
let touchStartY = 0;

canvas.addEventListener("touchstart", (e) => {
    touchStartX = e.changedTouches[0].clientX;
    touchStartY = e.changedTouches[0].clientY;
}, { passive: true });

canvas.addEventListener("touchend", (e) => {
    const dx = e.changedTouches[0].clientX - touchStartX;
    const dy = e.changedTouches[0].clientY - touchStartY;

    if (Math.abs(dx) > Math.abs(dy)) {
        if (dx > 30) moveRight();
        if (dx < -30) moveLeft();
    } else {
        if (dy < -30) doJump();
        if (dy > 30) doSlide();
    }
}, { passive: true });

// START GAME

async function startGame() {
    if (running) return;

    await enableTilt();

    running = true;
    score = 0;
    speed = 7;
    lane = 0;
    jump = 0;
    sliding = false;
    obstacles = [];
    coins = [];
    spawnTimer = 0;
    lastFrame = 0;

    startButton.style.display = "none";

    requestAnimationFrame(loop);
}

startButton.addEventListener("click", startGame);

// DRAW WORLD

function drawWorld() {
    const w = canvas.width;
    const h = canvas.height;

    ctx.fillStyle = "#69c8ff";
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = "#267d37";
    ctx.fillRect(0, h * 0.43, w, h);

    ctx.fillStyle = "#555";

    ctx.beginPath();
    ctx.moveTo(w * 0.37, h * 0.43);
    ctx.lineTo(w * 0.63, h * 0.43);
    ctx.lineTo(w * 0.98, h);
    ctx.lineTo(w * 0.02, h);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = "white";
    ctx.lineWidth = 3;

    for (let i = 1; i <= 2; i++) {
        const x = w * (0.37 + i * 0.13);

        ctx.beginPath();
        ctx.moveTo(x, h * 0.43);
        ctx.lineTo(w * (0.02 + i * 0.32), h);
        ctx.stroke();
    }
}

// PLAYER

function drawPlayer() {
    const h = canvas.height;
    const x = laneX(lane, 1);
    const y = h * 0.77 - jump;

    ctx.fillStyle = "#ffcc00";

    if (sliding) {
        ctx.fillRect(x - 35, y + 15, 70, 35);
    } else {
        ctx.fillRect(x - 22, y - 70, 44, 75);

        ctx.fillStyle = "#ffdf80";
        ctx.beginPath();
        ctx.arc(x, y - 88, 18, 0, Math.PI * 2);
        ctx.fill();
    }

    ctx.fillStyle = "#222";
    ctx.fillRect(x - 19, y + 5, 14, 30);
    ctx.fillRect(x + 5, y + 5, 14, 30);
}

// SPAWN OBJECTS

function spawnObjects(delta) {
    spawnTimer += delta;

    if (spawnTimer > 750) {
        spawnTimer = 0;

        const randomLane = Math.floor(Math.random() * 3) - 1;

        obstacles.push({
            lane: randomLane,
            z: 0,
            type: Math.random() < 0.5 ? "block" : "bar"
        });
    }

    if (Math.random() < 0.025) {
        coins.push({
            lane: Math.floor(Math.random() * 3) - 1,
            z: 0
        });
    }
}

// DRAW OBJECTS

function drawObjects(delta) {
    const h = canvas.height;

    obstacles.forEach(o => {
        o.z += speed * delta / 3500;

        const x = laneX(o.lane, o.z);
        const y = h * (0.43 + o.z * 0.57);
        const size = 10 + o.z * 55;

        ctx.fillStyle =
            o.type === "block" ? "#d92727" : "#ff8800";

        ctx.fillRect(x - size / 2, y - size, size, size);
    });

    coins.forEach(c => {
        c.z += speed * delta / 3500;

        const x = laneX(c.lane, c.z);
        const y = h * (0.43 + c.z * 0.57);
        const size = 5 + c.z * 20;

        ctx.fillStyle = "gold";
        ctx.beginPath();
        ctx.arc(x, y - size, size, 0, Math.PI * 2);
        ctx.fill();
    });

    obstacles = obstacles.filter(o => o.z < 1.1);
    coins = coins.filter(c => c.z < 1.1);
}

// COLLISIONS

function checkCollisions() {
    for (const o of obstacles) {
        if (
            o.z > 0.88 &&
            o.z < 1.02 &&
            o.lane === lane
        ) {
            if (o.type === "block" && jump > 35) continue;
            if (o.type === "bar" && sliding) continue;

            endGame();
            return;
        }
    }

    coins = coins.filter(c => {
        if (
            c.z > 0.88 &&
            c.z < 1.02 &&
            c.lane === lane
        ) {
            score += 10;
            return false;
        }

        return true;
    });
}

// SCORE

function drawScore() {
    ctx.fillStyle = "white";
    ctx.font = "bold 22px Arial";
    ctx.fillText("POÄNG: " + score, 20, 35);
}

// GAME OVER

function endGame() {
    running = false;

    startButton.textContent = "SPELA IGEN";
    startButton.style.display = "inline-block";
}

// GAME LOOP

function loop(timestamp) {
    if (!running) return;

    const delta = lastFrame
        ? Math.min(timestamp - lastFrame, 50)
        : 16;

    lastFrame = timestamp;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    drawWorld();

    if (jump > 0) {
        jump = Math.max(0, jump - delta * 0.3);
    }

    spawnObjects(delta);
    drawObjects(delta);
    drawPlayer();
    drawScore();
    checkCollisions();

    score++;
    speed = Math.min(15, 7 + score / 1000);

    if (running) {
        requestAnimationFrame(loop);
    }
}
