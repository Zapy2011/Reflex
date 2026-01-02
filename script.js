console.log('script.js: Script loaded and executing.'); // At the very top of the file

/* --- DOM Elements --- */
const box = document.getElementById('box');
const result = document.getElementById('result');
const startButton = document.getElementById('startButton');
const confettiContainer = document.getElementById('confetti-container');

/* --- Leaderboard Elements --- */
const leaderboardButton = document.getElementById('leaderboardButton');
const leaderboardPanel = document.getElementById('leaderboardPanel');
const closeModalButton = leaderboardPanel.querySelector('.close-button');
const scoreList = document.getElementById('scoreList');
const averageScore = document.getElementById('averageScore');
const gameTitle = document.querySelector('.container h1');
const gameDescription = document.querySelector('.container p:not(#result)');

/* --- State Variables --- */
let startTime;
let timeoutId;
let countdownInterval;
let fadeTimeoutId;
let clickLocked = false; // Prevent multiple clicks/spam during a round
let trackingInterval;
let gameLoopFrame;
let isHovering = false;
let hoverStartTime = 0;
let totalHoverTime = 0;
let scoreClickResetHandler = null;
let cleanupRecoil = null;

const currentGamemode = localStorage.getItem('selectedGamemode') || 'reaction';

/* --- Utility Functions --- */
function createConfetti() {
    const confettiCount = 20;
    const colors = ['#ff0a54', '#ff8c00', '#ffc300', '#4caf50', '#00b4d8'];
    for (let i = 0; i < confettiCount; i++) {
        const confetti = document.createElement('div');
        confetti.classList.add('confetti');
        confetti.style.left = `${Math.random() * 100}vw`;
        confetti.style.top = `${Math.random() * -10}vh`;
        confetti.style.backgroundColor = colors[Math.floor(Math.random() * colors.length)];
        confetti.style.animationDelay = `${Math.random() * 2}s`;
        confettiContainer.appendChild(confetti);
        setTimeout(() => {
            confetti.remove();
        }, 5000);
    }
}

function saveScore(scoreValue) {
    console.log('script.js: saveScore() called.');
    try {
        const storageKey = `${currentGamemode}Scores`;
        let scores = JSON.parse(localStorage.getItem(storageKey)) || [];
        
        // Determine if this is a high score based on the mode
        let isHighScore = false;
        if (currentGamemode === 'reaction') {
            const best = scores.length > 0 ? Math.min(...scores) : Infinity;
            if (scoreValue < best) isHighScore = true;
        } else {
            // For tracking/recoil, higher score (percentage) is better
            const best = scores.length > 0 ? Math.max(...scores) : -1;
            if (scoreValue > best) isHighScore = true;
        }

        if (isHighScore) createConfetti();

        scores.unshift(scoreValue); // Add new score to the top
        if (scores.length > 5) {
            scores.pop(); // Remove the oldest score from the end
        }
        localStorage.setItem(storageKey, JSON.stringify(scores));
    } catch (e) {
        console.error('localStorage is not available:', e);
    }
}

function displayLeaderboard() {
    console.log('script.js: displayLeaderboard() called.');
    try {
        const animationEnabled = localStorage.getItem('animationEnabled') || 'off';
        const animationStyle = localStorage.getItem('animationStyle') || 'subtle';
        if (animationEnabled === 'on') {
            leaderboardPanel.classList.add('anim-fade-in', animationStyle);
        }

        const storageKey = `${currentGamemode}Scores`;
        let scores = JSON.parse(localStorage.getItem(storageKey)) || [];
        scoreList.innerHTML = ''; // Clear previous list

        if (scores.length === 0) {
            scoreList.innerHTML = '<li>No scores yet!</li>';
            averageScore.textContent = 'N/A';
        } else {
            let total = 0;
            // Sort based on mode
            const isReaction = currentGamemode === 'reaction';
            const bestScore = isReaction ? Math.min(...scores) : Math.max(...scores);
            
            // Sort: Ascending for reaction, Descending for others
            scores.sort((a, b) => isReaction ? a - b : b - a);

            scores.forEach((score, index) => {
                const li = document.createElement('li');
                const unit = isReaction ? 'ms' : '%';
                li.textContent = `${score}${unit}`;
                if (score === bestScore) {
                    li.textContent += ' (Best)';
                    li.classList.add('high-score');
                }

                const animationEnabled = localStorage.getItem('animationEnabled') || 'off';
                if (animationEnabled === 'on') {
                    let animationStyle = localStorage.getItem('animationStyle') || 'subtle';
                    if (index % 2 === 1) { // Every other element
                        animationStyle = 'zoom';
                    }
                    li.classList.add('anim-fade-in', animationStyle);
                    li.style.animationDelay = `${index * 100}ms`;
                }

                scoreList.appendChild(li);
                total += score;
            });
            const avg = total / scores.length;
            averageScore.textContent = `${avg.toFixed(2)}${isReaction ? 'ms' : '%'}`;
        }
    } catch (e) {
        console.error('localStorage is not available:', e);
        scoreList.innerHTML = '<li>Could not load scores.</li>';
        averageScore.textContent = 'N/A';
    }
    leaderboardButton.style.display = 'none'; // Hide button
    leaderboardPanel.classList.add('leaderboard-panel-show'); // Show panel
}

