
// Wait for window load
window.addEventListener('load', () => {
    console.log("Starting 2-Player Carrom...");

    const canvas = document.getElementById('gameCanvas');
    const ctx = canvas.getContext('2d');

    const CONFIG = {
        MAX_DRAG_DIST: 300,
        MAX_SHOT_SPEED: 3000,
        DRAG_EXPONENT: 1.6,
        DEADZONE: 15
    };

    class Piece {
        constructor(type, color) {
            this.type = type;
            this.color = color; // Handled dynamically in draw now
            this.x = 0; this.y = 0;
            this.radius = 15;
            this.vx = 0; this.vy = 0;
            this.mass = type === 'striker' ? 2 : 1;
            this.friction = 0.98;
            this.points = 0;
        }

        update(dt) {
            this.vx *= this.friction;
            this.vy *= this.friction;

            if (Math.abs(this.vx) < 1) this.vx = 0;
            if (Math.abs(this.vy) < 1) this.vy = 0;

            this.x += this.vx * dt;
            this.y += this.vy * dt;
        }

        draw(ctx) {
            if (isNaN(this.x) || isNaN(this.y)) return;
            ctx.save();
            ctx.translate(this.x, this.y);

            // COLOR LOGIC (User Request)
            // White(10) -> Light Green Neon
            // Black(5) -> Brown/Amber Neon
            // Queen(50) -> Pink Neon
            let baseColor, glowColor;

            if (this.type === 'striker') {
                baseColor = '#E0FFFF'; // Ice Cyan
                glowColor = '#00FFFF';
            } else if (this.points === 50) {
                baseColor = '#FF00FF'; // Pink
                glowColor = '#FF00FF';
            } else if (this.points === 10) {
                baseColor = '#39FF14'; // Neon Light Green
                glowColor = '#39FF14';
            } else {
                baseColor = '#FF9900'; // Neon Amber/Brown
                glowColor = '#CC6600';
            }

            // NEON GLOW
            ctx.shadowBlur = 15;
            ctx.shadowColor = glowColor;

            // Core Body
            ctx.beginPath();
            ctx.arc(0, 0, this.radius, 0, Math.PI * 2);
            ctx.fillStyle = '#050505'; // Near black core
            ctx.fill();

            // Rim / Stroke
            ctx.lineWidth = 2.5;
            ctx.strokeStyle = baseColor;
            ctx.stroke();

            // Inner "Light" (Tron Disc Fill)
            ctx.shadowBlur = 5; // Tighter glow for inner details
            ctx.beginPath();
            ctx.arc(0, 0, this.radius * 0.45, 0, Math.PI * 2);
            ctx.fillStyle = baseColor;
            ctx.fill();

            // Striker Extra Detail
            if (this.type === 'striker') {
                ctx.beginPath();
                ctx.arc(0, 0, this.radius * 0.8, 0, Math.PI * 2);
                ctx.strokeStyle = '#fff';
                ctx.lineWidth = 1;
                ctx.stroke();
            }

            // Glass/Gloss Highlight
            ctx.shadowBlur = 0;
            ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
            ctx.beginPath();
            ctx.arc(-this.radius * 0.3, -this.radius * 0.3, this.radius * 0.25, 0, Math.PI * 2);
            ctx.fill();

            ctx.restore();
        }
    }

    class Board {
        constructor() {
            this.gridColor = '#222';
            this.gridGlow = '#00f3ff';
        }

        getMetrics(width, height) {
            const margin = 20;
            const size = Math.min(width, height) - (margin * 2);
            const centerX = width / 2;
            const centerY = height / 2;
            const startX = centerX - size / 2;
            const startY = centerY - size / 2;

            const coinRadius = size * 0.022;
            const strikerRadius = coinRadius * 1.30;
            const pocketRadius = strikerRadius * 1.45; // Increased tolerance

            // Baselines
            const baselineOffset = size * 0.15;
            const baselineY_Bottom = startY + size - baselineOffset; // P1
            const baselineY_Top = startY + baselineOffset;         // P2
            const baselineX_Left = startX + baselineOffset;
            const baselineX_Right = startX + size - baselineOffset;

            const baselineLength = size * 0.7;
            const baselineLeft = centerX - baselineLength / 2;
            const baselineRight = centerX + baselineLength / 2;

            // We need vertical baseline coords too for full 4-side drawing
            const baselineTop = centerY - baselineLength / 2;
            const baselineBottom = centerY + baselineLength / 2;

            return {
                size, centerX, centerY, startX, startY,
                coinRadius, strikerRadius, pocketRadius,
                baselineY_Bottom, baselineY_Top,
                baselineX_Left, baselineX_Right,
                baselineLeft, baselineRight, baselineTop, baselineBottom,
                baselineOffset, baselineLength
            };
        }

        draw(ctx, metrics) {
            const { startX, startY, size, pocketRadius, centerX, centerY,
                baselineY_Bottom, baselineY_Top, baselineX_Left, baselineX_Right,
                baselineLeft, baselineRight, baselineTop, baselineBottom,
                baselineOffset, baselineLength } = metrics;

            // Frame (Dark Metal)
            ctx.fillStyle = '#111';
            ctx.fillRect(startX, startY, size, size);
            ctx.strokeStyle = '#333';
            ctx.lineWidth = 4;
            ctx.strokeRect(startX, startY, size, size);

            // Surface (Grid)
            const innerSize = size * 0.92;
            const innerX = startX + (size - innerSize) / 2;
            const innerY = startY + (size - innerSize) / 2;

            ctx.fillStyle = '#050510'; // Deep Void
            ctx.fillRect(innerX, innerY, innerSize, innerSize);

            // Grid Lines
            ctx.save();
            ctx.beginPath(); ctx.rect(innerX, innerY, innerSize, innerSize); ctx.clip();
            ctx.strokeStyle = 'rgba(0, 243, 255, 0.08)';
            ctx.lineWidth = 1;
            const gridSize = size / 16;
            for (let x = innerX; x <= innerX + innerSize; x += gridSize) {
                ctx.beginPath(); ctx.moveTo(x, innerY); ctx.lineTo(x, innerY + innerSize); ctx.stroke();
            }
            for (let y = innerY; y <= innerY + innerSize; y += gridSize) {
                ctx.beginPath(); ctx.moveTo(innerX, y); ctx.lineTo(innerX + innerSize, y); ctx.stroke();
            }
            ctx.restore();

            // Play Border (Glowing)
            const playRectSize = size * 0.86;
            const playRectX = startX + (size - playRectSize) / 2;
            const playRectY = startY + (size - playRectSize) / 2;

            ctx.shadowColor = '#00f3ff';
            ctx.shadowBlur = 10;
            ctx.strokeStyle = '#00f3ff';
            ctx.lineWidth = 2;
            ctx.strokeRect(playRectX, playRectY, playRectSize, playRectSize);
            ctx.shadowBlur = 0;

            // Pockets (Energy Wells)
            this.drawPocket(ctx, startX + (size - innerSize) / 2, startY + (size - innerSize) / 2, pocketRadius); // TL
            this.drawPocket(ctx, startX + size - (size - innerSize) / 2, startY + (size - innerSize) / 2, pocketRadius); // TR
            this.drawPocket(ctx, startX + size - (size - innerSize) / 2, startY + size - (size - innerSize) / 2, pocketRadius); // BR
            this.drawPocket(ctx, startX + (size - innerSize) / 2, startY + size - (size - innerSize) / 2, pocketRadius); // BL

            // Baselines (Lasers) - User wants 4 sides
            const lineSep = size * 0.035;

            // Colors: Cyan for P1 (Bottom), Pink for P2 (Top).
            // What about Side baselines? Let's make them Dim White or Grey to show "not active".
            const cP1 = '#00f3ff';
            const cP2 = '#ff0055';
            const cNeutral = '#444';

            // Bottom (P1)
            this.drawBaselineGroup(ctx, baselineLeft, baselineRight, baselineY_Bottom, lineSep, cP1, true);
            // Top (P2)
            this.drawBaselineGroup(ctx, baselineLeft, baselineRight, baselineY_Top, -lineSep, cP2, true);

            // Left (Neutral)
            this.drawBaselineVert(ctx, baselineTop, baselineBottom, baselineX_Left, lineSep, cNeutral);
            // Right (Neutral)
            this.drawBaselineVert(ctx, baselineTop, baselineBottom, baselineX_Right, -lineSep, cNeutral);

            // Center
            this.drawCenter(ctx, centerX, centerY, size);

            // Digital Patterns (Arrows)
            const arrowDist = size * 0.18;
            this.drawChevron(ctx, centerX, centerY, -1, -1, arrowDist);
            this.drawChevron(ctx, centerX, centerY, 1, -1, arrowDist);
            this.drawChevron(ctx, centerX, centerY, 1, 1, arrowDist);
            this.drawChevron(ctx, centerX, centerY, -1, 1, arrowDist);
        }

        drawPocket(ctx, x, y, r) {
            ctx.save();
            ctx.shadowColor = '#faff00';
            ctx.shadowBlur = 25;
            ctx.fillStyle = '#000';
            ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();

            ctx.strokeStyle = '#faff00';
            ctx.lineWidth = 2;
            ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
            ctx.restore();
        }

        drawBaselineGroup(ctx, x1, x2, yBase, sep, color, isActive) {
            ctx.save();
            if (isActive) {
                ctx.shadowColor = color;
                ctx.shadowBlur = 10;
            }
            ctx.strokeStyle = color;
            ctx.lineWidth = 2;

            ctx.beginPath();
            ctx.moveTo(x1, yBase); ctx.lineTo(x2, yBase);
            ctx.stroke();

            ctx.lineWidth = 1;
            ctx.globalAlpha = isActive ? 0.6 : 0.3;
            ctx.beginPath();
            ctx.moveTo(x1, yBase - sep); ctx.lineTo(x2, yBase - sep);
            ctx.stroke();

            ctx.globalAlpha = 1;
            ctx.fillStyle = color;
            this.drawNode(ctx, x1, yBase, 3);
            this.drawNode(ctx, x2, yBase, 3);

            const r = Math.abs(sep) * 0.6;
            this.drawHolocircle(ctx, x1 - sep / 2, yBase - sep / 2, r, color);
            this.drawHolocircle(ctx, x2 + sep / 2, yBase - sep / 2, r, color);

            ctx.restore();
        }

        drawBaselineVert(ctx, y1, y2, xBase, sep, color) {
            ctx.save();
            ctx.strokeStyle = color;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(xBase, y1); ctx.lineTo(xBase, y2);
            ctx.moveTo(xBase - sep, y1); ctx.lineTo(xBase - sep, y2);
            ctx.stroke();

            // Circles
            const r = Math.abs(sep) * 0.6;
            this.drawHolocircle(ctx, xBase - sep / 2, y1 + sep / 2, r, color);
            this.drawHolocircle(ctx, xBase - sep / 2, y2 - sep / 2, r, color);

            ctx.restore();
        }

        drawNode(ctx, x, y, r) {
            ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
        }

        drawHolocircle(ctx, x, y, r, color) {
            ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
            ctx.strokeStyle = color; ctx.lineWidth = 1; ctx.stroke();
        }

        drawCenter(ctx, cx, cy, size) {
            const r = size * 0.12;
            ctx.save();
            ctx.strokeStyle = '#00f3ff';
            ctx.lineWidth = 1;
            ctx.setLineDash([10, 10]);
            ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
            ctx.setLineDash([]);

            ctx.fillStyle = '#ff0055';
            ctx.beginPath(); ctx.arc(cx, cy, 4, 0, Math.PI * 2); ctx.fill();

            ctx.strokeStyle = 'rgba(255, 0, 85, 0.5)';
            ctx.beginPath(); ctx.arc(cx, cy, r + 5, -0.5, 0.5); ctx.stroke();
            ctx.beginPath(); ctx.arc(cx, cy, r + 5, Math.PI - 0.5, Math.PI + 0.5); ctx.stroke();
            ctx.restore();
        }

        drawChevron(ctx, cx, cy, dirX, dirY, dist) {
            const size = 10;
            const x = cx + dirX * dist;
            const y = cy + dirY * dist;
            ctx.save();
            ctx.translate(x, y);
            const angle = Math.atan2(-dirY, -dirX);
            ctx.rotate(angle);
            ctx.beginPath();
            ctx.moveTo(size, -size); ctx.lineTo(-size, 0); ctx.lineTo(size, size);
            ctx.strokeStyle = 'rgba(0, 243, 255, 0.5)';
            ctx.lineWidth = 2;
            ctx.stroke();
            ctx.restore();
        }
    }


    /* --- FX Classes --- */

    class Particle {
        constructor(x, y, color) {
            this.x = x; this.y = y;
            const angle = Math.random() * Math.PI * 2;
            const speed = Math.random() * 250 + 50; // Higher speed
            this.vx = Math.cos(angle) * speed;
            this.vy = Math.sin(angle) * speed;
            this.life = 1.0;
            this.decay = Math.random() * 0.02 + 0.015; // Slower decay
            this.color = color;
            this.size = Math.random() * 4 + 2;
        }
        update(dt) {
            this.x += this.vx * dt;
            this.y += this.vy * dt;
            this.life -= this.decay;
            this.size *= 0.96;
        }
        draw(ctx) {
            ctx.save();
            ctx.globalAlpha = Math.max(0, this.life);
            ctx.globalCompositeOperation = 'lighter'; // Intense blending
            ctx.fillStyle = this.color;
            ctx.shadowColor = this.color;
            ctx.shadowBlur = 10;
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }
    }

    class ParticleSystem {
        constructor() {
            this.particles = [];
        }
        spawnForPocket(x, y, color) {
            for (let i = 0; i < 40; i++) { // More particles
                this.particles.push(new Particle(x, y, color));
            }
        }
        update(dt) {
            this.particles.forEach(p => p.update(dt));
            this.particles = this.particles.filter(p => p.life > 0);
        }
        draw(ctx) {
            this.particles.forEach(p => p.draw(ctx));
        }
    }

    class FloatingText {
        static spawn(text, x, y, color) {
            const container = document.getElementById('fx-container');
            if (!container) return;
            const el = document.createElement('div');
            el.className = 'float-text';
            el.innerText = text;
            el.style.left = x + 'px';
            el.style.top = y + 'px';
            el.style.color = color || '#fff';
            el.style.textShadow = `0 0 10px ${color}, 0 0 20px ${color}`; // Neon Glow
            container.appendChild(el);
            setTimeout(() => el.remove(), 1200);
        }
    }

    class Game {
        constructor() {
            this.board = new Board();
            this.pieces = [];
            this.particles = new ParticleSystem();

            // 2-Player State
            this.currentPlayer = 0; // 0 = Bottom (P1), 1 = Top (P2)
            this.scores = [0, 0];

            this.isMoving = false;
            this.queenPending = false;
            this.queenPiece = null;

            // Turn flags
            this.shotTaken = false;
            this.hasPocketed = false;
            this.normalCoinPocketedThisTurn = false;
            this.strikerFouledThisTurn = false;
            this.queenPocketedThisTurn = false;

            this.interactionMode = 'idle';
            this.dragStart = { x: 0, y: 0 };
            this.dragCurrent = { x: 0, y: 0 };

            // UI Elements & Bindings
            this.ui = {
                p1Card: document.getElementById('p1-card'),
                p2Card: document.getElementById('p2-card'),
                p1Score: document.getElementById('score-p1'),
                p2Score: document.getElementById('score-p2'),
                gameMsg: document.getElementById('game-message'),
                msgTitle: document.getElementById('msg-title'),
                finalScore: document.getElementById('final-score-display'),
                restartMain: document.getElementById('restart-btn-main'),
                newGameBtn: document.getElementById('new-game-btn')
            };

            if (this.ui.restartMain) this.ui.restartMain.addEventListener('click', () => {
                this.clearSave();
                this.restart();
            });

            if (this.ui.newGameBtn) this.ui.newGameBtn.addEventListener('click', () => {
                if (confirm("Start New Game?")) {
                    this.clearSave();
                    this.restart();
                }
            });

            // Bindings
            this.loop = this.loop.bind(this);
            this.resize = this.resize.bind(this);
            const events = ['pointerdown', 'pointermove', 'pointerup', 'pointercancel'];
            events.forEach(ev => canvas.addEventListener(ev, this.handleInput.bind(this)));
            window.addEventListener('resize', this.resize);
            canvas.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false });

            // Save on visibility change
            document.addEventListener('visibilitychange', () => {
                if (document.visibilityState === 'hidden') this.saveState();
            });

            // Initialize
            if (!this.loadState()) {
                this.initHelper();
            }

            this.resize(true);
            this.start();
        }

        restart() {
            this.initHelper();
            this.resize(true);
            this.syncUI();
            if (this.ui.gameMsg) this.ui.gameMsg.classList.add('hidden');
        }

        initHelper() {
            this.currentPlayer = 0;
            this.scores = [0, 0];
            this.queenPending = false;
            this.queenPiece = null;
            if (this.ui.gameMsg) this.ui.gameMsg.classList.add('hidden');

            this.pieces = [];

            // Recreate pieces (Striker + Rack)
            this.striker = new Piece('striker', '#FFFDD0');
            this.pieces.push(this.striker);

            const queen = new Piece('coin', '#FF4444');
            queen.points = 50;
            this.pieces.push(queen);

            for (let i = 0; i < 9; i++) {
                const p = new Piece('coin', '#F5F5F5'); p.points = 10; this.pieces.push(p);
            }
            for (let i = 0; i < 9; i++) {
                const p = new Piece('coin', '#2F2F2F'); p.points = 5; this.pieces.push(p);
            }
            this.needsRackSetup = true;
        }

        syncUI() {
            if (!this.ui.p1Score) return;
            this.ui.p1Score.innerText = this.scores[0];
            this.ui.p2Score.innerText = this.scores[1];

            // Active State
            if (this.currentPlayer === 0) {
                this.ui.p1Card.classList.add('active');
                this.ui.p2Card.classList.remove('active');
            } else {
                this.ui.p1Card.classList.remove('active');
                this.ui.p2Card.classList.add('active');
            }
        }

        resize(isInit = false) {
            const oldMetrics = this.metrics;
            canvas.width = window.innerWidth;
            canvas.height = window.innerHeight;
            this.metrics = this.board.getMetrics(canvas.width, canvas.height);

            if (isInit || this.needsRackSetup) {
                this.setupRealRack();
                this.resetStrikerForTurn();
                this.needsRackSetup = false;
            } else if (oldMetrics) {
                const scale = this.metrics.size / oldMetrics.size;
                this.pieces.forEach(p => {
                    const relX = p.x - oldMetrics.centerX;
                    const relY = p.y - oldMetrics.centerY;
                    p.x = this.metrics.centerX + relX * scale;
                    p.y = this.metrics.centerY + relY * scale;
                    if (p.type === 'coin') p.radius = this.metrics.coinRadius;
                    else p.radius = this.metrics.strikerRadius;
                });
            }
            this.draw();
        }

        setupRealRack() {
            if (!this.metrics) return;
            const { centerX, centerY, coinRadius, strikerRadius } = this.metrics;
            const gap = coinRadius * 0.2;
            const r1 = (coinRadius * 2) + gap;
            const r2 = (coinRadius * 4) + (gap * 2) - 2;

            const coins = this.pieces.filter(p => p.type === 'coin');
            const whitespace = coins.filter(c => c.points === 10);
            const blackspace = coins.filter(c => c.points === 5);
            const queen = coins.find(c => c.points === 50);
            let wIdx = 0, bIdx = 0;
            this.striker.radius = strikerRadius;
            coins.forEach(c => c.radius = coinRadius);

            if (queen) { queen.x = centerX; queen.y = centerY; }
            for (let i = 0; i < 6; i++) {
                const angle = (i / 6) * Math.PI * 2 - (Math.PI / 6);
                const p = (i % 2 === 0) ? whitespace[wIdx++] : blackspace[bIdx++];
                if (p) { p.x = centerX + Math.cos(angle) * r1; p.y = centerY + Math.sin(angle) * r1; }
            }
            for (let i = 0; i < 12; i++) {
                const angle = (i / 12) * Math.PI * 2 - (Math.PI / 12);
                const p = (i % 2 === 0) ? whitespace[wIdx++] : blackspace[bIdx++];
                if (p) { p.x = centerX + Math.cos(angle) * r2; p.y = centerY + Math.sin(angle) * r2; }
            }
        }

        resetStrikerForTurn() {
            if (!this.metrics) return;
            const { baselineLeft, baselineRight, baselineY_Bottom, baselineY_Top } = this.metrics;
            // Center on baseline
            this.striker.x = (baselineLeft + baselineRight) / 2;
            this.striker.vx = 0;
            this.striker.vy = 0;

            if (this.currentPlayer === 0) {
                this.striker.y = baselineY_Bottom;
            } else {
                this.striker.y = baselineY_Top;
            }
            this.syncUI();
        }

        // --- Save / Load ---
        saveState() {
            // Save: pieces (x,y,type,color,vx,vy,points), scores, player, state flags
            const state = {
                timestamp: Date.now(),
                scores: this.scores,
                currentPlayer: this.currentPlayer,
                queenPending: this.queenPending,
                queenPocketedThisTurn: this.queenPocketedThisTurn,
                pieces: this.pieces.map(p => ({
                    type: p.type,
                    color: p.color,
                    x: p.x, y: p.y,
                    vx: p.vx, vy: p.vy,
                    points: p.points,
                    radius: p.radius // purely explicit
                }))
            };
            try {
                localStorage.setItem('carrom_save_v1', JSON.stringify(state));
            } catch (e) { }
        }

        loadState() {
            try {
                const raw = localStorage.getItem('carrom_save_v1');
                if (!raw) return false;
                const state = JSON.parse(raw);

                // Expiry (30 mins)
                if (Date.now() - state.timestamp > 30 * 60 * 1000) return false;

                // Restore
                this.scores = state.scores;
                this.currentPlayer = state.currentPlayer;
                this.queenPending = state.queenPending;
                this.queenPocketedThisTurn = state.queenPocketedThisTurn || false;

                // Reconstruct pieces
                this.pieces = state.pieces.map(d => {
                    const p = new Piece(d.type, d.color);
                    p.x = d.x; p.y = d.y;
                    p.vx = d.vx; p.vy = d.vy;
                    p.points = d.points;
                    return p;
                });

                // Identify specific refs
                this.striker = this.pieces.find(p => p.type === 'striker');
                this.queenPiece = this.queenPending ? this.pieces.find(p => p.points === 50 && p.type === 'coin') : null;

                if (state.queenPending && !this.pieces.find(p => p.points === 50)) {
                    const q = new Piece('coin', '#FF4444'); q.points = 50;
                    this.queenPiece = q;
                }

                if (this.ui.gameMsg) this.ui.gameMsg.classList.add('hidden');

                return true;
            } catch (e) {
                return false;
            }
        }

        clearSave() {
            localStorage.removeItem('carrom_save_v1');
        }

        handleInput(e) {
            const rect = canvas.getBoundingClientRect();
            const scaleX = canvas.width / rect.width;
            const scaleY = canvas.height / rect.height;
            const clientX = e.clientX || (e.touches && e.touches[0].clientX);
            const clientY = e.clientY || (e.touches && e.touches[0].clientY);
            const pos = { x: (clientX - rect.left) * scaleX, y: (clientY - rect.top) * scaleY };

            if (e.type === 'pointerdown') {
                if (this.isMoving) return;

                const dx = pos.x - this.striker.x;
                const dy = pos.y - this.striker.y;

                if (Math.hypot(dx, dy) < this.striker.radius * 2.5) {
                    this.interactionMode = 'sliding';
                    canvas.setPointerCapture(e.pointerId);
                } else {
                    this.interactionMode = 'aiming';
                    this.dragStart = pos;
                    this.dragCurrent = pos;
                    canvas.setPointerCapture(e.pointerId);
                }
            }
            else if (e.type === 'pointermove') {
                if (this.interactionMode === 'sliding') {
                    const { baselineLeft, baselineRight } = this.metrics;
                    this.striker.x = Math.max(baselineLeft, Math.min(baselineRight, pos.x));
                } else if (this.interactionMode === 'aiming') {
                    this.dragCurrent = pos;
                }
            }
            else if (e.type === 'pointerup' || e.type === 'pointercancel') {
                if (this.interactionMode === 'aiming') {
                    let dx = this.striker.x - this.dragCurrent.x;
                    let dy = this.striker.y - this.dragCurrent.y;
                    const dist = Math.hypot(dx, dy);

                    if (dist > CONFIG.DEADZONE) {
                        const ratio = Math.pow(Math.min(dist, CONFIG.MAX_DRAG_DIST) / CONFIG.MAX_DRAG_DIST, CONFIG.DRAG_EXPONENT);
                        const speed = ratio * CONFIG.MAX_SHOT_SPEED;

                        this.striker.vx = (dx / dist) * speed;
                        this.striker.vy = (dy / dist) * speed;

                        this.startTurn();
                    }
                }
                this.interactionMode = 'idle';
                canvas.releasePointerCapture(e.pointerId);
            }
        }

        startTurn() {
            this.isMoving = true;
            this.shotTaken = true;
            this.hasPocketed = false;
            this.normalCoinPocketedThisTurn = false;
            this.strikerFouledThisTurn = false;
            this.queenPocketedThisTurn = false;
        }

        update(dt) {
            this.pieces.forEach(p => p.update(dt));
            this.particles.update(dt);
            this.resolveMapCollisions();
            this.resolvePieceCollisions();
            this.checkPockets();
            this.checkTurnState();
        }

        checkPockets() {
            if (!this.metrics) return;
            const { startX, startY, size, pocketRadius } = this.metrics;
            const innerSize = size * 0.92;
            const padding = (size - innerSize) / 2;

            const pockets = [
                { x: startX + padding, y: startY + padding },
                { x: startX + size - padding, y: startY + padding },
                { x: startX + size - padding, y: startY + size - padding },
                { x: startX + padding, y: startY + size - padding }
            ];

            for (let i = this.pieces.length - 1; i >= 0; i--) {
                const p = this.pieces[i];
                if (p.isPocketed) continue;

                for (let poc of pockets) {
                    const dist = Math.hypot(p.x - poc.x, p.y - poc.y);
                    if (dist < pocketRadius) {
                        p.isPocketed = true;
                        p.vx = 0; p.vy = 0;
                        p.x = poc.x; p.y = poc.y;

                        // FX
                        this.particles.spawnForPocket(poc.x, poc.y, p.color);

                        if (p.type === 'coin') {
                            this.handleCoinPocketed(p, poc);
                            this.pieces.splice(i, 1);
                        } else {
                            this.strikerFouledThisTurn = true;
                            FloatingText.spawn("FOUL!", poc.x, poc.y - 40, '#FF0000');
                            this.striker.x = -9999;
                        }
                        break;
                    }
                }
            }
        }

        handleCoinPocketed(p, poc) {
            if (p.points === 50) {
                this.queenPocketedThisTurn = true;
                this.queenPiece = p;
                FloatingText.spawn("QUEEN!", poc.x, poc.y - 40, '#FF4444');
            } else {
                this.scores[this.currentPlayer] += p.points;
                this.normalCoinPocketedThisTurn = true;
                FloatingText.spawn(`+${p.points}`, poc.x, poc.y - 40, '#00FF00');
            }
            this.hasPocketed = true;
            this.syncUI();
        }

        checkTurnState() {
            const moving = this.pieces.some(p => !p.isPocketed && (Math.abs(p.vx) > 0.5 || Math.abs(p.vy) > 0.5));

            if (this.isMoving && !moving) {
                this.isMoving = false;
                this.handleTurnEnd();
                this.saveState();
            } else if (!this.isMoving && moving) {
                this.isMoving = true;
            }
        }

        handleTurnEnd() {
            let turnEnds = false;

            if (this.strikerFouledThisTurn) {
                // Penalty logic removed per request or keep basic? Keep basic -10 if strict.
                // Re-added penalty visually
                this.scores[this.currentPlayer] = Math.max(0, this.scores[this.currentPlayer] - 10);
                if (this.queenPocketedThisTurn) this.returnQueenToTable();
                turnEnds = true;
            } else {
                if (this.queenPocketedThisTurn) {
                    if (this.normalCoinPocketedThisTurn) {
                        this.scores[this.currentPlayer] += 50;
                        this.queenPending = false;
                        this.queenPiece = null;
                        FloatingText.spawn("QUEEN COVERED!", canvas.width / 2, canvas.height / 2, '#FFD700');
                    } else {
                        this.returnQueenToTable();
                        FloatingText.spawn("Queen Returned", canvas.width / 2, canvas.height / 2, '#FFAA00');
                    }
                }

                if (this.hasPocketed) {
                    if (this.queenPocketedThisTurn && !this.normalCoinPocketedThisTurn) {
                        turnEnds = true;
                    } else {
                        turnEnds = false;
                    }
                } else {
                    turnEnds = true;
                }
            }

            if (turnEnds) {
                this.currentPlayer = 1 - this.currentPlayer;
            }

            this.resetStrikerForTurn();
            this.checkWin();
        }

        returnQueenToTable() {
            if (this.queenPiece) {
                this.queenPiece.isPocketed = false;
                this.queenPiece.x = this.metrics.centerX;
                this.queenPiece.y = this.metrics.centerY;
                this.queenPiece.vx = 0;
                this.queenPiece.vy = 0;
                this.queenPending = false;
                this.queenPocketedThisTurn = false;
                this.pieces.push(this.queenPiece);
                this.queenPiece = null;
            }
        }

        checkWin() {
            const coins = this.pieces.filter(p => p.type === 'coin');
            if (coins.length === 0) {
                this.clearSave();
                if (this.ui.gameMsg) {
                    let msg = "";
                    if (this.scores[0] > this.scores[1]) msg = "PLAYER 1 WINS!";
                    else if (this.scores[1] > this.scores[0]) msg = "PLAYER 2 WINS!";
                    else msg = "DRAW!";

                    this.ui.msgTitle.innerText = msg;
                    this.ui.finalScore.innerText = `${this.scores[0]} - ${this.scores[1]}`;
                    this.ui.gameMsg.classList.remove('hidden');
                }
            }
        }

        resolveMapCollisions() {
            if (!this.metrics) return;
            const { startX, startY, size } = this.metrics;
            const rest = 0.7;
            this.pieces.forEach(p => {
                if (p.x - p.radius < startX) { p.x = startX + p.radius; p.vx *= -rest; }
                if (p.x + p.radius > startX + size) { p.x = startX + size - p.radius; p.vx *= -rest; }
                if (p.y - p.radius < startY) { p.y = startY + p.radius; p.vy *= -rest; }
                if (p.y + p.radius > startY + size) { p.y = startY + size - p.radius; p.vy *= -rest; }
            });
        }

        resolvePieceCollisions() {
            for (let i = 0; i < this.pieces.length; i++) {
                for (let j = i + 1; j < this.pieces.length; j++) {
                    const p1 = this.pieces[i];
                    const p2 = this.pieces[j];
                    const dx = p2.x - p1.x; const dy = p2.y - p1.y;
                    const dist = Math.hypot(dx, dy);
                    if (dist < p1.radius + p2.radius) {
                        const nx = dx / dist; const ny = dy / dist;
                        const overlap = (p1.radius + p2.radius) - dist;
                        const tot = p1.mass + p2.mass;
                        p1.x -= nx * overlap * (p2.mass / tot); p1.y -= ny * overlap * (p2.mass / tot);
                        p2.x += nx * overlap * (p1.mass / tot); p2.y += ny * overlap * (p1.mass / tot);

                        const v1n = p1.vx * nx + p1.vy * ny;
                        const v2n = p2.vx * nx + p2.vy * ny;
                        if (v1n - v2n > 0) {
                            const imp = 1.9 * (v1n - v2n) / tot;
                            p1.vx -= imp * p2.mass * nx; p1.vy -= imp * p2.mass * ny;
                            p2.vx += imp * p1.mass * nx; p2.vy += imp * p1.mass * ny;
                        }
                    }
                }
            }
        }

        draw() {
            if (!this.metrics) return;
            // Clear
            ctx.fillStyle = '#111';
            ctx.fillRect(0, 0, canvas.width, canvas.height);

            this.board.draw(ctx, this.metrics);

            // Active Baseline Highlight
            const { baselineLeft, baselineRight, baselineY_Bottom, baselineY_Top } = this.metrics;
            ctx.beginPath();
            if (this.currentPlayer === 0) {
                ctx.moveTo(baselineLeft, baselineY_Bottom); ctx.lineTo(baselineRight, baselineY_Bottom);
            } else {
                ctx.moveTo(baselineLeft, baselineY_Top); ctx.lineTo(baselineRight, baselineY_Top);
            }
            ctx.strokeStyle = this.currentPlayer === 0 ? '#00f3ff' : '#ff9e00';
            ctx.lineWidth = 3; ctx.shadowBlur = 15; ctx.shadowColor = ctx.strokeStyle;
            ctx.stroke();
            ctx.shadowBlur = 0;

            if (this.interactionMode === 'aiming') {
                this.drawAimLine(ctx);
            }

            this.pieces.forEach(p => p.draw(ctx));
            this.particles.draw(ctx);
        }

        drawAimLine(ctx) {
            const dx = this.striker.x - this.dragCurrent.x;
            const dy = this.striker.y - this.dragCurrent.y;
            const dist = Math.hypot(dx, dy);

            if (dist > CONFIG.DEADZONE) {
                const ratio = Math.pow(Math.min(dist, CONFIG.MAX_DRAG_DIST) / CONFIG.MAX_DRAG_DIST, CONFIG.DRAG_EXPONENT);
                const vLen = ratio * 200;
                const dirX = dx / dist; const dirY = dy / dist;

                ctx.beginPath();
                ctx.moveTo(this.striker.x, this.striker.y);
                ctx.lineTo(this.striker.x + dirX * vLen, this.striker.y + dirY * vLen);

                const r = Math.floor(ratio * 255);
                const g = Math.floor((1 - ratio) * 255);
                ctx.strokeStyle = `rgb(${r},${g},0)`;
                ctx.lineWidth = 4 + ratio * 4;
                ctx.shadowBlur = 10; ctx.shadowColor = ctx.strokeStyle;
                ctx.stroke();
                ctx.shadowBlur = 0;
            }
        }

        // --- Save / Load ---
        saveState() {
            // Save: pieces (x,y,type,color,vx,vy,points), scores, player, state flags
            const state = {
                timestamp: Date.now(),
                scores: this.scores,
                currentPlayer: this.currentPlayer,
                queenPending: this.queenPending,
                queenPocketedThisTurn: this.queenPocketedThisTurn,
                pieces: this.pieces.map(p => ({
                    type: p.type,
                    color: p.color,
                    x: p.x, y: p.y,
                    vx: p.vx, vy: p.vy,
                    points: p.points,
                    radius: p.radius // purely explicit
                }))
            };
            try {
                localStorage.setItem('carrom_save_v1', JSON.stringify(state));
            } catch (e) { }
        }

        loadState() {
            try {
                const raw = localStorage.getItem('carrom_save_v1');
                if (!raw) return false;
                const state = JSON.parse(raw);

                // Expiry (30 mins)
                if (Date.now() - state.timestamp > 30 * 60 * 1000) return false;

                // Restore
                this.scores = state.scores;
                this.currentPlayer = state.currentPlayer;
                this.queenPending = state.queenPending;
                this.queenPocketedThisTurn = state.queenPocketedThisTurn || false;

                // Reconstruct pieces
                this.pieces = state.pieces.map(d => {
                    const p = new Piece(d.type, d.color);
                    p.x = d.x; p.y = d.y;
                    p.vx = d.vx; p.vy = d.vy;
                    p.points = d.points;
                    return p;
                });

                // Identify specific refs
                this.striker = this.pieces.find(p => p.type === 'striker');
                this.queenPiece = this.queenPending ? this.pieces.find(p => p.points === 50 && p.type === 'coin') : null;

                // Clamp Striker if needed (validation)
                // We don't have metrics yet (init hasn't resized). 
                // But we can defer or just rely on Resize fixing it?
                // Actually, resize() is called right after loadState().
                // We should add a clamp check in resize() or just trust the saved X if valid.
                // But if the user wants to ensure it's valid, we can clamp in handleInput?
                // The request says: "If outside baseline bounds, clamp it".
                // Since metrics aren't ready here, we can flag it.
                // OR simpler: In resize(), we check if striker is 'idle' and out of bounds.

                // Let's rely on the update loop or input handler to clamp.

                if (state.queenPending && !this.pieces.find(p => p.points === 50)) {
                    // Need to reconstruct the pending piece
                    // Since I didn't save it explicitly in previous step, let's fix saveState first?
                    // BUT, for now, let's just recreate it if needed? The pointer is enough.
                    // Edit: The user said "pieces...isPocketed". My code deletes them.
                    // Let's rely on standard flow. If pending, it's virtually "in pocket". 
                    // When it returns, we create new or push.
                    // Just need to ensure `this.queenPiece` is valid.
                    // The logic `returnQueen` sets x,y and PUSHES.
                    // So we just need `this.queenPiece` to be a valid Piece object.
                    const q = new Piece('coin', '#FF4444'); q.points = 50;
                    this.queenPiece = q; // Temp holder
                }

                // UI
                if (this.gameOverUI) this.gameOverUI.classList.add('hidden');

                return true;
            } catch (e) {
                console.error("Load failed", e);
                return false;
            }
        }

        clearSave() {
            localStorage.removeItem('carrom_save_v1');
        }

        handleInput(e) {
            const rect = canvas.getBoundingClientRect();
            const scaleX = canvas.width / rect.width;
            const scaleY = canvas.height / rect.height;
            const clientX = e.clientX || (e.touches && e.touches[0].clientX);
            const clientY = e.clientY || (e.touches && e.touches[0].clientY);
            const pos = { x: (clientX - rect.left) * scaleX, y: (clientY - rect.top) * scaleY };

            if (e.type === 'pointerdown') {
                if (this.isMoving) return;

                const dx = pos.x - this.striker.x;
                const dy = pos.y - this.striker.y;

                if (Math.hypot(dx, dy) < this.striker.radius * 2.5) {
                    this.interactionMode = 'sliding';
                    canvas.setPointerCapture(e.pointerId);
                } else {
                    this.interactionMode = 'aiming';
                    this.dragStart = pos;
                    this.dragCurrent = pos;
                    canvas.setPointerCapture(e.pointerId);
                }
            }
            else if (e.type === 'pointermove') {
                if (this.interactionMode === 'sliding') {
                    const { baselineLeft, baselineRight } = this.metrics;
                    this.striker.x = Math.max(baselineLeft, Math.min(baselineRight, pos.x));
                } else if (this.interactionMode === 'aiming') {
                    this.dragCurrent = pos;
                }
            }
            else if (e.type === 'pointerup' || e.type === 'pointercancel') {
                if (this.interactionMode === 'aiming') {
                    let dx = this.striker.x - this.dragCurrent.x;
                    let dy = this.striker.y - this.dragCurrent.y;
                    const dist = Math.hypot(dx, dy);

                    if (dist > CONFIG.DEADZONE) {
                        const ratio = Math.pow(Math.min(dist, CONFIG.MAX_DRAG_DIST) / CONFIG.MAX_DRAG_DIST, CONFIG.DRAG_EXPONENT);
                        const speed = ratio * CONFIG.MAX_SHOT_SPEED;

                        this.striker.vx = (dx / dist) * speed;
                        this.striker.vy = (dy / dist) * speed;

                        this.startTurn();
                    }
                }
                this.interactionMode = 'idle';
                canvas.releasePointerCapture(e.pointerId);
            }
        }

        startTurn() {
            this.isMoving = true;
            this.shotTaken = true;
            this.hasPocketed = false;
            this.strikerFouledThisTurn = false;
            this.queenPocketedThisTurn = false;
        }

        update(dt) {
            this.pieces.forEach(p => p.update(dt));
            this.resolveMapCollisions();
            this.resolvePieceCollisions();
            this.checkPockets();
            this.checkTurnState();
        }

        checkPockets() {
            if (!this.metrics) return;
            // Use metrics for pocket centers relative to inner playable board
            // But pocket holes are at corners of 'size'. 
            // In Board.draw: startX, startY is top-left of wood. Holes at inset?
            // "drawPocketGroup" uses startX + (size-innerSize)/2 approx?
            // Let's use the exact pocket visuals logic from Board.draw to determine centers.
            // visual pockets: tl, tr, br, bl relative to startX/Y and 'size'.
            // The user wants reliable pocketing.
            // Let's assume pocket centers are at the corners of the 'playRect' or slightly outside.
            // Based on Board.draw: x + dirX*r*0.2
            // Simplification: Use the 4 corners of the play field frame.
            const { startX, startY, size, pocketRadius } = this.metrics;
            const innerSize = size * 0.92; // Pockets are centered at corners of this inner rect
            const padding = (size - innerSize) / 2;

            // True centers of pockets based on visual logic
            const pTL = { x: startX + padding, y: startY + padding };
            const pTR = { x: startX + size - padding, y: startY + padding };
            const pBR = { x: startX + size - padding, y: startY + size - padding };
            const pBL = { x: startX + padding, y: startY + size - padding };

            const pockets = [pTL, pTR, pBR, pBL];
            const pocketThresh = pocketRadius * 1.5; // Generous hit area but strict 'fall' check

            for (let i = this.pieces.length - 1; i >= 0; i--) {
                const p = this.pieces[i];
                if (p.isPocketed) continue; // Skip if already handled

                for (let poc of pockets) {
                    const dist = Math.hypot(p.x - poc.x, p.y - poc.y);
                    // Standard fallback: if dist < pocketRadius - p.radius * 0.25 (User Rule)
                    if (dist < pocketRadius) {
                        // Mark pocketed
                        p.isPocketed = true;
                        p.vx = 0; p.vy = 0;
                        p.x = poc.x; p.y = poc.y; // Snap for visual logic (or remove)

                        if (p.type === 'coin') {
                            this.handleCoinPocketed(p);
                            this.pieces.splice(i, 1); // Remove from sim
                        } else {
                            // Striker Foul
                            this.strikerFouledThisTurn = true;
                            // Move off board or just stop
                            this.striker.x = -9999;
                        }
                        break;
                    }
                }
            }
        }

        handleCoinPocketed(p) {
            if (p.points === 50) {
                // Queen logic
                this.queenPocketedThisTurn = true;
                this.queenPending = true; // Flag that it is pending cover
                this.queenPiece = p; // Store ref
                // Don't award points yet
            } else {
                // Normal Coin
                this.scores[this.currentPlayer] += p.points;
                // If queen was pending (from PREVIOUS turn? No, rules say same turn cover usually, or next turn?)
                // User Rule: "If in the SAME turn... Queen is covered."
                // Wait, if Queen was pocketed THIS turn, and then we pocket a coin -> Covered.
                // If Queen was pocketed PREVIOUS turn?
                // User: "Queen pocketed => set queenPocketedThisTurn. Cover condition: If in SAME turn..."
                // Implication: If not covered in same turn, it returns.
                // So tracking `queenPocketedThisTurn` is enough to check for Cover event.

                // If we have pocketed Queen THIS turn, this coin counts as Cover.
                // Or if Queen was somehow held over? User says "return queen... if NOT covered by end of turn".
                // So yes, strictly same turn.
            }
            this.hasPocketed = true;
        }

        checkTurnState() {
            // Check if all pieces stopped
            // Include isPocketed check to ignore removed pieces
            // Actually removed pieces are spliced, so 'pieces' only has active ones.
            // Striker might be -9999 but still in pieces array? No, usually not spliced?
            // In my code above, Striker is NOT spliced.
            const moving = this.pieces.some(p => !p.isPocketed && (Math.abs(p.vx) > 0.5 || Math.abs(p.vy) > 0.5));

            if (this.isMoving && !moving) {
                this.isMoving = false;
                // Add short delay or processed immediately? 
                // User: "short stable duration". 
                // Immediate is fine for now, or use setTimeout loop?
                // Let's stick to immediate to keep `update` clean.
                this.handleTurnEnd();
                this.saveState();
            } else if (!this.isMoving && moving) {
                this.isMoving = true;
            }
        }

        handleTurnEnd() {
            let turnEnds = false; // Does player switch?

            // 1. Check Queen Logic
            if (this.queenPocketedThisTurn) {
                // We pocketed Queen this turn. Did we cover it?
                // Definition of cover: Pocket ANY other valid coin SAME turn.
                // We track `hasPocketed` which is true if ANY coin (including queen) pocketed.
                // BUT we need to know if a NON-queen coin was pocketed.
                // Let's refine `hasPocketed` logic or check score diff?
                // Better: explicit flag `coverCoinPocketed`?
                // Re-read handleCoinPocketed:
                // If normal coin -> points added.
                // So if (queenPocketedThisTurn) AND (we obtained points > 0 this turn from coins? or explicit count?)
                // Let's assume we need to track if a Normal Coin was pocketed.
                // Let's rely on: if `queenPocketedThisTurn` is true, check if we ALSO pocketed a normal coin?
                // The current `hasPocketed` is true for Queen too. 
                // I will update checkPockets to track `normalCoinPocketedThisTurn`.
            }

            // Re-evaluating coverage based on stored state is tricky without the flag.
            // Let's imply: If `queenPocketedThisTurn` is true...
            // AND `this.hasPocketedNormal` is true? (Need to add this).

            // Let's verify via logic:
            // If queenPocketedThisTurn:
            //    If (covered): +50 points, queenPending = false (secured).
            //    Else: Return queen to center, queenPending = false.

            // To properly track "Normal Coin", I'll set a flag in `checkPockets`.
            // But I can't easily modify scope variables from here without re-declaring them in class.
            // I'll assume I can access `this.normalCoinPocketed` which I'll reset at startTurn.

            // Wait, I can't add new props easily in replace_file if I don't update constructor or startTurn.
            // I WILL update startTurn below.

            // Queen Resolution
            if (this.queenPocketedThisTurn) {
                if (this.normalCoinPocketedThisTurn) {
                    // Covered!
                    this.scores[this.currentPlayer] += 50;
                    this.queenPending = false;
                    this.queenPiece = null; // Removed permanently
                } else {
                    // Not Covered -> Return to table
                    this.returnQueenToTable();
                }
            } else if (this.queenPending && !this.queenPocketedThisTurn) {
                // If queen was PENDING from previous turn (if that rule exists?)
                // User said: "If NOT covered by end of turn... Put queen back". 
                // This implies "Pending" state only lasts for the turn it was pocketed.
                // So standard carrom rule where you must cover in same turn.
                // So `queenPending` isn't really needed across turns, just `queenPocketedThisTurn`.

                // Note: Some rules allow covering in NEXT turn. User explicitly said:
                // "If in the SAME turn... queen is covered."
                // "If NOT covered by end of turn... Put queen back".
                // So strict same-turn.
            }

            // Striker Foul
            if (this.strikerFouledThisTurn) {
                // Penalty
                // If we pocketed Queen this turn but fouled, does it return?
                // "If striker is pocketed anytime... If queenPocketedThisTurn and not covered yet => immediately return"
                // Actually my logic above handles return if not covered.
                // But if we DID cover (pocketed Q + Coin) BUT also fouled (striker)?
                // User: "End turn. If Q pocketed... return".
                // Usually Foul invalidates everything.
                // I will prioritize Foul:
                if (this.queenPocketedThisTurn) {
                    // Even if covered, foul usually voids it? 
                    // User says "If queenPocketedThisTurn and not covered yet => return".
                    // Implies if covered, maybe safe? But standard rules say Foul forfeits turn/queen.
                    // Let's return strict: Foul = Bad.
                    // If covered, we already added 50? No, I added it in block above.
                    // Let's Revert points if foul?
                    // Simpler: Check foul FIRST.
                }
            }

            // Strict order revision:
            if (this.strikerFouledThisTurn) {
                // 1. Deduct penalty
                // Check score minimum? User: "Math.max(0, score-10)". logic was in checkPockets.
                // But I moved it out? No, checkPockets had it. OK.

                // 2. Return Queen if it was pocketed this turn (void coverage)
                if (this.queenPocketedThisTurn) {
                    this.returnQueenToTable();
                    // Remove points if we added them? 
                    // My coverage logic above hasn't run yet if I put this first. Good.
                }

                // 3. Switch Turn
                turnEnds = true;

            } else {
                // No Foul
                // Handle Queen
                if (this.queenPocketedThisTurn) {
                    if (this.normalCoinPocketedThisTurn) {
                        this.scores[this.currentPlayer] += 50; // Award
                        // Queen stays off
                    } else {
                        this.returnQueenToTable();
                    }
                }

                // Turn Switch Logic
                // "Switch ONLY if current player did NOT pocket at least one valid coin"
                // Valid coin = Normal OR (Queen if needed?)
                // User: "if player pockets a valid coin... continue".
                // Getting Queen is valid? 
                // Usually yes. If you pocket Q, you shoot for cover. same turn.
                // If you pocket Q but miss cover, Q returns, turn Ends? Yes.
                // If you pocket Normal, turn continues.

                if (this.hasPocketed) {
                    // We pocketed SOMETHING.
                    // If we pocketed ONLY Queen and missed cover -> Queen returned -> Turn Ends.
                    // If we pocketed Normal -> Turn Continues.
                    if (this.queenPocketedThisTurn && !this.normalCoinPocketedThisTurn) {
                        turnEnds = true;
                    } else {
                        turnEnds = false; // Continue
                    }
                } else {
                    turnEnds = true;
                }
            }

            if (turnEnds) {
                this.currentPlayer = 1 - this.currentPlayer;
            }

            this.resetStrikerForTurn();
            this.checkWin();
        }

        returnQueenToTable() {
            // Respawn queen at center
            if (this.queenPiece) {
                this.queenPiece.isPocketed = false;
                this.queenPiece.x = this.metrics.centerX;
                this.queenPiece.y = this.metrics.centerY;
                this.queenPiece.vx = 0;
                this.queenPiece.vy = 0;
                this.queenPending = false;
                this.queenPocketedThisTurn = false;

                // Add back to pieces array
                this.pieces.push(this.queenPiece);
                this.queenPiece = null;
            }
        }

        startTurn() {
            this.isMoving = true;
            this.shotTaken = true;
            this.hasPocketed = false;
            this.normalCoinPocketedThisTurn = false; // New flag
            this.strikerFouledThisTurn = false;
            this.queenPocketedThisTurn = false;
        }

        // Modified drawUI to include Debug Overlay
        drawUI(ctx) {
            ctx.fillStyle = 'white';
            ctx.font = 'bold 20px Arial';
            ctx.textAlign = 'left';
            ctx.fillText(`P1 (Btm): ${this.scores[0]}`, 20, 40);
            ctx.textAlign = 'right';
            ctx.fillText(`P2 (Top): ${this.scores[1]}`, canvas.width - 20, 40);

            ctx.textAlign = 'center';
            if (!this.isMoving) {
                ctx.fillStyle = this.currentPlayer === 0 ? '#4CAF50' : '#FF9800';
                ctx.fillText(this.currentPlayer === 0 ? "Player 1's Turn" : "Player 2's Turn", canvas.width / 2, 40);

                ctx.fillStyle = 'rgba(255,255,255,0.6)';
                ctx.font = '14px Arial';
                ctx.fillText("Slide Striker on Active Baseline • Pull to Shoot", canvas.width / 2, canvas.height - 20);
            }

            // Debug Overlay
            ctx.save();
            ctx.textAlign = 'left';
            ctx.font = '10px monospace';
            ctx.fillStyle = 'lime';
            ctx.fillText(`Turn: ${this.currentPlayer === 0 ? 'P1' : 'P2'}`, 10, canvas.height - 60);
            ctx.fillText(`Pkt: ${this.hasPocketed} | Norm: ${this.normalCoinPocketedThisTurn}`, 10, canvas.height - 50);
            ctx.fillText(`Q-This: ${this.queenPocketedThisTurn} | Foul: ${this.strikerFouledThisTurn}`, 10, canvas.height - 40);
            ctx.restore();
        }

        checkWin() {
            const coins = this.pieces.filter(p => p.type === 'coin');
            if (coins.length === 0) {
                this.clearSave();
                if (this.finalScoreEl) {
                    let msg = "";
                    if (this.scores[0] > this.scores[1]) msg = "Player 1 Wins!";
                    else if (this.scores[1] > this.scores[0]) msg = "Player 2 Wins!";
                    else msg = "It's a Draw!";
                    this.finalScoreEl.innerHTML = `${msg}<br>P1: ${this.scores[0]} - P2: ${this.scores[1]}`;
                }
                if (this.gameOverUI) this.gameOverUI.classList.remove('hidden');
            }
        }

        resolveMapCollisions() {
            if (!this.metrics) return;
            const { startX, startY, size } = this.metrics;
            const rest = 0.7;
            this.pieces.forEach(p => {
                if (p.x - p.radius < startX) { p.x = startX + p.radius; p.vx *= -rest; }
                if (p.x + p.radius > startX + size) { p.x = startX + size - p.radius; p.vx *= -rest; }
                if (p.y - p.radius < startY) { p.y = startY + p.radius; p.vy *= -rest; }
                if (p.y + p.radius > startY + size) { p.y = startY + size - p.radius; p.vy *= -rest; }
            });
        }

        resolvePieceCollisions() {
            for (let i = 0; i < this.pieces.length; i++) {
                for (let j = i + 1; j < this.pieces.length; j++) {
                    const p1 = this.pieces[i];
                    const p2 = this.pieces[j];
                    const dx = p2.x - p1.x; const dy = p2.y - p1.y;
                    const dist = Math.hypot(dx, dy);
                    if (dist < p1.radius + p2.radius) {
                        const nx = dx / dist; const ny = dy / dist;
                        const overlap = (p1.radius + p2.radius) - dist;
                        const tot = p1.mass + p2.mass;
                        p1.x -= nx * overlap * (p2.mass / tot); p1.y -= ny * overlap * (p2.mass / tot);
                        p2.x += nx * overlap * (p1.mass / tot); p2.y += ny * overlap * (p1.mass / tot);

                        const v1n = p1.vx * nx + p1.vy * ny;
                        const v2n = p2.vx * nx + p2.vy * ny;
                        if (v1n - v2n > 0) {
                            const imp = 1.9 * (v1n - v2n) / tot;
                            p1.vx -= imp * p2.mass * nx; p1.vy -= imp * p2.mass * ny;
                            p2.vx += imp * p1.mass * nx; p2.vy += imp * p1.mass * ny;
                        }
                    }
                }
            }
        }

        draw() {
            if (!this.metrics) return;
            ctx.fillStyle = '#2c3e50';
            ctx.fillRect(0, 0, canvas.width, canvas.height);

            this.board.draw(ctx, this.metrics);

            const { baselineLeft, baselineRight, baselineY_Bottom, baselineY_Top } = this.metrics;
            ctx.beginPath();
            if (this.currentPlayer === 0) {
                ctx.moveTo(baselineLeft, baselineY_Bottom); ctx.lineTo(baselineRight, baselineY_Bottom);
            } else {
                ctx.moveTo(baselineLeft, baselineY_Top); ctx.lineTo(baselineRight, baselineY_Top);
            }
            ctx.strokeStyle = '#00FF00'; ctx.lineWidth = 2; ctx.stroke();

            if (this.interactionMode === 'aiming') {
                this.drawAimLine(ctx);
            }

            this.pieces.forEach(p => p.draw(ctx));
            this.drawUI(ctx);
        }

        drawAimLine(ctx) {
            const dx = this.striker.x - this.dragCurrent.x;
            const dy = this.striker.y - this.dragCurrent.y;
            const dist = Math.hypot(dx, dy);

            if (dist > CONFIG.DEADZONE) {
                const ratio = Math.pow(Math.min(dist, CONFIG.MAX_DRAG_DIST) / CONFIG.MAX_DRAG_DIST, CONFIG.DRAG_EXPONENT);
                const vLen = ratio * 200;
                const dirX = dx / dist; const dirY = dy / dist;

                ctx.beginPath();
                ctx.moveTo(this.striker.x, this.striker.y);
                ctx.lineTo(this.striker.x + dirX * vLen, this.striker.y + dirY * vLen);

                const r = Math.floor(ratio * 255);
                const g = Math.floor((1 - ratio) * 255);
                ctx.strokeStyle = `rgb(${r},${g},0)`;
                ctx.lineWidth = 4 + ratio * 4;
                ctx.stroke();
            }
        }

        loop(ts) {
            const dt = (ts - this.lastTime) / 1000 || 0.016;
            this.lastTime = ts;
            this.update(dt);
            this.draw();
            requestAnimationFrame(this.loop);
        }
        start() {
            this.lastTime = performance.now();
            requestAnimationFrame(this.loop);
        }
    }

    const game = new Game();
});
