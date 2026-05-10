// =====================================================
// DUCK HUNT - FINAL GAME.JS
// =====================================================

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

canvas.width = window.innerWidth;
canvas.height = window.innerHeight;

// PIXEL PERFECT
ctx.imageSmoothingEnabled = false;
ctx.webkitImageSmoothingEnabled = false;
ctx.mozImageSmoothingEnabled = false;
ctx.msImageSmoothingEnabled = false;

canvas.style.imageRendering = "pixelated";

const video = document.getElementById("video");

// =====================================================
// SPRITES
// =====================================================

const spriteSheet = new Image();
spriteSheet.src = "./assets/sprites.webp";

const bgImage = new Image();
bgImage.src = "./assets/duckhunt-bg-4k.png";

let spritesLoaded = false;

spriteSheet.onload = () => {
  spritesLoaded = true;
  console.log("✅ Sprites Loaded");
};

// =====================================================
// AUDIO
// =====================================================

let audioContext;

function initAudio() {

  audioContext = new (
    window.AudioContext ||
    window.webkitAudioContext
  )();
}

function beep(freq, duration = 0.08) {

  if (!audioContext) return;

  const osc = audioContext.createOscillator();
  const gain = audioContext.createGain();

  osc.connect(gain);
  gain.connect(audioContext.destination);

  osc.frequency.value = freq;

  gain.gain.value = 0.05;

  osc.start();

  gain.gain.exponentialRampToValueAtTime(
    0.0001,
    audioContext.currentTime + duration
  );

  osc.stop(audioContext.currentTime + duration);
}

// =====================================================
// GAME STATE
// =====================================================

const STATE = {
  INTRO: "intro",
  PLAYING: "playing",
  GAMEOVER: "gameover"
};

let gameState = STATE.INTRO;

let score = 0;
let level = 1;
let bullets = 12;
let misses = 0;
let hits = 0;
let totalShots = 0;

let cursorX = canvas.width / 2;
let cursorY = canvas.height / 2;

let pinchCooldown = false;
let animationStarted = false;

// =====================================================
// DOG REWARD
// =====================================================

let showDogReward = false;
let rewardTimer = 0;

// =====================================================
// SPRITES
// =====================================================

const SPRITES = {

  // DOG WALK

  dogWalk: [
    { x: 0, y: 0, w: 60, h: 49 },
    { x: 60, y: 0, w: 60, h: 49 },
    { x: 120, y: 0, w: 60, h: 49 },
    { x: 180, y: 0, w: 60, h: 49 },
    { x: 240, y: 0, w: 60, h: 49 }
  ],

  // DOG HOLDING ONE DUCK

  dogOneDuck: {
    x: 314,
    y: 0,
    w: 60,
    h: 52
  },

  // DOG SNIFF

  dogSniff: [
    { x: 0, y: 53, w: 60, h: 57 },
    { x: 60, y: 53, w: 60, h: 57 },
    { x: 120, y: 53, w: 60, h: 57 }
  ],

  // DOG LAUGH

  dogLaugh: [
    { x: 180, y: 53, w: 60, h: 57 },
    { x: 240, y: 53, w: 60, h: 57 }
  ],

  // DOG HOLDING TWO DUCKS

  dogTwoDuck: {
    x: 314,
    y: 53,
    w: 60,
    h: 52
  },

  // BLUE DUCKS

  duckBlue: [
    { x: 0, y: 118, w: 38, h: 36 },
    { x: 38, y: 118, w: 38, h: 36 },
    { x: 76, y: 118, w: 38, h: 36 }
  ],

  // BLACK DUCKS

  duckBlack: [
    { x: 127, y: 118, w: 38, h: 36 },
    { x: 165, y: 118, w: 38, h: 36 },
    { x: 203, y: 118, w: 38, h: 36 }
  ]
};

// =====================================================
// DUCK CLASS
// =====================================================

class Duck {

  constructor(type = "blue") {

    this.type = type;
    this.reset();
  }

