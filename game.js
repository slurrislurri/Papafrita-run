
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";
import { USDZLoader } from "https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/loaders/USDZLoader.js";

const game = document.getElementById("game");
const menu = document.getElementById("menu");
const gameOver = document.getElementById("gameOver");
const startButton = document.getElementById("startButton");
const restartButton = document.getElementById("restartButton");
const scoreText = document.getElementById("score");
const coinsText = document.getElementById("coins");
const finalScore = document.getElementById("finalScore");
const leftButton = document.getElementById("leftButton");
const rightButton = document.getElementById("rightButton");
const jumpButton = document.getElementById("jumpButton");
const sound = document.getElementById("gameSound");

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x87ceeb);
scene.fog = new THREE.Fog(0x87ceeb, 25, 100);

const camera = new THREE.PerspectiveCamera(
  65,
  window.innerWidth / window.innerHeight,
  0.1,
  200
);
camera.position.set(0, 6, 11);
camera.lookAt(0, 1, -8);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
game.appendChild(renderer.domElement);

scene.add(new THREE.HemisphereLight(0xffffff, 0x555566, 2));

const sunlight = new THREE.DirectionalLight(0xffffff, 2);
sunlight.position.set(-5, 12, 8);
scene.add(sunlight);

const road = new THREE.Mesh(
  new THREE.BoxGeometry(10, 0.2, 200),
  new THREE.MeshStandardMaterial({ color: 0x333333 })
);
road.position.set(0, -0.15, -75);
scene.add(road);

const ground = new THREE.Mesh(
  new THREE.BoxGeometry(200, 0.2, 200),
  new THREE.MeshStandardMaterial({ color: 0x3c9b50 })
);
ground.position.set(0, -0.3, -75);
scene.add(ground);

for (let z = -5; z > -160; z -= 10) {
  for (const x of [-1.67, 1.67]) {
    const line = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 0.03, 4),
      new THREE.MeshStandardMaterial({ color: 0xffffff })
    );
    line.position.set(x, 0, z);
    scene.add(line);
  }

  for (const side of [-1, 1]) {
    const height = 5 + Math.random() * 12;
    const building = new THREE.Mesh(
      new THREE.BoxGeometry(5, height, 7),
      new THREE.MeshStandardMaterial({
        color: new THREE.Color().setHSL(Math.random(), 0.35, 0.45)
      })
    );
    building.position.set(side * 9, height / 2 - 0.2, z);
    scene.add(building);
  }
}

const player = new THREE.Group();
scene.add(player);
player.position.set(0, 0, 3);

const placeholder = new THREE.Group();
const yellowBody = new THREE.Mesh(
  new THREE.SphereGeometry(0.65, 24, 20),
  new THREE.MeshStandardMaterial({ color: 0xffd500 })
);
yellowBody.position.y = 1.2;
placeholder.add(yellowBody);

const eyeMaterial = new THREE.MeshStandardMaterial({ color: 0x222222 });
for (const x of [-0.22, 0.22]) {
  const eye = new THREE.Mesh(
    new THREE.SphereGeometry(0.07, 12, 12),
    eyeMaterial
  );
  eye.position.set(x, 1.35, 0.55);
  placeholder.add(eye);
}
player.add(placeholder);

const loader = new USDZLoader();
loader.load(
  "./gul-jatte.usdz",
  (model) => {
    model.scale.setScalar(0.7);
    model.position.set(0, 0, 0);
    player.remove(placeholder);
    player.add(model);
  },
  undefined,
  (error) => console.error("Could not load character model:", error)
);

let lane = 1;
const lanePositions = [-3, 0, 3];
let running = false;
let jumping = false;
let jumpVelocity = 0;
let score = 0;
let coins = 0;
let speed = 0.25;
let frames = 0;

const obstacles = [];
const coinObjects = [];

function createObstacle() {
  const obstacle = new THREE.Mesh(
    new THREE.BoxGeometry(1.5, 1.5, 1.5),
    new THREE.MeshStandardMaterial({ color: 0xe53935 })
  );
  obstacle.position.set(
    lanePositions[Math.floor(Math.random() * 3)],
    0.75,
    -85
  );
  scene.add(obstacle);
  obstacles.push(obstacle);
}