/* --- Gamemode Initialization --- */
function initGamemode() {
    // Reset box classes
    box.classList.remove('tracking-mode', 'recoil-mode');
    
    if (currentGamemode === 'tracking') {
        gameTitle.textContent = 'Tracking Test';
        gameDescription.textContent = 'Keep your cursor on the moving target for 10 seconds!';
        box.classList.add('tracking-mode');
    } else if (currentGamemode === 'recoil') {
        gameTitle.textContent = 'Recoil Control';
        gameDescription.textContent = 'Counteract the recoil pattern! Keep the cursor on the target.';
        box.classList.add('tracking-mode');
    } else {
        gameTitle.textContent = 'Reaction Time Test';
        gameDescription.textContent = 'Click the box when it turns green!';
    }
}

// Initialize on load
initGamemode();

/* --- Game Logic Functions --- */

function startTrackingGame(mode = 'tracking') {
    result.textContent = 'Get Ready...';
    box.style.backgroundColor = 'var(--box-bg-day)';
    
    // Reset tracking vars
    totalHoverTime = 0;
    // Check if mouse is already over the box when the round starts
    if (box.matches(':hover')) {
        isHovering = true;
        hoverStartTime = Date.now();
    } else {
        isHovering = false;
    }
    
    // Setup Box Position
    const container = document.querySelector('.container');
    // Ensure box is visible
    box.style.opacity = '1';
    
    // Movement Logic
    let posX = container.clientWidth / 2;
    let posY = container.clientHeight / 2;
    let velX = (Math.random() - 0.5) * 8; // Random speed
    let velY = (Math.random() - 0.5) * 8;
    
    // Recoil State
    let isFiring = false;
    let recoilX = 0;
    let recoilY = 0;
    let mouseStartX = 0;
    let mouseStartY = 0;
    let currentMouseX = 0;
    let currentMouseY = 0;
    let lastFrameTime = Date.now();

    if (mode === 'recoil') {
        // Setup Recoil Target
        let recoilTarget = document.getElementById('recoilTarget');
        if (recoilTarget) {
            recoilTarget.style.display = 'block';
        } else {
            recoilTarget = document.createElement('div');
            recoilTarget.id = 'recoilTarget';
            container.appendChild(recoilTarget);
            
            // Ensure container is positioned so absolute child centers correctly
            if (getComputedStyle(container).position === 'static') {
                container.style.position = 'relative';
            }

            Object.assign(recoilTarget.style, {
                position: 'absolute',
                width: '150px',
                height: '150px',
                borderRadius: '50%',
                border: '4px solid #ffffff',
                backgroundColor: 'rgba(200, 200, 200, 0.2)',
                boxShadow: '0 0 15px rgba(255, 255, 255, 0.3)',
                left: '50%',
                top: '50%',
                transform: 'translate(-50%, -50%)',
                pointerEvents: 'none',
                zIndex: '1'
            });
        }
        
        // Ensure box is on top
        box.style.zIndex = '2';

        // Setup Recoil Listeners
        const onMouseDown = (e) => {
            if (e.target !== box && e.target !== recoilTarget) return;
            isFiring = true;
            mouseStartX = e.clientX;
            mouseStartY = e.clientY;
            currentMouseX = e.clientX;
            currentMouseY = e.clientY;
            box.classList.add('box-explode'); // Visual feedback
        };
        
        const onMouseMove = (e) => {
            if (!isFiring) return;
            currentMouseX = e.clientX;
            currentMouseY = e.clientY;
        };
        
        const onMouseUp = () => {
            isFiring = false;
            box.classList.remove('box-explode');
            recoilX = 0;
            recoilY = 0;
        };

        document.addEventListener('mousedown', onMouseDown);
        window.addEventListener('mousemove', onMouseMove);
        window.addEventListener('mouseup', onMouseUp);

        cleanupRecoil = () => {
            document.removeEventListener('mousedown', onMouseDown);
            window.removeEventListener('mousemove', onMouseMove);
            window.removeEventListener('mouseup', onMouseUp);
            const target = document.getElementById('recoilTarget');
            if (target) {
                target.style.display = 'none';
            }
            cleanupRecoil = null;
        };
    }

    const gameDuration = 10000; // 10 seconds
    const startTime = Date.now();

    result.textContent = 'Track!';

    function update() {
        const now = Date.now();
        const deltaTime = now - lastFrameTime;
        lastFrameTime = now;

        if (now - startTime > gameDuration) {
            endTrackingGame(gameDuration);
            return;
        }

        // Update Position
        if (mode === 'tracking') {
            posX += velX;
            posY += velY;

            // Bounce off walls
            const boxHalfSize = box.offsetWidth / 2;
            
            if (posX <= boxHalfSize) {
                posX = boxHalfSize;
                velX *= -1;
            } else if (posX >= container.clientWidth - boxHalfSize) {
                posX = container.clientWidth - boxHalfSize;
                velX *= -1;
            }

            if (posY <= boxHalfSize) {
                posY = boxHalfSize;
                velY *= -1;
            } else if (posY >= container.clientHeight - boxHalfSize) {
                posY = container.clientHeight - boxHalfSize;
                velY *= -1;
            }
        } else if (mode === 'recoil') {
            if (isFiring) {
                // Recoil Logic: Moves up and shakes
                recoilY -= 0.15 * deltaTime; 
                recoilX = (Math.random() - 0.5) * 15; // Shake

                // Box Position = Center + Recoil + UserCorrection
                const userDeltaX = currentMouseX - mouseStartX;
                const userDeltaY = currentMouseY - mouseStartY;

                posX = (container.clientWidth / 2) + recoilX + userDeltaX;
                posY = (container.clientHeight / 2) + recoilY + userDeltaY;

                // Scoring: Check if box is inside target (Center)
                const dist = Math.sqrt(Math.pow(posX - container.clientWidth/2, 2) + Math.pow(posY - container.clientHeight/2, 2));
                
                if (dist < 75) { // Threshold matches 150px diameter
                    totalHoverTime += deltaTime;
                }
            } else {
                // Reset to center if not firing
                posX = container.clientWidth / 2;
                posY = container.clientHeight / 2;
            }
        }

        box.style.left = `${posX}px`;
        box.style.top = `${posY}px`;

        // Track Score
        if (isHovering) {
            // We add time in small chunks or calculate at end?
            // Better to calculate delta per frame if hovering
            // But simpler: update totalHoverTime on mouse leave/end
        }

        gameLoopFrame = requestAnimationFrame(update);
    }

    update();
}