  reset() {

    this.x = -150;

    this.y =
      Math.random() *
      (canvas.height * 0.45) + 80;

    this.width = 96;
    this.height = 92;

    this.frame = 0;
    this.frameTimer = 0;

    this.dead = false;
    this.escape = false;

    this.wave = Math.random() * 1000;

    this.speed =
      2 + (level * 0.35);
  }

  update() {

    // ALIVE

    if (!this.dead && !this.escape) {

      this.x += this.speed;

      this.y += Math.sin(
        (this.x + this.wave) * 0.02
      ) * 2;

      this.frameTimer++;

      if (this.frameTimer > 8) {

        this.frame++;

        if (this.frame > 2) {
          this.frame = 0;
        }

        this.frameTimer = 0;
      }

      // ESCAPE

      if (this.x > canvas.width + 120) {

        this.escape = true;

        misses++;

        triggerDogLaugh();

        beep(180, 0.15);

        if (misses >= 3) {
          endGame();
        }
      }

    }

    // ESCAPE FLY

    else if (this.escape) {

      this.y -= 8;

      if (this.y < -200) {
        this.reset();
      }
    }

    // DEAD FALL

    else if (this.dead) {

      this.y += 8;

      if (this.y > canvas.height + 150) {
        this.reset();
      }
    }
  }

  draw() {

    let sprite;

    if (this.type === "black") {
      sprite = SPRITES.duckBlack[this.frame];
    } else {
      sprite = SPRITES.duckBlue[this.frame];
    }

    ctx.drawImage(
      spriteSheet,
      sprite.x,
      sprite.y,
      sprite.w,
      sprite.h,
      this.x,
      this.y,
      this.width,
      this.height
    );
  }

  hitTest(x, y) {

    return (
      x > this.x &&
      x < this.x + this.width &&
      y > this.y &&
      y < this.y + this.height
    );
  }
}

// =====================================================
// DUCKS
// =====================================================

let ducks = [];

function createDucks() {

  ducks = [];

  const count =
    Math.min(2 + level, 6);

  for (let i = 0; i < count; i++) {

    const type =
      Math.random() > 0.7
      ? "black"
      : "blue";

    ducks.push(new Duck(type));
  }
}

// =====================================================
// INTRO
// =====================================================

let introPhase = 0;
let introTimer = 0;

let dogFrame = 0;
let dogX = -200;

function updateIntro() {

  introTimer++;

  // WALK

  if (introPhase === 0) {

    dogX += 3;

    if (introTimer % 10 === 0) {

      dogFrame++;

      if (dogFrame > 4) {
        dogFrame = 0;
      }
    }

    if (dogX > canvas.width * 0.35) {

      introPhase = 1;

      introTimer = 0;

      dogFrame = 0;
    }
  }

  // SNIFF

  else if (introPhase === 1) {

    if (introTimer % 20 === 0) {

      dogFrame++;

      if (dogFrame > 2) {
        dogFrame = 0;
      }
    }

    if (introTimer > 140) {

      introPhase = 2;

      introTimer = 0;
    }
  }

  // START GAME

  else if (introPhase === 2) {

    gameState = STATE.PLAYING;

    createDucks();
  }
}

function drawIntro() {

  let sprite;

  if (introPhase === 0) {

    sprite =
      SPRITES.dogWalk[dogFrame];

  } else {

    sprite =
      SPRITES.dogSniff[dogFrame];
  }

  ctx.drawImage(
    spriteSheet,
    sprite.x,
    sprite.y,
    sprite.w,
    sprite.h,
    dogX,
    canvas.height - 220,
    sprite.w * 3,
    sprite.h * 3
  );
}

// =====================================================
// DOG LAUGH
// =====================================================

let dogLaughing = false;

let laughFrame = 0;
let laughTimer = 0;

function triggerDogLaugh() {

  dogLaughing = true;

  laughFrame = 0;
  laughTimer = 0;

  beep(350, 0.25);
}

function drawDogLaugh() {

  if (!dogLaughing) return;

  laughTimer++;

  if (laughTimer % 14 === 0) {

    laughFrame++;

    if (laughFrame > 1) {
      laughFrame = 0;
    }
  }

  if (laughTimer > 120) {

    dogLaughing = false;
  }

  const sprite =
    SPRITES.dogLaugh[laughFrame];

  const bounce =
    Math.sin(laughTimer * 0.2) * 8;

  ctx.drawImage(
    spriteSheet,
    sprite.x,
    sprite.y,
    sprite.w,
    sprite.h,
    canvas.width / 2 - 100,
    canvas.height - 240 + bounce,
    sprite.w * 3,
    sprite.h * 3
  );
}

