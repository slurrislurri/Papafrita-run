
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";
import { USDZLoader } from "https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/loaders/USDZLoader.js";

const container = document.getElementById("game");
const startButton = document.getElementById("startButton");
const restartButton = document.getElementById("restartButton");
const menu = document.getElementById("menu");
const gameOver = document.getElementById("gameOver");
const hud = document.getElementById("hud");
const controls = document.getElementById("controls");
const scoreText = document.getElementById("score");
const coinsText = document.getElementById("coins");
const sound = document.getElementById("gameSound");

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x87ceeb);
scene.fog = new THREE.Fog(0x87ceeb, 20, 100);

const camera = new THREE.PerspectiveCamera(
  65, window.innerWidth / window.innerHeight, 0.1, 200
);
camera.position.set(0, 5, 10);
camera.lookAt(0, 1, -5);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
container.appendChild(renderer.domElement);

scene.add(new THREE.HemisphereLight(0xffffff, 0x555577, 2));

const light = new THREE.DirectionalLight(0xffffff, 2);
light.position.set(5, 10, 5);
scene.add(light);

// Road
const road = new THREE.Mesh(
  new THREE.PlaneGeometry(12, 150),
  new THREE.MeshStandardMaterial({ color: 0x333333 })
);
road.rotation.x = -Math.PI / 2;
road.position.z = -55;
scene.add(road);

// Road markings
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

// City
for (let i = 0; i < 45; i++) {
  for (const side of [-1, 1]) {
    const height = 4 + Math.random() * 12;
    const building = new THREE.Mesh(
      new THREE.BoxGeometry(3, height, 4),
      new THREE.MeshStandardMaterial({
        color: new THREE.Color().setHSL(Math.random(), 0.4, 0.35)
      })
    );
    building.position.set(side * 10, height / 2, -i * 5);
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

// Load the yellow 3D character
const loader = new USDZLoader();

loader.load(
  "./gul-jatte.usdz",
  (model) => {
    player.remove(placeholder);
    model.scale.setScalar(1);
    model.position.set(0, 0, 0);
    player.add(model);
    console.log("Character loaded!");
  },
  undefined,
  (error) => {
    console.error("Character loading failed:", error);
  }
);

// Game variables
const lanes = [-3, 0, 3];
let lane = 1;
let jumping = false;
let jumpVelocity = 0;
let running = false;
let score = 0;
let coins = 0;
let speed = 0.25;
let spawnTimer = 0;
let objects = [];

function updateHUD() {
  scoreText.textContent = score;
  coinsText.textContent = coins;
}

function startGame() {
  score = 0;
  coins = 0;
  speed = 0.25;
  lane = 1;
  jumping = false;
  jumpVelocity = 0;
  spawnTimer = 0;

  objects.forEach(object => scene.remove(object.mesh));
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
  document.getElementById("finalScore").textContent = "Score: " + score;
}

function moveLeft() {
  if (running) lane = Math.max(0, lane - 1);
}

function moveRight() {
  if (running) lane = Math.min(2, lane + 1);
}

function jump() {
  if (running && !jumping) {
    jumping = true;
    jumpVelocity = 0.22;
  }
}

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

startButton.addEventListener("click", startGame);
restartButton.addEventListener("click", startGame);

document.getElementById("leftButton").addEventListener("click", moveLeft);
document.getElementById("rightButton").addEventListener("click", moveRight);
document.getElementById("jumpButton").addEventListener("click", jump);

window.addEventListener("keydown", event => {
  if (event.key === "ArrowLeft" || event.key === "a") moveLeft();
  if (event.key === "ArrowRight" || event.key === "d") moveRight();
  if (event.key === " " || event.key === "ArrowUp") jump();
});

let lastTime = 0;

function animate(time) {
  requestAnimationFrame(animate);

  const delta = Math.min((time - lastTime) / 16.67, 2);
  lastTime = time;

  if (running) {
    score += Math.floor(delta);
    speed = Math.min(0.55, 0.25 + score / 5000);

    player.position.x += (lanes[lane] - player.position.x) * 0.2;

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
      const object = objects[i];
      object.mesh.position.z += speed * delta;

      if (object.type === "coin") {
        object.mesh.rotation.y += 0.08 * delta;
      }

      const close =
        Math.abs(object.mesh.position.z - player.position.z) < 1.3 &&
        Math.abs(object.mesh.position.x - player.position.x) < 1.3;

      if (close) {
        if (object.type === "coin") {
          coins++;
          scene.remove(object.mesh);
          objects.splice(i, 1);
          continue;
        } else if (player.position.y < 1) {
          endGame();
          break;
        }
      }

      if (object.mesh.position.z > 8) {
        scene.remove(object.mesh);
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