function endTrackingGame(duration) {
    document.body.classList.remove('tracking-round-active');
    document.body.classList.add('score-blur-active', 'score-showing'); // Add score-showing to fix container transform

    cancelAnimationFrame(gameLoopFrame);
    
    // Add any remaining hover time
    if (isHovering && currentGamemode !== 'recoil') {
        totalHoverTime += (Date.now() - hoverStartTime);
        isHovering = false;
    }

    const percentage = parseFloat(Math.min(100, (totalHoverTime / duration) * 100).toFixed(1));
    
    // Visuals: Apply the pixelated score class
    result.textContent = '0.0%';
    result.classList.add('tracking-score-result', 'score-pop-in');
    
    // Smooth Count-up Animation
    let startTimestamp = null;
    const animDuration = 1500;
    const step = (timestamp) => {
        if (!startTimestamp) startTimestamp = timestamp;
        const progress = Math.min((timestamp - startTimestamp) / animDuration, 1);
        const easeProgress = 1 - Math.pow(1 - progress, 3); // Cubic ease out
        const currentVal = (percentage * easeProgress).toFixed(1);
        result.textContent = `${currentVal}%`;
        if (progress < 1) {
            gameLoopFrame = window.requestAnimationFrame(step);
        } else {
            // Animation finished: Zoom to top and unblur
            fadeTimeoutId = setTimeout(() => {
                // Remove animation class first to unlock properties
                result.classList.remove('score-pop-in');
                // Force reflow to ensure the browser registers the state change
                void result.offsetWidth;
                result.classList.add('score-moved-top');
                document.body.classList.remove('score-blur-active');
            }, 500);
        }
    };
    gameLoopFrame = window.requestAnimationFrame(step);

    saveScore(percentage);

    // Reset box position so it looks clean when blur is removed
    if (cleanupRecoil) cleanupRecoil();

    if (currentGamemode !== 'reaction') {
        box.style.left = '50%';
        box.style.top = '50%';
        box.style.zIndex = ''; // Reset z-index
    }
    
    resetGameUI();

    // Enable click-to-reset: Allow user to click anywhere to go back to start
    setTimeout(() => {
        scoreClickResetHandler = () => {
            resetGame();
            result.textContent = '';
            scoreClickResetHandler = null;
        };
        document.addEventListener('click', scoreClickResetHandler, { once: true });
    }, 500);
}

