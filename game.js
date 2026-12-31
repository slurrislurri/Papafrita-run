
let score = 0;
let coins = 0;
let gameRunning = false;

const startButton = document.getElementById("startButton");
const gameOverScreen = document.getElementById("gameOver");
const scoreDisplay = document.getElementById("score");

function startGame() {
    score = 0;
    coins = 0;
    gameRunning = true;

    if (gameOverScreen) {
        gameOverScreen.style.display = "none";
    }

    if (startButton) {
        startButton.style.display = "none";
    }

    updateScore();
    console.log("Game started!");
}

function updateScore() {
    if (scoreDisplay) {
        scoreDisplay.textContent = score;
    }
}

function endGame() {
    gameRunning = false;

    if (gameOverScreen) {
        gameOverScreen.style.display = "block";
    }

    if (startButton) {
        startButton.style.display = "block";
        startButton.textContent = "PLAY AGAIN";
    }
}

if (startButton) {
    startButton.addEventListener("click", startGame);
}