// =====================================================
// DOG REWARD
// =====================================================

function drawDogReward() {

  if (!showDogReward) return;

  rewardTimer++;

  let sprite;

  if (hits % 4 === 0) {

    sprite = SPRITES.dogTwoDuck;

  } else {

    sprite = SPRITES.dogOneDuck;
  }

  ctx.drawImage(
    spriteSheet,
    sprite.x,
    sprite.y,
    sprite.w,
    sprite.h,
    canvas.width / 2 - 100,
    canvas.height - 250,
    sprite.w * 3,
    sprite.h * 3
  );

  if (rewardTimer > 90) {

    showDogReward = false;
  }
}

// =====================================================
// BACKGROUND
// =====================================================

function drawBackground() {

  if (!bgImage.complete) {

    ctx.fillStyle = "#7ec0ee";

    ctx.fillRect(
      0,
      0,
      canvas.width,
      canvas.height
    );

    return;
  }

  const imgRatio =
    bgImage.width / bgImage.height;

  const canvasRatio =
    canvas.width / canvas.height;

  let drawWidth;
  let drawHeight;

  if (canvasRatio > imgRatio) {

    drawWidth = canvas.width;

    drawHeight =
      canvas.width / imgRatio;

  } else {

    drawHeight = canvas.height;

    drawWidth =
      canvas.height * imgRatio;
  }

  ctx.drawImage(
    bgImage,
    (canvas.width - drawWidth) / 2,
    (canvas.height - drawHeight) / 2,
    drawWidth,
    drawHeight
  );
}

// =====================================================
// HUD
// =====================================================

function accuracy() {

  if (totalShots === 0) return 0;

  return Math.round(
    (hits / totalShots) * 100
  );
}

function drawHUD() {

  ctx.fillStyle =
    "rgba(0,0,0,0.72)";

  ctx.fillRect(
    20,
    20,
    420,
    120
  );

  ctx.strokeStyle = "#66ff66";

  ctx.lineWidth = 4;

  ctx.strokeRect(
    20,
    20,
    420,
    120
  );

  ctx.fillStyle = "#66ff66";

  ctx.font = "22px monospace";

  ctx.fillText(
    `SCORE: ${score}`,
    40,
    60
  );

  ctx.fillText(
    `LEVEL: ${level}`,
    40,
    95
  );

  ctx.fillText(
    `BULLETS: ${bullets}`,
    240,
    60
  );

  ctx.fillStyle = "red";

  ctx.fillText(
    `MISSES: ${misses}/3`,
    240,
    95
  );
}

// =====================================================
// CROSSHAIR
// =====================================================

function drawCrosshair() {

  const size = 25;

  ctx.strokeStyle = "red";
  ctx.lineWidth = 3;

  ctx.beginPath();

  ctx.arc(
    cursorX,
    cursorY,
    size,
    0,
    Math.PI * 2
  );

  ctx.stroke();

  ctx.beginPath();

  ctx.moveTo(cursorX - 40, cursorY);
  ctx.lineTo(cursorX + 40, cursorY);

  ctx.stroke();

  ctx.beginPath();

  ctx.moveTo(cursorX, cursorY - 40);
  ctx.lineTo(cursorX, cursorY + 40);

  ctx.stroke();
}

// =====================================================
// SHOOT
// =====================================================

function shoot() {

  if (gameState !== STATE.PLAYING)
    return;

  if (bullets <= 0)
    return;

  bullets--;

  totalShots++;

  beep(900, 0.05);

  ducks.forEach(duck => {

    if (
      !duck.dead &&
      !duck.escape &&
      duck.hitTest(cursorX, cursorY)
    ) {

      duck.dead = true;

      hits++;

      score += 100;

      beep(1500, 0.1);

      // SHOW DOG REWARD

      if (hits % 2 === 0) {

        showDogReward = true;

        rewardTimer = 0;
      }
    }
  });

  // RELOAD

  if (bullets <= 0) {

    setTimeout(() => {

      bullets = 12;

    }, 1200);
  }

  // LEVEL UP

  if (score > level * 1000) {

    level++;

    createDucks();
  }
}

