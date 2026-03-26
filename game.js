(function () {
    const canvas = document.getElementById('game-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const overlay = document.getElementById('game-overlay');
    const scoreEl = document.getElementById('game-score');
    const gameOverScreen = document.getElementById('game-over-screen');
    const restartBtn = document.getElementById('restart-btn');
    const closeBtn = document.querySelector('.close-game');
    const logoImg = document.querySelector('.logo img');
    const footerLogoImg = document.querySelector('.footer-logo img');

    let gameActive = false;
    let score = 0;
    let highScore = localStorage.getItem('mc_high_score') || 0;
    let animationId;
    let obstacles = [];
    let particles = [];
    let stars = [];
    let gameSpeed = 5;
    let frameCount = 0;
    let jumpPressed = false;

    // Canvas sizing
    function resizeCanvas() {
        canvas.width = Math.min(800, window.innerWidth - 60);
        canvas.height = 250;
    }
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    // Assets
    const playerImg = new Image();
    playerImg.src = 'mcdonalds-5.svg';

    class Star {
        constructor() {
            this.x = Math.random() * canvas.width;
            this.y = Math.random() * (canvas.height - 20);
            this.size = Math.random() * 2;
            this.speed = (Math.random() * 0.5 + 0.1) * gameSpeed;
        }
        update() {
            this.x -= this.speed;
            if (this.x < 0) this.x = canvas.width;
        }
        draw() {
            ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
            ctx.fillRect(this.x, this.y, this.size, this.size);
        }
    }
    const starCount = 50;
    for (let i = 0; i < starCount; i++) stars.push(new Star());

    class Particle {
        constructor(x, y, color) {
            this.x = x;
            this.y = y;
            this.vx = (Math.random() - 0.5) * 10;
            this.vy = (Math.random() - 0.5) * 10;
            this.size = Math.random() * 5 + 2;
            this.color = color;
            this.life = 1.0;
        }
        update() {
            this.x += this.vx;
            this.y += this.vy;
            this.vy += 0.2; // Gravity
            this.life -= 0.02;
        }
        draw() {
            ctx.globalAlpha = this.life;
            ctx.fillStyle = this.color;
            ctx.fillRect(this.x, this.y, this.size, this.size);
            ctx.globalAlpha = 1.0;
        }
    }

    class Player {
        constructor() {
            this.width = 45;
            this.height = 40;
            this.x = 50;
            this.y = canvas.height - this.height - 10;
            this.dy = 0;
            this.jumpForce = -13;
            this.gravity = 0.7;
            this.grounded = true;
            this.rotation = 0;
        }

        draw() {
            ctx.save();
            ctx.translate(this.x + this.width / 2, this.y + this.height / 2);
            ctx.rotate(this.rotation);
            ctx.drawImage(playerImg, -this.width / 2, -this.height / 2, this.width, this.height);
            ctx.restore();
        }

        jump() {
            if (this.grounded) {
                this.dy = this.jumpForce;
                this.grounded = false;
            }
        }

        update() {
            // Variable jump height: if button is not held, gravity is stronger
            let currentGravity = this.gravity;
            if (!this.grounded && !jumpPressed && this.dy < 0) {
                currentGravity *= 2.5;
            }

            if (!this.grounded) {
                this.dy += currentGravity;
                this.y += this.dy;
                this.rotation += 0.1 * (this.dy > 0 ? 1 : -1);
            } else {
                this.rotation = 0;
            }

            if (this.y + this.height >= canvas.height - 10) {
                this.y = canvas.height - this.height - 10;
                this.dy = 0;
                this.grounded = true;
            }

            this.draw();
        }
    }

    class Obstacle {
        constructor() {
            this.width = 25 + Math.random() * 15;
            this.height = 30 + Math.random() * 40;
            this.x = canvas.width;
            this.y = canvas.height - this.height - 10;
            this.color = '#DA291C';
            this.type = Math.random() > 0.4 ? 'fry' : 'box';
        }

        draw() {
            ctx.fillStyle = this.color;
            if (this.type === 'fry') {
                // Retro Fry Pack
                ctx.fillRect(this.x, this.y, this.width, this.height);
                ctx.fillStyle = '#FFC72C';
                // Fries sticking out (pixel look)
                for (let i = 0; i < this.width; i += 6) {
                    ctx.fillRect(this.x + i, this.y - 8, 4, 10);
                }
            } else {
                // Burger Box
                ctx.fillRect(this.x, this.y, this.width, this.height);
                ctx.fillStyle = '#FFF';
                ctx.fillRect(this.x + 2, this.y + 5, this.width - 4, 4);
            }
        }

        update() {
            this.x -= gameSpeed;
            this.draw();
        }
    }

    let player = new Player();

    function spawnObstacle() {
        const interval = Math.max(40, 90 - (gameSpeed * 2));
        if (frameCount % Math.floor(interval + Math.random() * 30) === 0) {
            obstacles.push(new Obstacle());
        }
    }

    function checkCollision(p, o) {
        // Precise collision (hitbox slightly smaller than visual)
        const px = p.x + 5;
        const py = p.y + 5;
        const pw = p.width - 10;
        const ph = p.height - 10;

        return (
            px < o.x + o.width &&
            px + pw > o.x &&
            py < o.y + o.height &&
            py + ph > o.y
        );
    }

    function createExplosion(x, y, color) {
        for (let i = 0; i < 15; i++) {
            particles.push(new Particle(x, y, color));
        }
    }

    function handleGameOver() {
        gameActive = false;
        createExplosion(player.x + player.width / 2, player.y + player.height / 2, '#FFC72C');
        createExplosion(player.x + player.width / 2, player.y + player.height / 2, '#DA291C');

        if (score > highScore) {
            highScore = score;
            localStorage.setItem('mc_high_score', highScore);
        }

        setTimeout(() => {
            gameOverScreen.style.display = 'block';
            gameOverScreen.querySelector('h2').innerText = `GAME OVER\nSCORE: ${score}\nBEST: ${highScore}`;
        }, 500);
    }

    function updateGame() {
        if (!gameActive && particles.length === 0) {
            animationId = null;
            return;
        }

        ctx.fillStyle = '#050505';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        stars.forEach(star => {
            star.update();
            star.draw();
        });

        // Draw ground (pixelated line)
        ctx.strokeStyle = '#222';
        ctx.setLineDash([5, 5]);
        ctx.beginPath();
        ctx.moveTo(0, canvas.height - 10);
        ctx.lineTo(canvas.width, canvas.height - 10);
        ctx.stroke();
        ctx.setLineDash([]);

        if (gameActive) {
            player.update();

            for (let i = obstacles.length - 1; i >= 0; i--) {
                const obstacle = obstacles[i];
                obstacle.update();

                if (checkCollision(player, obstacle)) {
                    handleGameOver();
                }

                if (obstacle.x + obstacle.width < 0) {
                    obstacles.splice(i, 1);
                    score++;
                    scoreEl.innerText = score.toString().padStart(5, '0');
                    if (score % 5 === 0 && gameSpeed < 8) gameSpeed += 0.15;
                }
            }
            spawnObstacle();
            frameCount++;
        }

        for (let i = particles.length - 1; i >= 0; i--) {
            particles[i].update();
            particles[i].draw();
            if (particles[i].life <= 0) particles.splice(i, 1);
        }

        animationId = requestAnimationFrame(updateGame);
    }

    function startGame() {
        if (animationId) cancelAnimationFrame(animationId);
        animationId = null;

        gameActive = true;
        score = 0;
        gameSpeed = 4.0;
        frameCount = 0;
        obstacles = [];
        particles = [];
        player = new Player();
        scoreEl.innerText = '00000';
        gameOverScreen.style.display = 'none';
        updateGame();
    }

    // Event Listeners
    window.addEventListener('keydown', (e) => {
        if (e.code === 'Space' || e.code === 'ArrowUp') {
            jumpPressed = true;
            if (gameActive) {
                player.jump();
                e.preventDefault();
            } else if (overlay.classList.contains('active') && gameOverScreen.style.display === 'block') {
                startGame();
            }
        }
    });

    window.addEventListener('keyup', (e) => {
        if (e.code === 'Space' || e.code === 'ArrowUp') {
            jumpPressed = false;
        }
    });

    [logoImg, footerLogoImg].forEach(img => {
        if (img) {
            img.addEventListener('dblclick', () => {
                overlay.classList.add('active');
                startGame();
            });
            img.title = '¡Doble clic para ARCADE MODE!';
        }
    });

    closeBtn.addEventListener('click', () => {
        overlay.classList.remove('active');
        gameActive = false;
        cancelAnimationFrame(animationId);
        animationId = null;
    });

    restartBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        startGame();
    });

})();
