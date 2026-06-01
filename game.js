/* ==========================================================================
   CYBER PAC-MAN - CORE GAME ENGINE
   ========================================================================== */

// --- Canvas roundRect Polyfill for compatibility across older browsers ---
if (typeof CanvasRenderingContext2D.prototype.roundRect !== 'function') {
    CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, radii) {
        if (!radii) radii = 0;
        let r = { topLeft: 0, topRight: 0, bottomRight: 0, bottomLeft: 0 };
        if (typeof radii === 'number') {
            r = { topLeft: radii, topRight: radii, bottomRight: radii, bottomLeft: radii };
        } else if (Array.isArray(radii)) {
            if (radii.length === 1) {
                const val = radii[0];
                r = { topLeft: val, topRight: val, bottomRight: val, bottomLeft: val };
            } else if (radii.length === 2) {
                r = { topLeft: radii[0], topRight: radii[1], bottomRight: radii[0], bottomLeft: radii[1] };
            } else if (radii.length === 3) {
                r = { topLeft: radii[0], topRight: radii[1], bottomRight: radii[2], bottomLeft: radii[1] };
            } else if (radii.length >= 4) {
                r = { topLeft: radii[0], topRight: radii[1], bottomRight: radii[2], bottomLeft: radii[3] };
            }
        }
        
        const maxR = Math.min(w / 2, h / 2);
        r.topLeft = Math.min(r.topLeft, maxR);
        r.topRight = Math.min(r.topRight, maxR);
        r.bottomRight = Math.min(r.bottomRight, maxR);
        r.bottomLeft = Math.min(r.bottomLeft, maxR);

        this.moveTo(x + r.topLeft, y);
        this.lineTo(x + w - r.topRight, y);
        this.quadraticCurveTo(x + w, y, x + w, y + r.topRight);
        this.lineTo(x + w, y + h - r.bottomRight);
        this.quadraticCurveTo(x + w, y + h, x + w - r.bottomRight, y + h);
        this.lineTo(x + r.bottomLeft, y + h);
        this.quadraticCurveTo(x, y + h, x, y + h - r.bottomLeft);
        this.lineTo(x, y + r.topLeft);
        this.quadraticCurveTo(x, y, x + r.topLeft, y);
        this.closePath();
    };
}

// 19 Columns x 22 Rows symmetric Pac-Man cyber map
const MAZE_GRID = [
    [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],
    [1,3,2,2,2,2,2,2,2,1,2,2,2,2,2,2,2,3,1],
    [1,2,1,1,2,1,1,1,2,1,2,1,1,1,2,1,1,2,1],
    [1,2,1,1,2,1,1,1,2,1,2,1,1,1,2,1,1,2,1],
    [1,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,1],
    [1,2,1,1,2,1,2,1,1,1,1,1,2,1,2,1,1,2,1],
    [1,2,2,2,2,1,2,2,2,1,2,2,2,1,2,2,2,2,1],
    [1,1,1,1,2,1,1,1,0,1,0,1,1,1,2,1,1,1,1],
    [0,0,0,1,2,1,0,0,0,0,0,0,0,1,2,1,0,0,0],
    [1,1,1,1,2,1,0,1,1,4,1,1,0,1,2,1,1,1,1],
    [0,0,0,0,2,0,0,1,5,5,5,1,0,0,2,0,0,0,0], // Row 10: Portals Wrap tunnels on sides
    [1,1,1,1,2,1,0,1,1,1,1,1,0,1,2,1,1,1,1],
    [0,0,0,1,2,1,0,0,0,0,0,0,0,1,2,1,0,0,0],
    [1,1,1,1,2,1,2,1,1,1,1,1,2,1,2,1,1,1,1],
    [1,2,2,2,2,2,2,2,2,1,2,2,2,2,2,2,2,2,1],
    [1,2,1,1,2,1,1,1,2,1,2,1,1,1,2,1,1,2,1],
    [1,3,2,1,2,2,2,2,2,0,2,2,2,2,2,1,2,3,1],
    [1,1,2,1,2,1,2,1,1,1,1,1,2,1,2,1,2,1,1],
    [1,2,2,2,2,1,2,2,2,1,2,2,2,1,2,2,2,2,1],
    [1,2,1,1,1,1,1,1,2,1,2,1,1,1,1,1,1,2,1],
    [1,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,1],
    [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1]
];

const TILE_SIZE = 24;

class CyberPacmanEngine {
    constructor() {
        this.canvas = document.getElementById('game-canvas');
        this.ctx = this.canvas.getContext('2d');
        
        this.width = 456;
        this.height = 528;
        
        // System States
        this.isStarted = false;
        this.isPaused = false;
        this.isGameOver = false;
        this.isVictory = false;
        
        this.mode = 'classic'; // 'classic', 'timeattack'
        this.score = 0;
        this.chipsCollected = 0;
        this.level = 1;
        
        // Pacman parameters
        this.pacman = null;
        this.ghosts = [];
        this.particles = [];
        this.map = [];
        
        // Timers & Mode controls
        this.gameTime = 0;
        this.ghostModeTimer = 0;
        this.ghostMode = 'scatter'; // 'scatter' or 'chase'
        this.frightenedTimer = 0;
        this.ghostEatMultiplier = 1; // 200, 400, 800, 1600
        
        // Time Attack timer
        this.timeRemaining = 60.0;
        
        // Queue inputs for sliding fluidity
        this.keys = {};
        this.nextDirection = 'none';
        
        // Visual effects
        this.screenShakeTime = 0;
        this.screenShakeIntensity = 0;
        
        this.init();
    }