function startGame() {
    console.log('script.js: startGame() called.');
    if (scoreClickResetHandler) {
        document.removeEventListener('click', scoreClickResetHandler);
        scoreClickResetHandler = null;
    }
    clearTimeout(timeoutId);
    clearInterval(countdownInterval);
    countdownInterval = null;
    clearTimeout(fadeTimeoutId);
    cancelAnimationFrame(gameLoopFrame);

    if (cleanupRecoil) cleanupRecoil();

    result.classList.remove('fade-out');
    result.classList.remove('show-result'); // Ensure previous animation class is removed
    result.classList.remove('tracking-score-result', 'score-pop-in', 'score-moved-top'); // Remove tracking score classes
    document.body.classList.remove('score-blur-active');
    document.body.classList.remove('score-showing');

    // Visual cleanup
    document.querySelector('.container').classList.add('game-active');
    gameTitle.style.opacity = '0';
    gameDescription.style.opacity = '0';

    if (currentGamemode === 'tracking' || currentGamemode === 'recoil') {
        document.body.classList.add('tracking-round-active');
    }

    // Reset animation classes without wiping gamemode classes
    box.classList.remove('box-snap', 'box-explode', 'box-calm', 'ready', 'box-sparkles');
    box.classList.add('waiting'); // Add waiting class for pulse animation
    
    result.textContent = '';
    startButton.textContent = 'Cancel';
    clickLocked = false; // allow first click in this round

    // Reset box position for tracking/recoil
    if (currentGamemode !== 'reaction') {
        box.style.left = '50%';
        box.style.top = '50%';
    }

    let countdownEnabled = true;
    try {
        countdownEnabled = localStorage.getItem('countdownEnabled') !== 'false';
    } catch (e) {
        console.error('localStorage is not available:', e);
    }

    const startReactionDelay = () => {
        console.log('script.js: startRandomDelay() called.');
        result.textContent = 'Wait for green...';
        const randomTime = Math.random() * 3000 + 1000;

        timeoutId = setTimeout(() => {
            console.log('script.js: Box ready.');
            box.classList.remove('waiting'); // Remove pulse animation
            // reset any animation classes
            box.classList.remove('box-snap', 'box-explode', 'box-calm');

            // capture start time immediately before any heavy animation to avoid input lag
            startTime = Date.now();
            // Lock is false here so the first valid click will be processed. Clear any previous lock.
            clickLocked = false;

            // Respect reduced-motion preference: avoid heavy visual effects if requested
            const prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
            if (prefersReduced) {
                box.classList.add('ready');
                result.textContent = 'Click!';
            } else {
                // Defer adding heavy animation classes until the next frame to prevent layout jank
                requestAnimationFrame(() => {
                    box.classList.add('ready', 'box-sparkles');
                    result.textContent = 'Click!';
                    // remove sparkles after a short duration so they can re-trigger later
                    setTimeout(() => { if (box) box.classList.remove('box-sparkles'); }, 900);
                });
            }
        }, randomTime);
    };

    const onCountdownFinish = () => {
        if (currentGamemode === 'reaction') {
            startReactionDelay();
        } else if (currentGamemode === 'tracking') {
            startTrackingGame('tracking');
        } else if (currentGamemode === 'recoil') {
            startTrackingGame('recoil');
        }
    };

    if (countdownEnabled) {
        console.log('script.js: Countdown enabled.');
        // Read saved countdown seconds (from Settings). Default to 3 if not set or invalid.
        let savedSeconds = null;
        try {
            savedSeconds = localStorage.getItem('countdownSeconds');
        } catch (e) {
            console.error('localStorage is not available:', e);
        }
        let countdown = 3;
        if (savedSeconds) {
            const parsed = parseInt(savedSeconds, 10);
            if (!Number.isNaN(parsed) && parsed > 0) countdown = parsed;
        }
        result.textContent = countdown;

        countdownInterval = setInterval(() => {
            countdown--;
            if (countdown > 0) {
                result.textContent = countdown;
            } else {
                clearInterval(countdownInterval);
                onCountdownFinish();
            }
        }, 1000);
    } else {
        console.log('script.js: Countdown disabled.');
        onCountdownFinish();
    }

}