// =====================================================
// GAME OVER
// =====================================================

function endGame() {

  gameState = STATE.GAMEOVER;

  document.getElementById(
    "gameOverScreen"
  ).style.display = "flex";

  document.getElementById(
    "finalScore"
  ).textContent = score;

  document.getElementById(
    "finalLevel"
  ).textContent = level;

  document.getElementById(
    "finalAccuracy"
  ).textContent = accuracy();
}

// =====================================================
// CRT EFFECT
// =====================================================

function drawCRT() {

  ctx.fillStyle =
    "rgba(0,0,0,0.05)";

  for (
    let y = 0;
    y < canvas.height;
    y += 4
  ) {

    ctx.fillRect(
      0,
      y,
      canvas.width,
      1
    );
  }
}

// =====================================================
// MAIN LOOP
// =====================================================

function animate() {

  requestAnimationFrame(animate);

  drawBackground();

  // INTRO

  if (gameState === STATE.INTRO) {

    updateIntro();

    drawIntro();
  }

  // GAME

  if (gameState === STATE.PLAYING) {

    ducks.forEach(duck => {

      duck.update();

      duck.draw();
    });
  }

  drawDogLaugh();

  drawDogReward();

  drawHUD();

  drawCrosshair();

  drawCRT();
}

// =====================================================
// HAND TRACKING
// =====================================================

const hands = new Hands({

  locateFile: (file) => {

    return `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`;
  }
});

hands.setOptions({

  maxNumHands: 1,
  modelComplexity: 1,
  minDetectionConfidence: 0.7,
  minTrackingConfidence: 0.7
});

hands.onResults(onResults);

function onResults(results) {

  if (
    results.multiHandLandmarks &&
    results.multiHandLandmarks.length > 0
  ) {

    const landmarks =
      results.multiHandLandmarks[0];

    const indexTip = landmarks[8];
    const thumbTip = landmarks[4];

    cursorX =
      (1 - indexTip.x) * canvas.width;

    cursorY =
      indexTip.y * canvas.height;

    const dx =
      thumbTip.x - indexTip.x;

    const dy =
      thumbTip.y - indexTip.y;

    const dist =
      Math.sqrt(dx * dx + dy * dy);

    if (
      dist < 0.05 &&
      !pinchCooldown
    ) {

      pinchCooldown = true;

      shoot();

      setTimeout(() => {

        pinchCooldown = false;

      }, 250);
    }
  }
}

// =====================================================
// CAMERA
// =====================================================

async function setupCamera() {

  try {

    const stream =
      await navigator.mediaDevices.getUserMedia({
        video: true
      });

    video.srcObject = stream;

    const camera = new Camera(video, {

      onFrame: async () => {

        await hands.send({
          image: video
        });
      },

      width: 640,
      height: 480
    });

    camera.start();

  } catch (err) {

    alert("Camera access denied");

    console.error(err);
  }
}

// =====================================================
// START BUTTON
// =====================================================

document
  .getElementById("startBtn")
  .addEventListener(
    "click",
    async () => {

      if (!spritesLoaded) {

        alert("Sprites loading...");
        return;
      }

      initAudio();

      document.getElementById(
        "startScreen"
      ).style.display = "none";

      await setupCamera();

      if (!animationStarted) {

        animationStarted = true;

        animate();
      }
    }
  );

// =====================================================
// MOBILE TOUCH
// =====================================================

canvas.addEventListener(
  "touchmove",
  e => {

    const touch =
      e.touches[0];

    cursorX = touch.clientX;
    cursorY = touch.clientY;
  }
);

// =====================================================
// RESIZE
// =====================================================

window.addEventListener(
  "resize",
  () => {

    canvas.width =
      window.innerWidth;

    canvas.height =
      window.innerHeight;
  }
);

console.log("🎮 DUCK HUNT READY");