    /**
     * Start Listeners & setup initial view
     */
    init() {
        // Keyboard mapping
        window.addEventListener('keydown', e => {
            if (e.code === 'ArrowUp' || e.code === 'KeyW') this.queueDirection('up');
            if (e.code === 'ArrowDown' || e.code === 'KeyS') this.queueDirection('down');
            if (e.code === 'ArrowLeft' || e.code === 'KeyA') this.queueDirection('left');
            if (e.code === 'ArrowRight' || e.code === 'KeyD') this.queueDirection('right');
            if (e.code === 'Space') {
                e.preventDefault();
                this.togglePause();
            }
        });

        // Virtual D-pad for mobile
        const btnUp = document.getElementById('btn-move-up');
        const btnDown = document.getElementById('btn-move-down');
        const btnLeft = document.getElementById('btn-move-left');
        const btnRight = document.getElementById('btn-move-right');

        if (btnUp) {
            btnUp.addEventListener('touchstart', e => { e.preventDefault(); this.queueDirection('up'); });
            btnDown.addEventListener('touchstart', e => { e.preventDefault(); this.queueDirection('down'); });
            btnLeft.addEventListener('touchstart', e => { e.preventDefault(); this.queueDirection('left'); });
            btnRight.addEventListener('touchstart', e => { e.preventDefault(); this.queueDirection('right'); });
            
            btnUp.addEventListener('mousedown', () => this.queueDirection('up'));
            btnDown.addEventListener('mousedown', () => this.queueDirection('down'));
            btnLeft.addEventListener('mousedown', () => this.queueDirection('left'));
            btnRight.addEventListener('mousedown', () => this.queueDirection('right'));
        }

        // Overlays
        document.getElementById('start-game-btn').addEventListener('click', () => this.start());
        document.getElementById('resume-btn').addEventListener('click', () => this.resume());
        document.getElementById('restart-pause-btn').addEventListener('click', () => this.restart());
        document.getElementById('retry-btn').addEventListener('click', () => this.restart());
        document.getElementById('menu-btn').addEventListener('click', () => this.showMainMenu());

        // Sound Toggle
        const soundBtn = document.getElementById('sound-toggle-btn');
        if (soundBtn) {
            soundBtn.addEventListener('click', () => {
                const muted = gameAudio.toggleMute();
                const icon = soundBtn.querySelector('i');
                if (muted) {
                    icon.className = 'fa-solid fa-volume-xmark';
                    soundBtn.style.borderColor = 'rgba(255, 46, 147, 0.4)';
                    soundBtn.style.color = 'var(--clr-neon-pink)';
                } else {
                    icon.className = 'fa-solid fa-volume-high';
                    soundBtn.style.borderColor = 'var(--border-light)';
                    soundBtn.style.color = 'var(--clr-text-main)';
                }
            });
            if (gameAudio.isMuted) {
                const icon = soundBtn.querySelector('i');
                icon.className = 'fa-solid fa-volume-xmark';
                soundBtn.style.borderColor = 'rgba(255, 46, 147, 0.4)';
                soundBtn.style.color = 'var(--clr-neon-pink)';
            }
        }

        // Modes selector
        const modeBtns = document.querySelectorAll('.mode-btn');
        modeBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                modeBtns.forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                this.mode = btn.getAttribute('data-mode');
            });
        });

        // Tab Switchers
        const tabBtns = document.querySelectorAll('.tab-btn');
        tabBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                tabBtns.forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                const target = btn.getAttribute('data-tab');
                
                document.querySelectorAll('.tab-content').forEach(tc => tc.classList.remove('active'));
                document.getElementById(target).classList.add('active');
            });
        });

        this.createStars();
        gameStore.renderShop();
        gameStore.renderStats();

        this.resetGameData();
        this.lastTime = performance.now();
        requestAnimationFrame((t) => this.loop(t));
    }

    /**
     * Twisted background stars
     */
    createStars() {
        const starContainer = document.getElementById('stars-container');
        if (!starContainer) return;
        starContainer.innerHTML = '';
        for (let i = 0; i < 40; i++) {
            const star = document.createElement('div');
            star.className = 'star';
            star.style.left = `${Math.random() * 100}%`;
            star.style.top = `${Math.random() * 100}%`;
            const size = Math.random() * 2 + 0.5;
            star.style.width = `${size}px`;
            star.style.height = `${size}px`;
            star.style.animationDelay = `${Math.random() * 3}s`;
            starContainer.appendChild(star);
        }
    }

    /**
     * Cache direction queue inputs
     */
    queueDirection(dir) {
        this.nextDirection = dir;
        gameAudio.playClick();
    }

    /**
     * Reset complete map, player, and ghost locations
     */
    resetGameData() {
        // Deep copy the original map grid
        this.map = MAZE_GRID.map(row => [...row]);

        // Clear out dots in Time Attack or change configuration
        if (this.mode === 'timeattack') {
            this.timeRemaining = 60.0;
        }

        // Upgrade modifiers
        const speedLvl = gameStore.state.upgrades.speed || 0;
        const powerLvl = gameStore.state.upgrades.power || 0;
        const magnetLvl = gameStore.state.upgrades.magnet || 0;
        const skin = gameStore.skins[gameStore.state.equippedSkin] || gameStore.skins.default;

        // Pacman Setup
        this.pacman = {
            tileX: 9, // Centered bottom opening junction
            tileY: 16,
            targetX: 9,
            targetY: 16,
            lerp: 0.0,
            
            // Speed settings
            baseSpeed: 0.09 * (1 + speedLvl * 0.06) * skin.speedMultiplier, // Tile units per frame
            
            currentDir: 'none',
            nextDir: 'none',
            
            // Health
            shield: skin.shieldBonus,
            maxShield: skin.shieldBonus,
            lives: 3,
            
            // Magnet radius
            magnetRadius: magnetLvl * 12,
            powerPelletDuration: (7000 + powerLvl * 1000), // in milliseconds

            // Visual parameters
            color: skin.color,
            accent: skin.accent,
            skinId: skin.id,
            angle: 0,
            mouthOpen: 0.2
        };

        // Ghost Setup
        this.ghosts = [
            { id: 'blinky', name: '블링키', color: '#ff2e93', scatterX: 18, scatterY: 0,  tileX: 9, tileY: 8,  targetX: 9, targetY: 8,  lerp: 0, currentDir: 'left', state: 'house', speed: 0.065, baseSpeed: 0.065 },
            { id: 'pinky',  name: '핑키',   color: '#ff77ff', scatterX: 0,  scatterY: 0,  tileX: 8, tileY: 10, targetX: 8, targetY: 10, lerp: 0, currentDir: 'up',   state: 'house', speed: 0.06,  baseSpeed: 0.06  },
            { id: 'inky',   name: '잉키',   color: '#00f0ff', scatterX: 18, scatterY: 21, tileX: 9, tileY: 10, targetX: 9, targetY: 10, lerp: 0, currentDir: 'up',   state: 'house', speed: 0.06,  baseSpeed: 0.06  },
            { id: 'clyde',  name: '클라이드', color: '#ffb800', scatterX: 0,  scatterY: 21, tileX: 10,tileY: 10, targetX: 10,targetY: 10, lerp: 0, currentDir: 'up',   state: 'house', speed: 0.055, baseSpeed: 0.055 }
        ];

        this.particles = [];
        this.ghostMode = 'scatter';
        this.ghostModeTimer = 0;
        this.frightenedTimer = 0;
        this.gameTime = 0;
        this.nextDirection = 'none';
    }

    /**
     * System Start
     */
    start() {
        gameAudio.init();
        gameAudio.playVictory();

        this.resetGameData();
        this.isStarted = true;
        this.isPaused = false;
        this.isGameOver = false;
        this.isVictory = false;

        document.getElementById('overlay-start').classList.add('hidden');
        document.getElementById('overlay-start').classList.remove('active');
        document.getElementById('overlay-gameover').classList.add('hidden');
        document.getElementById('overlay-pause').classList.add('hidden');
    }

    /**
     * Pause toggler
     */
    togglePause() {
        if (!this.isStarted || this.isGameOver || this.isVictory) return;
        if (this.isPaused) this.resume();
        else this.pause();
    }

    pause() {
        this.isPaused = true;
        document.getElementById('overlay-pause').classList.remove('hidden');
        gameAudio.playClick();
    }

    resume() {
        this.isPaused = false;
        document.getElementById('overlay-pause').classList.add('hidden');
        this.lastTime = performance.now();
        gameAudio.playClick();
    }

    restart() {
        this.start();
    }

    showMainMenu() {
        this.isStarted = false;
        this.isPaused = false;
        this.isGameOver = false;
        this.isVictory = false;

        document.getElementById('overlay-start').classList.add('active');
        document.getElementById('overlay-start').classList.remove('hidden');
        document.getElementById('overlay-gameover').classList.add('hidden');
        document.getElementById('overlay-pause').classList.add('hidden');

        gameStore.renderShop();
        gameStore.renderStats();
    }

    /**
     * Main animation ticker
     */
    loop(timestamp) {
        const dt = timestamp - this.lastTime;
        this.lastTime = timestamp;

        if (this.isStarted && !this.isPaused && !this.isGameOver && !this.isVictory) {
            this.update(Math.min(dt, 50));
        }

        this.render();
        requestAnimationFrame((t) => this.loop(t));
    }

    /**
     * Physics, sliding tiles, collisions, state swaps
     */
    update(dt) {
        this.gameTime += dt / 1000;

        // Time attack countdown
        if (this.mode === 'timeattack') {
            this.timeRemaining -= dt / 1000;
            if (this.timeRemaining <= 0) {
                this.timeRemaining = 0;
                this.triggerGameOver();
                return;
            }
        }

        // --- Managing Frightened state duration ---
        if (this.frightenedTimer > 0) {
            this.frightenedTimer -= dt;
            if (this.frightenedTimer <= 0) {
                this.frightenedTimer = 0;
                this.ghosts.forEach(g => {
                    if (g.state === 'frightened') {
                        g.state = 'chase';
                        g.speed = g.baseSpeed;
                    }
                });
            } else {
                // Periodical power pellet alarm beat
                if (Math.floor(this.frightenedTimer / 250) % 2 === 0) {
                    // Quick low beat
                    if (Math.random() < 0.05) gameAudio.playPowerPelletBeat();
                }
            }
        } else {
            // Classic Ghost Mode Chase/Scatter Scheduler
            this.ghostModeTimer += dt / 1000;
            if (this.ghostMode === 'scatter' && this.ghostModeTimer > 7) {
                this.ghostMode = 'chase';
                this.ghostModeTimer = 0;
                this.ghosts.forEach(g => {
                    if (g.state === 'scatter') g.state = 'chase';
                });
            } else if (this.ghostMode === 'chase' && this.ghostModeTimer > 20) {
                this.ghostMode = 'scatter';
                this.ghostModeTimer = 0;
                this.ghosts.forEach(g => {
                    if (g.state === 'chase') g.state = 'scatter';
                });
            }
        }

        // --- Move Pac-Man ---
        this.updatePacmanMovement(dt);

        // --- Move Ghosts ---
        this.updateGhostsMovement(dt);

        // --- Particle logic ---
        for (let i = this.particles.length - 1; i >= 0; i--) {
            const p = this.particles[i];
            p.x += p.vx;
            p.y += p.vy;
            p.life -= p.decay;
            if (p.life <= 0) this.particles.splice(i, 1);
        }

        // --- Check Victory condition (e.g. eaten all dots in classic mode) ---
        if (this.mode === 'classic') {
            let dotRemaining = false;
            for (let r = 0; r < this.map.length; r++) {
                if (this.map[r].includes(2) || this.map[r].includes(3)) {
                    dotRemaining = true;
                    break;
                }
            }
            if (!dotRemaining) {
                this.triggerVictory();
            }
        }

        // --- Camera shake decay ---
        if (this.screenShakeTime > 0) {
            this.screenShakeTime -= dt;
            if (this.screenShakeTime <= 0) this.screenShakeIntensity = 0;
        }
    }

    /**
     * Sliding tile-by-tile Pacman kinematics with Input Queuing
     */
    updatePacmanMovement(dt) {
        const pm = this.pacman;
        const rate = pm.baseSpeed * (dt / 16.66);

        if (pm.currentDir !== 'none') {
            pm.lerp += rate;
            if (pm.lerp >= 1.0) {
                pm.tileX = pm.targetX;
                pm.tileY = pm.targetY;
                pm.lerp = 0.0;
                
                // Arrived at next tile! Eat dot if present
                this.eatDotAt(pm.tileX, pm.tileY);
            }
        }

        // At tile alignment, we can turn or make queue changes
        if (pm.lerp === 0.0) {
            // Wrap portals check
            if (pm.tileY === 10) {
                if (pm.tileX === 0 && pm.currentDir === 'left') {
                    pm.tileX = 18;
                    pm.targetX = 18;
                } else if (pm.tileX === 18 && pm.currentDir === 'right') {
                    pm.tileX = 0;
                    pm.targetX = 0;
                }
            }

            // Check if user has queued another direction
            if (this.nextDirection !== 'none') {
                const nextDiff = this.getDirDelta(this.nextDirection);
                const checkX = pm.tileX + nextDiff.dx;
                const checkY = pm.tileY + nextDiff.dy;
                
                if (this.isValidMove(checkX, checkY, false)) {
                    pm.currentDir = this.nextDirection;
                    this.nextDirection = 'none';
                }
            }

            // Move target forward in currentDir
            const diff = this.getDirDelta(pm.currentDir);
            const targetX = pm.tileX + diff.dx;
            const targetY = pm.tileY + diff.dy;

            if (this.isValidMove(targetX, targetY, false)) {
                pm.targetX = targetX;
                pm.targetY = targetY;
            } else {
                pm.currentDir = 'none'; // hit wall
            }
        }

        // Animate mouth opening
        pm.mouthOpen = 0.22 + Math.sin(performance.now() / 70) * 0.18;
    }

    /**
     * Eating dots & pellets mechanics
     */
    eatDotAt(tx, ty) {
        if (tx < 0 || tx >= 19 || ty < 0 || ty >= 22) return;
        const cell = this.map[ty][tx];

        const skin = gameStore.skins[this.pacman.skinId] || gameStore.skins.default;
        const chipMultiplier = skin.coinMultiplier;

        if (cell === 2) {
            // Standard dot
            this.map[ty][tx] = 0;
            this.score += 10;
            this.chipsCollected += 1 * chipMultiplier;
            gameAudio.playWaka();
            this.createChompSparkles(tx * TILE_SIZE + TILE_SIZE/2, ty * TILE_SIZE + TILE_SIZE/2, 'var(--clr-neon-blue)');
            
            // Time Attack extension
            if (this.mode === 'timeattack') {
                this.timeRemaining = Math.min(60.0, this.timeRemaining + 0.35);
                this.score += 20;
            }
        } else if (cell === 3) {
            // Power Pellet
            this.map[ty][tx] = 0;
            this.score += 50;
            this.chipsCollected += 5 * chipMultiplier;
            gameAudio.playVictory();
            this.triggerScreenShake(4, 150);
            this.createChompSparkles(tx * TILE_SIZE + TILE_SIZE/2, ty * TILE_SIZE + TILE_SIZE/2, 'var(--clr-gold)');

            // Initiate frightened ghosts!
            this.triggerPowerPellet();
            
            if (this.mode === 'timeattack') {
                this.timeRemaining = Math.min(60.0, this.timeRemaining + 3.0);
                this.score += 100;
            }
        }
    }

    /**
     * Trigger vulnerability state for ghosts
     */
    triggerPowerPellet() {
        this.frightenedTimer = this.pacman.powerPelletDuration;
        this.ghostEatMultiplier = 1;
        
        this.ghosts.forEach(g => {
            if (g.state !== 'eaten') {
                g.state = 'frightened';
                g.speed = g.baseSpeed * 0.45; // move very slowly
            }
        });
    }

    /**
     * Sliding tile-by-tile Ghost movements with AI pathfinding targets
     */
    updateGhostsMovement(dt) {
        this.ghosts.forEach(g => {
            // Releases ghost from house spawn gradually
            if (g.state === 'house') {
                // Clyde, Inky, Pinky scatter release rules
                const releaseTimes = { blinky: 0, pinky: 1.5, inky: 4.0, clyde: 8.0 };
                if (this.gameTime >= releaseTimes[g.id]) {
                    g.state = this.ghostMode;
                    g.tileX = 9; g.tileY = 8;
                    g.targetX = 9; g.targetY = 8;
                }
            }

            if (g.state === 'house') return; // Stay put in spawn house

            const rate = g.speed * (dt / 16.66);
            g.lerp += rate;
            
            if (g.lerp >= 1.0) {
                g.tileX = g.targetX;
                g.tileY = g.targetY;
                g.lerp = 0.0;
                
                // Handle warp wrap-arounds
                if (g.tileY === 10) {
                    if (g.tileX === 0 && g.currentDir === 'left') {
                        g.tileX = 18; g.targetX = 18;
                    } else if (g.tileX === 18 && g.currentDir === 'right') {
                        g.tileX = 0; g.targetX = 0;
                    }
                }

                // If eaten ghost returned home
                if (g.state === 'eaten' && g.tileX === 9 && g.tileY === 10) {
                    g.state = this.frightenedTimer > 0 ? 'frightened' : this.ghostMode;
                    g.speed = g.baseSpeed;
                }
            }

            if (g.lerp === 0.0) {
                // Find next direction based on AI targets
                const nextDir = this.findGhostAIDirection(g);
                g.currentDir = nextDir;
                const diff = this.getDirDelta(nextDir);
                g.targetX = g.tileX + diff.dx;
                g.targetY = g.tileY + diff.dy;
            }

            // Check collision with Pac-man
            this.checkGhostPacmanCollision(g);
        });
    }

    /**
     * Compute next valid turn at tile intersection closest to AI targets
     */
    findGhostAIDirection(g) {
        const validDirs = [];
        const opposites = { up: 'down', down: 'up', left: 'right', right: 'left', none: 'none' };
        
        // 1. Evaluate valid neighbor directions (excluding 180 degrees backwards)
        for (let dir of ['up', 'down', 'left', 'right']) {
            if (dir === opposites[g.currentDir]) continue; // No U-turn allowed
            
            const diff = this.getDirDelta(dir);
            const checkX = g.tileX + diff.dx;
            const checkY = g.tileY + diff.dy;
            
            // Ghosts can enter the gate 4
            if (this.isValidMove(checkX, checkY, true)) {
                validDirs.push(dir);
            }
        }

        if (validDirs.length === 0) {
            // Force U-turn as last escape if stuck
            return opposites[g.currentDir] || 'none';
        }

        // 2. Select route based on mode target coordinates
        if (g.state === 'frightened') {
            // Random direction at intersections during Frightened panic
            return validDirs[Math.floor(Math.random() * validDirs.length)];
        }

        // Target tile index coordinates
        let tx = g.scatterX;
        let ty = g.scatterY;

        if (g.state === 'eaten') {
            // Return back to spawn house
            tx = 9; ty = 10;
        } else if (g.state === 'chase') {
            const pm = this.pacman;
            const pmDiff = this.getDirDelta(pm.currentDir);

            if (g.id === 'blinky') {
                // Blinky pursues Pac-Man directly
                tx = pm.tileX; ty = pm.tileY;
            } else if (g.id === 'pinky') {
                // Pinky ambushes 4 tiles ahead of Pac-Man
                tx = pm.tileX + pmDiff.dx * 4;
                ty = pm.tileY + pmDiff.dy * 4;
            } else if (g.id === 'inky') {
                // Inky flanker vector
                const blinky = this.ghosts.find(g => g.id === 'blinky');
                const aheadX = pm.tileX + pmDiff.dx * 2;
                const aheadY = pm.tileY + pmDiff.dy * 2;
                tx = aheadX + (aheadX - blinky.tileX);
                ty = aheadY + (aheadY - blinky.tileY);
            } else if (g.id === 'clyde') {
                // Clyde flees if too close, chases if far
                const dx = g.tileX - pm.tileX;
                const dy = g.tileY - pm.tileY;
                const dist = Math.sqrt(dx*dx + dy*dy);
                if (dist > 8) {
                    tx = pm.tileX; ty = pm.tileY;
                } else {
                    tx = g.scatterX; ty = g.scatterY;
                }
            }
        }

        // Find the neighbor tile closest to target
        let bestDir = validDirs[0];
        let minDist = Infinity;

        validDirs.forEach(dir => {
            const diff = this.getDirDelta(dir);
            const nx = g.tileX + diff.dx;
            const ny = g.tileY + diff.dy;
            
            // Calculate distance square (Euclidean square is cheaper and works identical)
            const distSq = (nx - tx) * (nx - tx) + (ny - ty) * (ny - ty);
            if (distSq < minDist) {
                minDist = distSq;
                bestDir = dir;
            }
        });

        return bestDir;
    }

    /**
     * Resolve ghost touching pacman
     */
    checkGhostPacmanCollision(g) {
        const pm = this.pacman;
        
        // Approximate virtual coordinates using lerp interpolation
        const pmDx = this.getDirDelta(pm.currentDir);
        const pmX = pm.tileX + pmDx.dx * pm.lerp;
        const pmY = pm.tileY + pmDx.dy * pm.lerp;

        const gDx = this.getDirDelta(g.currentDir);
        const gX = g.tileX + gDx.dx * g.lerp;
        const gY = g.tileY + gDx.dy * g.lerp;

        const dist = Math.sqrt((pmX - gX) * (pmX - gX) + (pmY - gY) * (pmY - gY));

        if (dist < 0.72) { // Collided!
            if (g.state === 'frightened') {
                // Eat Ghost!
                g.state = 'eaten';
                g.speed = g.baseSpeed * 2.5; // fly home extremely fast
                
                const points = 200 * this.ghostEatMultiplier;
                this.score += points;
                this.chipsCollected += 20 * this.ghostEatMultiplier;
                this.ghostEatMultiplier = Math.min(8, this.ghostEatMultiplier * 2); // 200, 400, 800, 1600

                gameAudio.playEatGhost();
                this.triggerScreenShake(8, 250);
                this.createGhostEatParticles(gX * TILE_SIZE + TILE_SIZE/2, gY * TILE_SIZE + TILE_SIZE/2, g.color);
                
                // Show floating text points inside canvas particles
                this.particles.push({
                    x: gX * TILE_SIZE + TILE_SIZE/2,
                    y: gY * TILE_SIZE + TILE_SIZE/2 - 10,
                    vx: 0, vy: -0.8,
                    color: '#fff',
                    size: 8,
                    life: 1.0,
                    decay: 0.02,
                    isScoreText: true,
                    scoreText: points
                });

                gameStore.unlockAchievement('ghost_slayer');
            } else if (g.state !== 'eaten' && g.state !== 'house') {
                // Touched standard ghost! Damage resolve
                this.handlePacmanHit();
            }
        }
    }

    /**
     * Hit by non-frightened ghost
     */
    handlePacmanHit() {
        const pm = this.pacman;

        if (pm.shield > 0) {
            pm.shield--;
            gameAudio.playClick();
            this.triggerScreenShake(8, 200);
            this.createShieldExplosion(pm.tileX * TILE_SIZE + TILE_SIZE/2, pm.tileY * TILE_SIZE + TILE_SIZE/2);
            
            // Set immune state / respawn ghosts to house
            this.ghosts.forEach(g => {
                if (g.state !== 'eaten') {
                    g.state = 'house';
                    g.tileX = 9; g.tileY = 10;
                    g.targetX = 9; g.targetY = 10;
                    g.lerp = 0;
                }
            });
        } else {
            // Lose 1 life
            pm.lives--;
            gameAudio.playDeath();
            this.triggerScreenShake(18, 400);
            this.createDeathSplash(pm.tileX * TILE_SIZE + TILE_SIZE/2, pm.tileY * TILE_SIZE + TILE_SIZE/2);

            if (pm.lives <= 0) {
                this.triggerGameOver();
            } else {
                // Respawn pacman & ghosts at start locations
                pm.tileX = 9; pm.tileY = 16;
                pm.targetX = 9; pm.targetY = 16;
                pm.lerp = 0.0;
                pm.currentDir = 'none';
                pm.nextDir = 'none';
                
                this.ghosts.forEach(g => {
                    g.state = 'house';
                    g.tileX = 9; g.tileY = 10;
                    g.targetX = 9; g.targetY = 10;
                    g.lerp = 0;
                });
            }
        }
    }

    /**
     * Trigger Victory (All dots cleared in Classic)
     */
    triggerVictory() {
        this.isVictory = true;
        gameAudio.playVictory();
        
        // Save and record stats
        gameStore.recordGame(this.score, this.chipsCollected, this.mode, 1, this.level);

        // Advance to next level!
        setTimeout(() => {
            this.level++;
            this.start();
        }, 2200);
    }

    /**
     * GameOver
     */
    triggerGameOver() {
        this.isGameOver = true;
        gameAudio.playDeath();

        // Record high score
        const isNewHigh = gameStore.recordGame(this.score, this.chipsCollected, this.mode, 0, this.level);

        document.getElementById('go-score').textContent = this.score.toLocaleString();
        document.getElementById('go-coins').textContent = this.chipsCollected;

        const badge = document.getElementById('new-high-score-badge');
        if (badge) {
            if (isNewHigh) badge.classList.remove('hidden');
            else badge.classList.add('hidden');
        }

        document.getElementById('overlay-gameover').classList.remove('hidden');
    }

    /**
     * Screen Shake parameters
     */
    triggerScreenShake(intensity, duration) {
        this.screenShakeIntensity = intensity;
        this.screenShakeTime = duration;

        const wrapper = this.canvas.parentElement;
        if (wrapper) {
            wrapper.classList.remove('shake');
            void wrapper.offsetWidth;
            wrapper.classList.add('shake');
        }
    }

    // ==========================================================================
    // VISUAL RENDERING PIPELINE
    // ==========================================================================

    render() {
        // Black backdrop
        this.ctx.fillStyle = '#03050c';
        this.ctx.fillRect(0, 0, this.width, this.height);

        // Parallax lines
        this.drawScanlines();

        this.ctx.save();
        if (this.screenShakeTime > 0) {
            const dx = (Math.random() * 2 - 1) * this.screenShakeIntensity;
            const dy = (Math.random() * 2 - 1) * this.screenShakeIntensity;
            this.ctx.translate(dx, dy);
        }

        // Draw Maze Walls & elements
        this.drawMaze();

        // Draw Fading trail particles
        this.particles.forEach(p => this.drawParticle(p));

        // Draw Pac-man
        if (this.pacman && this.isStarted) {
            this.drawPacman();
        }

        // Draw Ghosts
        if (this.isStarted) {
            this.ghosts.forEach(g => this.drawGhost(g));
        }

        this.ctx.restore();

        // Draw non-shaken HUD
        if (this.isStarted && !this.isGameOver && !this.isVictory) {
            this.drawHUD();
        }
    }

    /**
     * Retro cyberpunk matrix scrolling grid lines
     */
    drawScanlines() {
        this.ctx.strokeStyle = 'rgba(0, 240, 255, 0.015)';
        this.ctx.lineWidth = 1;
        for (let x = 0; x < this.width; x += 30) {
            this.ctx.beginPath();
            this.ctx.moveTo(x, 0);
            this.ctx.lineTo(x, this.height);
            this.ctx.stroke();
        }
        for (let y = 0; y < this.height; y += 30) {
            this.ctx.beginPath();
            this.ctx.moveTo(0, y);
            this.ctx.lineTo(this.width, y);
            this.ctx.stroke();
        }
    }

    /**
     * Render double outline glowing neon maze vector walls
     */
    drawMaze() {
        this.ctx.save();
        
        for (let r = 0; r < this.map.length; r++) {
            for (let c = 0; c < this.map[r].length; c++) {
                const cell = this.map[r][c];
                const x = c * TILE_SIZE;
                const y = r * TILE_SIZE;

                if (cell === 1) {
                    // WALL: Draw a beautifully thick glowing cyberpunk wall
                    this.ctx.shadowBlur = 8;
                    this.ctx.shadowColor = 'var(--clr-neon-blue)';
                    this.ctx.strokeStyle = 'rgba(0, 240, 255, 0.5)';
                    this.ctx.fillStyle = '#060f22';
                    this.ctx.lineWidth = 2.5;
                    
                    this.ctx.beginPath();
                    this.ctx.roundRect(x + 2, y + 2, TILE_SIZE - 4, TILE_SIZE - 4, 5);
                    this.ctx.fill();
                    this.ctx.stroke();
                    this.ctx.shadowBlur = 0; // reset
                } else if (cell === 4) {
                    // Ghost house gate
                    this.ctx.strokeStyle = 'rgba(255, 46, 147, 0.8)';
                    this.ctx.lineWidth = 3;
                    this.ctx.setLineDash([4, 4]);
                    this.ctx.beginPath();
                    this.ctx.moveTo(x, y + TILE_SIZE/2);
                    this.ctx.lineTo(x + TILE_SIZE, y + TILE_SIZE/2);
                    this.ctx.stroke();
                    this.ctx.setLineDash([]); // clear
                } else if (cell === 2) {
                    // Small dot: twinkling golden circle
                    const size = 3 + Math.sin(performance.now() / 150 + c * r) * 0.8;
                    this.ctx.fillStyle = 'var(--clr-neon-blue)';
                    this.ctx.shadowBlur = 6;
                    this.ctx.shadowColor = 'var(--clr-neon-blue-glow)';
                    
                    this.ctx.beginPath();
                    this.ctx.arc(x + TILE_SIZE/2, y + TILE_SIZE/2, size, 0, Math.PI * 2);
                    this.ctx.fill();
                    this.ctx.shadowBlur = 0;
                } else if (cell === 3) {
                    // Power Pellet: pulsing gold sphere
                    const pulse = 7 + Math.sin(performance.now() / 80) * 1.5;
                    
                    this.ctx.shadowBlur = 12;
                    this.ctx.shadowColor = 'var(--clr-gold)';
                    
                    // Shiny radial gradient
                    const grad = this.ctx.createRadialGradient(x + TILE_SIZE/2, y + TILE_SIZE/2, 1, x + TILE_SIZE/2, y + TILE_SIZE/2, pulse);
                    grad.addColorStop(0, '#fff');
                    grad.addColorStop(0.3, '#ffcc00');
                    grad.addColorStop(1, '#ff6600');
                    
                    this.ctx.fillStyle = grad;
                    this.ctx.beginPath();
                    this.ctx.arc(x + TILE_SIZE/2, y + TILE_SIZE/2, pulse, 0, Math.PI * 2);
                    this.ctx.fill();
                    this.ctx.shadowBlur = 0;
                }
            }
        }
        
        this.ctx.restore();
    }

    /**
     * Draw Pac-Man with vector wedges, skins and shields
     */
    drawPacman() {
        const pm = this.pacman;
        const diff = this.getDirDelta(pm.currentDir);

        // Approximate position
        const px = (pm.tileX + diff.dx * pm.lerp) * TILE_SIZE + TILE_SIZE/2;
        const py = (pm.tileY + diff.dy * pm.lerp) * TILE_SIZE + TILE_SIZE/2;

        this.ctx.save();
        this.ctx.translate(px, py);

        // Rotation angles
        let angle = 0;
        if (pm.currentDir === 'right') angle = 0;
        else if (pm.currentDir === 'down') angle = Math.PI * 0.5;
        else if (pm.currentDir === 'left') angle = Math.PI;
        else if (pm.currentDir === 'up') angle = Math.PI * 1.5;
        this.ctx.rotate(angle);

        // Body drawing
        this.ctx.shadowBlur = 10;
        this.ctx.shadowColor = pm.accent;
        this.ctx.fillStyle = pm.color;

        const r = 10;
        this.ctx.beginPath();
        // Dynamic wedge mouth based on mouthOpen parameter
        this.ctx.arc(0, 0, r, pm.mouthOpen, Math.PI * 2 - pm.mouthOpen);
        this.ctx.lineTo(0, 0);
        this.ctx.closePath();
        this.ctx.fill();
        this.ctx.shadowBlur = 0;

        // Custom skins attachments
        if (pm.skinId === 'gold') {
            // Draw a shiny golden crown on top
            this.ctx.fillStyle = 'var(--clr-gold)';
            this.ctx.beginPath();
            this.ctx.moveTo(-6, -8);
            this.ctx.lineTo(-6, -15);
            this.ctx.lineTo(-2, -10);
            this.ctx.lineTo(0, -18);
            this.ctx.lineTo(2, -10);
            this.ctx.lineTo(6, -15);
            this.ctx.lineTo(6, -8);
            this.ctx.closePath();
            this.ctx.fill();
        }

        if (pm.skinId === 'robocop') {
            // Draw sleek iron visor
            this.ctx.fillStyle = '#64748b';
            this.ctx.roundRect(-4, -6, 12, 4, 1);
            this.ctx.fill();
            this.ctx.fillStyle = '#00f0ff';
            this.ctx.fillRect(0, -5, 8, 2);
        }

        // Draw Shield bubble
        if (pm.shield > 0) {
            this.ctx.strokeStyle = `rgba(0, 240, 255, ${0.4 + Math.sin(performance.now() / 80) * 0.15})`;
            this.ctx.lineWidth = 2.5;
            this.ctx.shadowBlur = 15;
            this.ctx.shadowColor = 'var(--clr-neon-blue)';
            this.ctx.beginPath();
            this.ctx.arc(0, 0, 16, 0, Math.PI * 2);
            this.ctx.stroke();
        }

        this.ctx.restore();
    }

    /**
     * Draw classic animated ghost vectors (floating skirts + moving eyes)
     */
    drawGhost(g) {
        if (g.state === 'house') return;

        const diff = this.getDirDelta(g.currentDir);
        const gx = (g.tileX + diff.dx * g.lerp) * TILE_SIZE + TILE_SIZE/2;
        const gy = (g.tileY + diff.dy * g.lerp) * TILE_SIZE + TILE_SIZE/2;

        this.ctx.save();
        this.ctx.translate(gx, gy);

        const r = 9;

        if (g.state === 'frightened') {
            // Frightened state: vulnerable dark blue with squiggly pink mouth!
            const flashColor = this.frightenedTimer < 2000 && Math.floor(performance.now() / 200) % 2 === 0
                ? '#fff' // flash white
                : '#1e3a8a'; // deep dark blue

            this.ctx.fillStyle = flashColor;
            this.ctx.shadowBlur = 8;
            this.ctx.shadowColor = 'rgba(0,0,255,0.4)';

            this.ctx.beginPath();
            this.ctx.arc(0, -2, r, Math.PI, 0, false);
            this.ctx.lineTo(r, r);
            
            // Waving skirt
            const wave = Math.sin(performance.now() / 70) * 1.5;
            this.ctx.lineTo(r * 0.6, r - 3 + wave);
            this.ctx.lineTo(r * 0.2, r + wave);
            this.ctx.lineTo(-r * 0.2, r - 3 + wave);
            this.ctx.lineTo(-r * 0.6, r + wave);
            this.ctx.lineTo(-r, r);
            this.ctx.closePath();
            this.ctx.fill();

            // Vulnerable ghost eyes (small red beads)
            this.ctx.fillStyle = '#ffb800';
            this.ctx.beginPath();
            this.ctx.arc(-3, -3, 1.5, 0, Math.PI*2);
            this.ctx.arc(3, -3, 1.5, 0, Math.PI*2);
            this.ctx.fill();

            // Vulnerable squiggly sad mouth
            this.ctx.strokeStyle = '#fff';
            this.ctx.lineWidth = 1.5;
            this.ctx.beginPath();
            this.ctx.moveTo(-5, 3);
            this.ctx.lineTo(-3, 1);
            this.ctx.lineTo(-1, 3);
            this.ctx.lineTo(1, 1);
            this.ctx.lineTo(3, 3);
            this.ctx.lineTo(5, 1);
            this.ctx.stroke();
        } else if (g.state === 'eaten') {
            // Eaten state: only draw floating white hollow eye sockets flying home!
            this.ctx.fillStyle = '#fff';
            this.ctx.beginPath();
            this.ctx.arc(-4.5, -3, 3.5, 0, Math.PI*2);
            this.ctx.arc(4.5, -3, 3.5, 0, Math.PI*2);
            this.ctx.fill();

            this.ctx.fillStyle = '#0077ff'; // pupils looking home
            this.ctx.beginPath();
            this.ctx.arc(-4.5, -3, 1.5, 0, Math.PI*2);
            this.ctx.arc(4.5, -3, 1.5, 0, Math.PI*2);
            this.ctx.fill();
        } else {
            // Normal Active Ghost state: fully colored vectors
            this.ctx.fillStyle = g.color;
            this.ctx.shadowBlur = 10;
            this.ctx.shadowColor = g.color;

            this.ctx.beginPath();
            // Round head dome
            this.ctx.arc(0, -2, r, Math.PI, 0, false);
            // Straight lines
            this.ctx.lineTo(r, r);
            
            // Waving skirt
            const wave = Math.sin(performance.now() / 70) * 1.5;
            this.ctx.lineTo(r * 0.6, r - 3 + wave);
            this.ctx.lineTo(r * 0.2, r + wave);
            this.ctx.lineTo(-r * 0.2, r - 3 + wave);
            this.ctx.lineTo(-r * 0.6, r + wave);
            this.ctx.lineTo(-r, r);
            
            this.ctx.closePath();
            this.ctx.fill();
            this.ctx.shadowBlur = 0;

            // Draw White Eye sockets
            this.ctx.fillStyle = '#fff';
            this.ctx.beginPath();
            this.ctx.arc(-4, -3, 3, 0, Math.PI*2);
            this.ctx.arc(4, -3, 3, 0, Math.PI*2);
            this.ctx.fill();

            // Pupil shift vector based on direction they are currently facing
            let pxShift = 0;
            let pyShift = 0;
            if (g.currentDir === 'left') pxShift = -1.2;
            else if (g.currentDir === 'right') pxShift = 1.2;
            else if (g.currentDir === 'up') pyShift = -1.2;
            else if (g.currentDir === 'down') pyShift = 1.2;

            this.ctx.fillStyle = '#020512';
            this.ctx.beginPath();
            this.ctx.arc(-4 + pxShift, -3 + pyShift, 1.3, 0, Math.PI*2);
            this.ctx.arc(4 + pxShift, -3 + pyShift, 1.3, 0, Math.PI*2);
            this.ctx.fill();
        }

        this.ctx.restore();
    }

    /**
     * Particles drawing
     */
    drawParticle(p) {
        this.ctx.save();
        this.ctx.globalAlpha = p.life;
        this.ctx.fillStyle = p.color;
        
        if (p.isScoreText) {
            // Draw floating score text
            this.ctx.font = 'bold 9px var(--font-arcade)';
            this.ctx.textAlign = 'center';
            this.ctx.fillText(p.scoreText, p.x, p.y);
        } else {
            this.ctx.beginPath();
            this.ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
            this.ctx.fill();
        }
        this.ctx.restore();
    }

    /**
     * Non-shaken UI Scoreboard and level indicators
     */
    drawHUD() {
        this.ctx.save();
        this.ctx.font = '700 12px var(--font-ui)';
        this.ctx.fillStyle = '#fff';
        this.ctx.textAlign = 'left';
        this.ctx.fillText(`SCORE: ${this.score}`, 16, 20);

        this.ctx.textAlign = 'right';
        this.ctx.fillText(`LEVEL: ${this.level}`, this.width - 16, 20);

        // Draw lives as mini pacman icons in left bottom
        this.ctx.textAlign = 'left';
        this.ctx.fillText('LIVES: ', 16, this.height - 12);
        for (let i = 0; i < this.pacman.lives; i++) {
            this.ctx.fillStyle = 'var(--clr-gold)';
            this.ctx.beginPath();
            this.ctx.arc(65 + i * 15, this.height - 16, 5, 0.2, Math.PI * 2 - 0.2);
            this.ctx.lineTo(65 + i * 15, this.height - 16);
            this.ctx.closePath();
            this.ctx.fill();
        }

        // Mode and countdown in bottom center
        this.ctx.textAlign = 'center';
        if (this.mode === 'timeattack') {
            this.ctx.fillStyle = 'var(--clr-neon-pink)';
            this.ctx.fillText(`LIMIT: ${this.timeRemaining.toFixed(1)}s`, this.width / 2, this.height - 12);
        } else {
            this.ctx.fillStyle = 'var(--clr-neon-blue)';
            this.ctx.fillText(`CYBER CLASSIC`, this.width / 2, this.height - 12);
        }

        this.ctx.restore();
    }

    // ==========================================================================
    // PROCEDURAL SPECIAL EFFECTS & PARTICLE EMITTERS
    // ==========================================================================

    /**
     * Sparkling gold star bursts on eating dots
     */
    createChompSparkles(x, y, color) {
        const count = 6;
        for (let i = 0; i < count; i++) {
            const angle = Math.random() * Math.PI * 2;
            const speed = Math.random() * 2.0 + 0.8;
            this.particles.push({
                x, y,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed,
                color,
                size: Math.random() * 2 + 1.2,
                life: 0.9,
                decay: 0.05
            });
        }
    }

    /**
     * Electric splash when ghost is eaten
     */
    createGhostEatParticles(x, y, color) {
        const count = 25;
        for (let i = 0; i < count; i++) {
            const angle = Math.random() * Math.PI * 2;
            const speed = Math.random() * 4.0 + 2.0;
            this.particles.push({
                x, y,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed,
                color,
                size: Math.random() * 4 + 2,
                life: 1.0,
                decay: 0.035
            });
        }
    }

    /**
     * Shield electric ripple burst
     */
    createShieldExplosion(x, y) {
        const count = 20;
        for (let i = 0; i < count; i++) {
            const angle = Math.random() * Math.PI * 2;
            const speed = Math.random() * 3.5 + 1.5;
            this.particles.push({
                x, y,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed,
                color: 'var(--clr-neon-blue)',
                size: Math.random() * 3 + 1.5,
                life: 1.0,
                decay: 0.04
            });
        }
    }

    /**
     * Golden pixel debris splash on pacman death
     */
    createDeathSplash(x, y) {
        const count = 35;
        for (let i = 0; i < count; i++) {
            const angle = Math.random() * Math.PI * 2;
            const speed = Math.random() * 5.0 + 2.5;
            this.particles.push({
                x, y,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed,
                color: 'var(--clr-gold)',
                size: Math.random() * 5 + 2.5,
                life: 1.0,
                decay: 0.025
            });
        }
    }

    // ==========================================================================
    // UTILITIES
    // ==========================================================================

    /**
     * Maps moving direction string to cell offsets
     */
    getDirDelta(dir) {
        const deltas = {
            up: { dx: 0, dy: -1 },
            down: { dx: 0, dy: 1 },
            left: { dx: -1, dy: 0 },
            right: { dx: 1, dy: 0 },
            none: { dx: 0, dy: 0 }
        };
        return deltas[dir] || deltas['none'];
    }

    /**
     * Check if indices coordinates are passable tiles
     */
    isValidMove(tx, ty, isGhost = false) {
        // Wrap portals check
        if (ty === 10 && (tx < 0 || tx > 18)) {
            return true; // wrapping is valid
        }
        
        if (tx < 0 || tx >= 19 || ty < 0 || ty >= 22) return false;
        
        const cell = this.map[ty][tx];
        
        if (cell === 1) return false; // Wall is impassable for everyone
        
        // Gate 4 check
        if (cell === 4) {
            return isGhost; // Passable only by ghosts
        }

        return true;
    }
}

// Initialise and bind explicitly
let gameEngine = null;
if (document.readyState === 'loading') {
    window.addEventListener('DOMContentLoaded', () => {
        gameEngine = new CyberPacmanEngine();
        window.gameEngine = gameEngine;
    });
} else {
    gameEngine = new CyberPacmanEngine();
    window.gameEngine = gameEngine;
}