function createCoin() {
  const coin = new THREE.Mesh(
    new THREE.TorusGeometry(0.35, 0.12, 8, 20),
    new THREE.MeshStandardMaterial({
      color: 0xffd700,
      metalness: 0.7,
      roughness: 0.2
    })
  );
  coin.position.set(
    lanePositions[Math.floor(Math.random() * 3)],
    1.2,
    -85
  );
  scene.add(coin);
  coinObjects.push(coin);
}

function moveLeft() {
  if (!running) return;
  lane = Math.max(0, lane - 1);
}

function moveRight() {
  if (!running) return;
  lane = Math.min(2, lane + 1);
}

function jump() {
  if (!running || jumping) return;
  jumping = true;
  jumpVelocity = 0.22;
}

leftButton.addEventListener("click", moveLeft);
rightButton.addEventListener("click", moveRight);
jumpButton.addEventListener("click", jump);

document.addEventListener("keydown", (event) => {
  if (event.key === "ArrowLeft" || event.key.toLowerCase() === "a") moveLeft();
  if (event.key === "ArrowRight" || event.key.toLowerCase() === "d") moveRight();
  if (event.key === " " || event.key === "ArrowUp") jump();
});

let touchStartX = 0;
let touchStartY = 0;

renderer.domElement.addEventListener("touchstart", (event) => {
  touchStartX = event.changedTouches[0].clientX;
  touchStartY = event.changedTouches[0].clientY;
}, { passive: true });

renderer.domElement.addEventListener("touchend", (event) => {
  const dx = event.changedTouches[0].clientX - touchStartX;
  const dy = event.changedTouches[0].clientY - touchStartY;

  if (Math.abs(dx) > 35) {
    if (dx < 0) moveLeft();
    else moveRight();
  } else if (dy < -35) {
    jump();
  }
}, { passive: true });

function endGame() {
  running = false;
  finalScore.textContent = Math.floor(score);
  gameOver.style.display = "flex";
}

function resetGame() {
  obstacles.forEach((item) => scene.remove(item));
  coinObjects.forEach((item) => scene.remove(item));
  obstacles.length = 0;
  coinObjects.length = 0;

  lane = 1;
  score = 0;
  coins = 0;
  speed = 0.25;
  frames = 0;
  jumping = false;
  player.position.set(0, 0, 3);

  scoreText.textContent = "0";
  coinsText.textContent = "0";
}

function startGame() {
  resetGame();
  menu.style.display = "none";
  gameOver.style.display = "none";
  running = true;

  if (sound) {
    sound.currentTime = 0;
    sound.play().catch(() => {});
  }
}

startButton.addEventListener("click", startGame);
restartButton.addEventListener("click", startGame);

function animate() {
  requestAnimationFrame(animate);

  if (running) {
    frames++;
    score += 0.1;
    speed = 0.25 + Math.min(score / 2000, 0.2);
    scoreText.textContent = Math.floor(score);

    player.position.x += (lanePositions[lane] - player.position.x) * 0.2;

    if (jumping) {
      player.position.y += jumpVelocity;
      jumpVelocity -= 0.012;

      if (player.position.y <= 0) {
        player.position.y = 0;
        jumping = false;
      }
    }

    if (frames % 75 === 0) createObstacle();
    if (frames % 45 === 0) createCoin();

    for (let i = obstacles.length - 1; i >= 0; i--) {
      const item = obstacles[i];
      item.position.z += speed;

      if (
        Math.abs(item.position.z - player.position.z) < 1.2 &&
        Math.abs(item.position.x - player.position.x) < 1.2 &&
        player.position.y < 1
      ) {
        endGame();
      }

      if (item.position.z > 12) {
        scene.remove(item);
        obstacles.splice(i, 1);
      }
    }

    for (let i = coinObjects.length - 1; i >= 0; i--) {
      const coin = coinObjects[i];
      coin.position.z += speed;
      coin.rotation.y += 0.08;

      if (
        Math.abs(coin.position.z - player.position.z) < 1.2 &&
        Math.abs(coin.position.x - player.position.x) < 1.2
      ) {
        coins++;
        coinsText.textContent = coins;
        scene.remove(coin);
        coinObjects.splice(i, 1);
      } else if (coin.position.z > 12) {
        scene.remove(coin);
        coinObjects.splice(i, 1);
      }
    }
  }

  renderer.render(scene, camera);
}

window.addEventListener("resize", () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

animate();