function resetGame() {
    console.log('script.js: resetGame() called.');
    document.body.classList.remove('tracking-round-active');
    document.body.classList.remove('score-blur-active');
    document.body.classList.remove('score-showing');
    
    document.querySelector('.container').classList.remove('game-active');
    gameTitle.style.opacity = '1';
    gameDescription.style.opacity = '1';

    resetGameUI(); // Use the helper to restore correct classes
    
    startButton.disabled = false;
    clickLocked = false;
    clearTimeout(timeoutId);
    clearInterval(countdownInterval);
    countdownInterval = null;
    clearTimeout(fadeTimeoutId);
    result.classList.remove('fade-out');
    result.classList.remove('show-result'); // Ensure animation class is removed
    result.classList.remove('tracking-score-result', 'score-pop-in', 'score-moved-top'); // Remove tracking score classes
    cancelAnimationFrame(gameLoopFrame);
    
    if (cleanupRecoil) cleanupRecoil();

    // Reset box styles for tracking
    if (currentGamemode !== 'reaction') {
        box.style.left = '50%';
        box.style.top = '50%';
        box.style.zIndex = ''; // Reset z-index
    }
}

function resetGameUI() {
    startButton.textContent = 'Start';
    box.classList.remove('waiting');
    // Remove animation classes
    box.classList.remove('box-snap', 'box-explode', 'box-calm', 'ready', 'box-sparkles');
    
    // Ensure the correct gamemode class is applied
    if (currentGamemode === 'recoil') {
        box.classList.add('tracking-mode');
    } else if (currentGamemode !== 'reaction') {
        box.classList.add(`${currentGamemode}-mode`);
    }
}


/* --- Event Listeners --- */

// Listener for the main game area (the document)
// This is for catching reaction time clicks or "too early" clicks.
document.addEventListener('click', () => {
    if (currentGamemode !== 'reaction') return; // Only for reaction mode
    console.log('script.js: Document clicked.');
    // If the leaderboard panel is open, clicks on the document should not trigger game logic
    if (leaderboardPanel.classList.contains('leaderboard-panel-show')) {
        console.log('script.js: Leaderboard panel is open, ignoring document click.');
        return;
    }

    // If clicks are locked (after the first valid click), ignore further clicks until reset
    if (clickLocked) {
        console.log('script.js: Click ignored due to clickLocked flag.');
        return;
    }

    if (box.classList.contains('ready')) {
        console.log('script.js: Box is ready, calculating reaction time.');
        // prevent further clicks from registering
        clickLocked = true;
        const endTime = new Date().getTime();
        const reactionTime = endTime - startTime;

        result.textContent = `Your reaction time is ${reactionTime}ms`;
        saveScore(reactionTime);

        result.classList.add('show-result'); // Add animation class
        // success animations: explode briefly
        try {
            box.classList.add('box-explode');
            // remove explode class after animation
            setTimeout(() => { box.classList.remove('box-explode'); }, 700);
        } catch (e) {
            console.error('animation error:', e);
        }
        resetGame();
    } else if (box.className === 'waiting') {
        console.log('script.js: Clicked too early.');
        clearTimeout(timeoutId);
        clearInterval(countdownInterval);
        countdownInterval = null;
        clearTimeout(fadeTimeoutId);
        result.classList.remove('fade-out');
        result.textContent = 'You clicked too early!';
        result.classList.add('show-result'); // Add animation class
        // too-early snap animation
        try {
            box.classList.add('box-snap');
            setTimeout(() => { box.classList.remove('box-snap'); }, 600);
        } catch (e) {
            console.error('animation error:', e);
        }
        // lock clicks briefly to avoid spamming the too-early path
        clickLocked = true;
        setTimeout(() => { clickLocked = false; }, 700);
        resetGame();
    }
});

// Listeners for Tracking/Recoil
box.addEventListener('mouseenter', () => {
    if (currentGamemode === 'reaction') return;
    if (startButton.textContent === 'Cancel') { // Game is running
        isHovering = true;
        hoverStartTime = Date.now();
    }
});

