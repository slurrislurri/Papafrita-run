
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";
import { USDZLoader } from "https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/loaders/USDZLoader.js";

const container = document.getElementById("game");

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x87ceeb);
scene.fog = new THREE.Fog(0x87ceeb, 25, 100);

const camera = new THREE.PerspectiveCamera(
  65,
  window.innerWidth / window.innerHeight,
  0.1,
  200
);
camera.position.set(0, 5, 9);
camera.lookAt(0, 1, -5);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
container.appendChild(renderer.domElement);

scene.add(new THREE.HemisphereLight(0xffffff, 0x555577, 2));

const sunlight = new THREE.DirectionalLight(0xffffff, 2);
sunlight.position.set(5, 10, 5);
scene.add(sunlight);

// Road
const road = new THREE.Mesh(
  new THREE.PlaneGeometry(12, 150),
  new THREE.MeshStandardMaterial({ color: 0x333333 })
);
road.rotation.x = -Math.PI / 2;
road.position.z = -55;
scene.add(road);

// Road lines
for (let z = 5; z > -120; z -= 8) {
  for (const x of [-2, 2]) {
    const line = new THREE.Mesh(
      new THREE.BoxGeometry(0.12, 0.03, 3),
      new THREE.MeshStandardMaterial({ color: 0xffffff })
    );
    line.position.set(x, 0.03, z);
    scene.add(line);
  }
}

// City buildings
for (let i = 0; i < 45; i++) {
  for (const side of [-1, 1]) {
    const height = 4 + Math.random() * 12;
    const building = new THREE.Mesh(
      new THREE.BoxGeometry(3, height, 4),
      new THREE.MeshStandardMaterial({
        color: new THREE.Color().setHSL(Math.random(), 0.4, 0.35)
      })
    );
    building.position.set(side * (9 + Math.random() * 4), height / 2, -i * 5);
    scene.add(building);
  }
}

// Player
const player = new THREE.Group();
player.position.set(0, 0, 2);
scene.add(player);

const placeholder = new THREE.Mesh(
  new THREE.BoxGeometry(1, 2, 1),
  new THREE.MeshStandardMaterial({ color: 0xff3333 })
);
placeholder.position.y = 1;
player.add(placeholder);

const loader = new USDZLoader();

const loader = new USDZLoader();

loader.load(
  "./gul-jatte.usdz",
  (model) => {
    player.remove(placeholder);

    model.scale.setScalar(1);
    model.position.set(0, 0, 0);

    player.add(model);

    console.log("3D character loaded!");
  },
  undefined,
  (error) => {
    console.error("3D model loading failed:", error);
  }
);

  undefined,
  (error) => {
    console.error("Could not load 3D character:", error);
  }
);

let lane = 0;
const lanes = [-3, 0, 3];
let jumping = false;
let jumpVelocity = 0;
let running = false;
let score = 0;
let coins = 0;
let speed = 0.25;
let objects = [];
let spawnTimer = 0;

const scoreText = document.getElementById("score");
const coinsText = document.getElementById("coins");
const menu = document.getElementById("menu");
const gameOver = document.getElementById("gameOver");
const hud = document.getElementById("hud");
const controls = document.getElementById("controls");
const sound = document.getElementById("gameSound");

function makeObject(type) {
  const mesh = new THREE.Mesh(
    type === "coin"
      ? new THREE.TorusGeometry(0.45, 0.15, 8, 16)
      : new THREE.BoxGeometry(1.5, 1.5, 1.5),
    new THREE.MeshStandardMaterial({
      color: type === "coin" ? 0xffd700 : 0xff3333
    })
  );

  mesh.position.set(
    lanes[Math.floor(Math.random() * 3)],
    type === "coin" ? 1.2 : 0.75,
    -65
  );

  scene.add(mesh);
  objects.push({ mesh, type });
}

function startGame() {
  score = 0;
  coins = 0;
  speed = 0.25;
  lane = 0;
  jumping = false;
  jumpVelocity = 0;
  spawnTimer = 0;

  objects.forEach(o => scene.remove(o.mesh));
  objects = [];

  player.position.set(0, 0, 2);

  menu.style.display = "none";
  gameOver.style.display = "none";
  hud.style.display = "block";
  controls.style.display = "flex";

  running = true;

  sound.currentTime = 0;
  sound.play().catch(() => {});

  updateHUD();
}

function endGame() {
  running = false;
  sound.pause();
  controls.style.display = "none";
  gameOver.style.display = "flex";
  document.getElementById("finalScore").textContent =
    "Score: " + score;
}

function updateHUD() {
  scoreText.textContent = score;
  coinsText.textContent = coins;
}

function moveLeft() {
  if (running) lane = Math.max(-1, lane - 1);
}

function moveRight() {
  if (running) lane = Math.min(1, lane + 1);
}

function jump() {
  if (running && !jumping) {
    jumping = true;
    jumpVelocity = 0.22;
  }
}

document.getElementById("startButton").addEventListener("click", startGame);
document.getElementById("restartButton").addEventListener("click", startGame);
document.getElementById("leftButton").addEventListener("click", moveLeft);
document.getElementById("rightButton").addEventListener("click", moveRight);
document.getElementById("jumpButton").addEventListener("click", jump);

window.addEventListener("keydown", (e) => {
  if (e.key === "ArrowLeft" || e.key === "a") moveLeft();
  if (e.key === "ArrowRight" || e.key === "d") moveRight();
  if (e.key === " " || e.key === "ArrowUp") jump();
});

// Phone tilt
window.addEventListener("deviceorientation", (e) => {
  if (!running || e.gamma === null) return;
  if (e.gamma < -15) lane = -1;
  else if (e.gamma > 15) lane = 1;
  else lane = 0;
});

let lastTime = 0;

function animate(time) {
  requestAnimationFrame(animate);

  const delta = Math.min((time - lastTime) / 16.67, 2);
  lastTime = time;

  if (running) {
    score += Math.floor(delta);
    speed = Math.min(0.55, 0.25 + score / 5000);

    player.position.x += (lanes[lane + 1] - player.position.x) * 0.2;

    if (jumping) {
      player.position.y += jumpVelocity * delta;
      jumpVelocity -= 0.012 * delta;

      if (player.position.y <= 0) {
        player.position.y = 0;
        jumping = false;
      }
    }

    spawnTimer += delta;
    if (spawnTimer > 55) {
      spawnTimer = 0;
      makeObject(Math.random() < 0.35 ? "coin" : "obstacle");
    }

    for (let i = objects.length - 1; i >= 0; i--) {
      const o = objects[i];
      o.mesh.position.z += speed * delta;

      if (o.type === "coin") {
        o.mesh.rotation.y += 0.08 * delta;
      }

      const close =
        Math.abs(o.mesh.position.z - player.position.z) < 1.3 &&
        Math.abs(o.mesh.position.x - player.position.x) < 1.3;

      if (close) {
        if (o.type === "coin") {
          coins++;
          scene.remove(o.mesh);
          objects.splice(i, 1);
          updateHUD();
          continue;
        } else if (player.position.y < 1) {
          endGame();
        }
      }

      if (o.mesh.position.z > 8) {
        scene.remove(o.mesh);
        objects.splice(i, 1);
      }
    }

    updateHUD();
  }

  renderer.render(scene, camera);
}

requestAnimationFrame(animate);

window.addEventListener("resize", () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