box.addEventListener('mouseleave', () => {
    if (currentGamemode === 'reaction') return;
    if (isHovering) {
        totalHoverTime += (Date.now() - hoverStartTime);
        isHovering = false;
    }
});

// Listener for the Start/Cancel button
startButton.addEventListener('click', (event) => {
    console.log('script.js: Start/Cancel button clicked.');
    event.stopPropagation(); // Prevents the document click listener from firing
    if (startButton.textContent === 'Start') {
        startGame();
    } else if (startButton.textContent === 'Cancel') {
        resetGame();
        result.textContent = 'Cancelled';
        fadeTimeoutId = setTimeout(() => {
            result.classList.add('fade-out');
            setTimeout(() => {
                result.textContent = '';
                result.classList.remove('fade-out');
            }, 2000);
        }, 1500);
        try {
            box.classList.add('box-calm');
            setTimeout(() => { box.classList.remove('box-calm'); }, 900);
        } catch (e) {
            console.error('animation error:', e);
        }
    }
});

// Listeners for the Leaderboard
leaderboardButton.addEventListener('click', (event) => {
    console.log('script.js: Leaderboard button clicked.');
    event.stopPropagation(); // Prevents the document click listener from firing
    displayLeaderboard();
});

closeModalButton.addEventListener('click', (event) => {
    console.log('script.js: Close modal button clicked.');
    event.stopPropagation(); // Prevents the document click listener from firing
    leaderboardPanel.classList.remove('leaderboard-panel-show'); // Hide panel
    leaderboardButton.style.display = 'flex'; // Show button
    const animationStyle = localStorage.getItem('animationStyle') || 'subtle';
    leaderboardPanel.classList.remove('anim-fade-in', animationStyle);
});

// Prevent clicks inside the panel from triggering the document listener
leaderboardPanel.addEventListener('click', (event) => {
    console.log('script.js: Leaderboard panel clicked.');
    event.stopPropagation();
});

// Keyboard Controls for Game Page
document.addEventListener('keydown', (event) => {
    console.log(`script.js: Keydown event: ${event.key}`);

    let customKeyStart = localStorage.getItem('keyStart') || 'S';
    let customKeyClick = localStorage.getItem('keyClick') || ' '; // Spacebar
    let customKeyCancel = localStorage.getItem('keyCancel') || 'C';

    // Normalize keys for comparison (e.g., ' ' for Spacebar, uppercase for letters)
    const normalizeKey = (key) => {
        if (key === ' ') return ' ';
        return key.toUpperCase();
    };

    const pressedKey = normalizeKey(event.key);
    const normalizedCustomKeyStart = normalizeKey(customKeyStart);
    const normalizedCustomKeyClick = normalizeKey(customKeyClick);
    const normalizedCustomKeyCancel = normalizeKey(customKeyCancel);

    // Prevent default actions for keys that will be handled
    if ([normalizedCustomKeyStart, normalizedCustomKeyClick, normalizedCustomKeyCancel, 'L'].includes(pressedKey)) {
        event.preventDefault();
    }

    // If leaderboard panel is open, only allow 'L' to close it
    if (leaderboardPanel.classList.contains('leaderboard-panel-show')) {
        if (pressedKey === 'L') {
            leaderboardPanel.classList.remove('leaderboard-panel-show');
            leaderboardButton.style.display = 'flex';
        }
        return; // Ignore other key presses when panel is open
    }

    // Handle game controls
    if (pressedKey === normalizedCustomKeyClick) {
        // Stop key (Spacebar by default) - acts as the reaction click
        // Simulate a click on the document for reaction time
        // This will trigger the existing document.addEventListener('click') logic
        document.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    } else if (pressedKey === normalizedCustomKeyStart) {
        // Start key (S by default)
        if (startButton.textContent === 'Start') {
            startGame();
        }
    } else if (pressedKey === normalizedCustomKeyCancel) {
        // Cancel key (C by default)
        if (startButton.textContent === 'Cancel') {
            resetGame();
            result.textContent = 'Cancelled';
            fadeTimeoutId = setTimeout(() => {
                result.classList.add('fade-out');
                setTimeout(() => {
                    result.textContent = '';
                    result.classList.remove('fade-out');
                }, 2000);
            }, 1500);
        }
    } else if (pressedKey === 'L') {
        // 'L' key to open Leaderboard
        displayLeaderboard();
    }
});