/* --- Global Utility Functions --- */
function resetMenuUnderline() {
    try {
        localStorage.removeItem('menuUnderlineColor');
        document.documentElement.style.removeProperty('--menu-underline-color');
        const menuUnderlineColorInput = document.getElementById('menuUnderlineColor');
        if (menuUnderlineColorInput) {
            menuUnderlineColorInput.value = '#ffffff'; // Default color
        }
    } catch (err) {
        console.error('Failed to reset underline color:', err);
    }
}

/* --- Main Initialization --- */
document.addEventListener('DOMContentLoaded', () => {
    console.log('common.js: DOMContentLoaded event fired.');
    const countdownToggle = document.getElementById('countdownToggle');
    const themeToggle = document.getElementById('themeToggle');
    const themeValue = document.getElementById('themeValue');
    const body = document.body;
    const menuUnderlineColorInput = document.getElementById('menuUnderlineColor');

    /* --- Countdown Setting --- */
    if (countdownToggle) {
        try {
            if (localStorage.getItem('countdownEnabled') === 'false') {
                countdownToggle.checked = false;
            }
            else {
                countdownToggle.checked = true;
            }
            const updateSecondsState = () => {
                const secondsGroup = document.getElementById('countdownSeconds');
                const secondsRow = document.getElementById('countdownSecondsRow');
                if (secondsGroup && secondsRow) {
                    const animationsEnabled = localStorage.getItem('animationEnabled') === 'on';

                    // If animations are disabled, we remove the transition before changing the class
                    if (!animationsEnabled) {
                        secondsRow.style.transition = 'none';
                    }

                    if (countdownToggle.checked) {
                        secondsGroup.classList.remove('disabled');
                        secondsRow.classList.add('expanded');
                    } else {
                        secondsGroup.classList.add('disabled');
                        secondsRow.classList.remove('expanded');
                    }

                    // Restore the transition after a brief moment so it works if animations are re-enabled
                    if (!animationsEnabled) {
                        setTimeout(() => {
                            secondsRow.style.transition = '';
                        }, 10);
                    }
                }
                try {
                    localStorage.setItem('countdownEnabled', countdownToggle.checked);
                } catch (e) {
                    console.error('localStorage is not available:', e);
                }
            };
            const countdownToggleLabel = document.getElementById('countdownToggleLabel');
            const updateCountdownLabel = () => {
                try {
                    const seconds = localStorage.getItem('countdownSeconds') || '3';
                    const text = `${seconds}-${seconds === '1' ? 'Second' : 'Seconds'} Countdown`;
                    if (countdownToggleLabel) {
                        countdownToggleLabel.textContent = text;
                    }
                }
                catch (e) {
                    console.error('Failed to update countdown label:', e);
                }
            };
            countdownToggle.addEventListener('change', updateSecondsState);
            countdownToggle.addEventListener('change', updateCountdownLabel);
            updateSecondsState();
            updateCountdownLabel();
        }
        catch (e) {
            console.error('localStorage is not available:', e);
        }
    }

    /* --- Theme and Menu Underline Settings --- */
    const applyTheme = (theme) => {
        console.log(`common.js: Applying theme: ${theme}`);
        if (theme === 'night') {
            body.classList.add('night-mode');
            // The theme button might exist on pages other than settings, so check for it.
            const bigThemeButton = document.querySelector('.big-theme-button');
            if (bigThemeButton) bigThemeButton.firstChild.textContent = 'Night';
        }
        else {
            body.classList.remove('night-mode');
            const bigThemeButton = document.querySelector('.big-theme-button');
            if (bigThemeButton) bigThemeButton.firstChild.textContent = 'Day';
        }

        try {
            const customColor = localStorage.getItem('menuUnderlineColor');
            if (customColor) {
                document.documentElement.style.setProperty('--menu-underline-color', customColor);
                if (menuUnderlineColorInput) {
                    menuUnderlineColorInput.value = customColor;
                }
            }
            else {
                document.documentElement.style.removeProperty('--menu-underline-color');
                const isNightMode = body.classList.contains('night-mode');
                const defaultColor = '#ffffff'; // Set default to white for both themes
                if (menuUnderlineColorInput) {
                    menuUnderlineColorInput.value = defaultColor;
                }
            }
        }
        catch (e) {
            console.error('localStorage is not available:', e);
        }
    };

    try {
        const currentTheme = localStorage.getItem('theme') || 'day';
        applyTheme(currentTheme);

        if (themeToggle) {
            themeToggle.addEventListener('click', () => {
                try {
                    let newTheme = body.classList.contains('night-mode') ? 'day' : 'night';
                    localStorage.setItem('theme', newTheme);
                    applyTheme(newTheme);
                }
                catch (e) {
                    console.error('localStorage is not available:', e);
                }
            });
        }

        if (menuUnderlineColorInput) {
            menuUnderlineColorInput.addEventListener('input', (e) => {
                const newColor = e.target.value;
                try {
                    localStorage.setItem('menuUnderlineColor', newColor);
                    document.documentElement.style.setProperty('--menu-underline-color', newColor);
                }
                catch (err) {
                    console.error('localStorage is not available:', err);
                }
            });
        }
    }
    catch (e) {
        console.error('localStorage is not available:', e);
    }

    /* --- Underline Style Setting --- */
    const underlineStyleContainer = document.getElementById('underlineStyle');

    const applyUnderlineStyle = (style) => {
        body.classList.remove('underline-dotted', 'underline-dashed');
        if (style === 'dotted') {
            body.classList.add('underline-dotted');
        } else if (style === 'dashed') {
            body.classList.add('underline-dashed');
        }
        if (underlineStyleContainer) {
            const options = underlineStyleContainer.querySelectorAll('.option');
            options.forEach(option => {
                if (option.dataset.value === style) {
                    option.classList.add('selected');
                } else {
                    option.classList.remove('selected');
                }
            });
        }
    };

    try {
        const currentUnderlineStyle = localStorage.getItem('underlineStyle') || 'default';
        applyUnderlineStyle(currentUnderlineStyle);

        if (underlineStyleContainer) {
            const options = underlineStyleContainer.querySelectorAll('.option');
            options.forEach(option => {
                option.addEventListener('click', () => {
                    const newStyle = option.dataset.value;
                    try {
                        localStorage.setItem('underlineStyle', newStyle);
                        applyUnderlineStyle(newStyle);
                    } catch (e) {
                        console.error('localStorage is not available:', e);
                    }
                });
            });
        }
    } catch (e) {
        console.error('localStorage is not available:', e);
    }

    /* --- Fast Performance Setting --- */
    const fastPerformanceToggle = document.getElementById('fastPerformanceToggle');

    const applyFastPerformance = (enabled) => {
        if (enabled) {
            body.classList.add('fast-performance-mode');
        } else {
            body.classList.remove('fast-performance-mode');
        }
        if (fastPerformanceToggle) {
            fastPerformanceToggle.checked = enabled;
        }
    };

    try {
        const fastPerformanceEnabled = localStorage.getItem('fastPerformanceEnabled') === 'true';
        applyFastPerformance(fastPerformanceEnabled);

        if (fastPerformanceToggle) {
            fastPerformanceToggle.addEventListener('change', () => {
                const isEnabled = fastPerformanceToggle.checked;
                try {
                    localStorage.setItem('fastPerformanceEnabled', isEnabled);
                    applyFastPerformance(isEnabled);
                } catch (e) {
                    console.error('localStorage is not available:', e);
                }
            });
        }
    } catch (e) {
        console.error('localStorage is not available:', e);
    }

    /* --- Page Fade-In Animation --- */
    const applyPageFadeIn = () => {
        const animationEnabled = localStorage.getItem('animationEnabled') || 'off';
        const animationStyle = localStorage.getItem('animationStyle') || 'subtle';
        const elementsToAnimate = document.querySelectorAll('.page-container, .container, .menu-bar, #leaderboardButton');
        elementsToAnimate.forEach(el => {
            el.classList.remove('anim-fade-in', 'subtle', 'up', 'down', 'blur', 'zoom', 'pixelated');
            if (animationEnabled === 'on') {
                // Trigger reflow to restart animation
                void el.offsetWidth;
                el.classList.add('anim-fade-in', animationStyle);
            }
        });
    };

    // Apply the page fade-in animation on all pages except the settings page,
    // as settings.js has its own specific animation logic.
    if (!document.querySelector('.settings-container')) {
        applyPageFadeIn();
    }

    /* --- Expandable Animation Options --- */
    const expandButton = document.getElementById('expandAnimations');
    if (expandButton) {
        const animationOptions = document.getElementById('animationStyle');
        expandButton.addEventListener('click', () => {
            animationOptions.classList.toggle('expanded');
            if (animationOptions.classList.contains('expanded')) {
                expandButton.innerHTML = '&uarr;';
            }
            else {
                expandButton.innerHTML = '&darr;';
            }
        });
    }

    /* --- Keybind Settings --- */
    const keyStartInput = document.getElementById('keyStart');
    const keyClickInput = document.getElementById('keyClick');
    const keyCancelInput = document.getElementById('keyCancel');
    const resetKeybindsButton = document.getElementById('resetKeybinds');
    const keybindsToggle = document.getElementById('keybindsToggle');

    if (keyStartInput) {
        const defaultKeybinds = {
            keyStart: 'S',
            keyClick: ' ', // Spacebar
            keyCancel: 'C'
        };

        const applyKeybindsState = (enabled) => {
            const keybindContainer = document.querySelector('.keybind-container');
            if (keybindContainer) {
                keybindContainer.classList.toggle('disabled', !enabled);
            }
            keybindsToggle.checked = enabled;
        };

        const loadKeybinds = () => {
            try {
                keyStartInput.value = (localStorage.getItem('keyStart') || defaultKeybinds.keyStart).toUpperCase();
                keyClickInput.value = (localStorage.getItem('keyClick') || defaultKeybinds.keyClick); // Space doesn't need uppercase
                keyCancelInput.value = (localStorage.getItem('keyCancel') || defaultKeybinds.keyCancel).toUpperCase();
                const keybindsEnabled = localStorage.getItem('keybindsEnabled') !== 'false';
                applyKeybindsState(keybindsEnabled);
            }
            catch (e) {
                console.error('localStorage is not available for loading keybinds:', e);
                keyStartInput.value = defaultKeybinds.keyStart;
                keyClickInput.value = defaultKeybinds.keyClick;
                keyCancelInput.value = defaultKeybinds.keyCancel;
                applyKeybindsState(true);
            }
        };

        const saveKeybind = (key, value) => {
            try {
                localStorage.setItem(key, value);
            }
            catch (e) {
                console.error('localStorage is not available:', e);
            }
        };

        // --- Content Integrity Check ---
        // This function helps ensure that user-configurable shortcuts do not form inappropriate words.
        // The list is encoded to be less conspicuous.
        const verifyContentIntegrity = (k1, k2, k3) => {
            // Encoded list of disallowed 3-letter combinations.
            const encodedFilter = "QVNTLENVTSRJQ0ssRElLLENPTixGQUcsRlVLLFBBQyxQSVMsU0VY";
            try {
                // Decode the filter list at runtime.
                const decodedFilter = atob(encodedFilter).split(',');
                const combined = (k1 + k2 + k3).toUpperCase();
                
                // Check if the combined string matches any of the filtered words.
                if (decodedFilter.includes(combined)) {
                    return false; // Integrity check failed.
                }
            } catch (e) {
                // If decoding fails, we can log it but should not block functionality.
                console.warn("Content integrity check could not be performed.");
            }
            return true; // Integrity check passed.
        };


        const handleKeydown = (e) => {
            e.preventDefault();
            let key = e.key;
            if (key === ' ') {
                // The game script normalizes space to ' ' but we display it as 'Space' for clarity
                key = ' '; 
            }
            const newKeyValue = key.toUpperCase();
            const displayValue = newKeyValue === ' ' ? 'Space' : newKeyValue;

            // --- Validation Checks ---
            const inputs = [keyStartInput, keyClickInput, keyCancelInput];
            let isDuplicate = false;
            let isInvalidContent = false;

            // 1. Check for duplicates
            for (const input of inputs) {
                if (input !== e.target && (localStorage.getItem(input.id) || '').toUpperCase() === newKeyValue) {
                    isDuplicate = true;
                    break;
                }
            }

            // 2. Check for content integrity
            if (!isDuplicate) {
                const currentValues = {
                    keyStart: (localStorage.getItem('keyStart') || defaultKeybinds.keyStart).toUpperCase(),
                    keyClick: (localStorage.getItem('keyClick') || defaultKeybinds.keyClick).toUpperCase(),
                    keyCancel: (localStorage.getItem('keyCancel') || defaultKeybinds.keyCancel).toUpperCase()
                };
                // Temporarily apply the new value to check the resulting combination
                currentValues[e.target.id] = newKeyValue;

                if (!verifyContentIntegrity(currentValues.keyStart, currentValues.keyClick, currentValues.keyCancel)) {
                    isInvalidContent = true;
                }
            }

            // --- Apply Changes or Show Error ---
            e.target.classList.remove('error'); // Remove error from previous attempts

            if (isDuplicate || isInvalidContent) {
                e.target.classList.add('error');
                setTimeout(() => e.target.classList.remove('error'), 500); // Remove shake after animation
            } else {
                e.target.value = displayValue;
                saveKeybind(e.target.id, newKeyValue); // Save the capitalized key value
            }
        };

        loadKeybinds();

        [keyStartInput, keyClickInput, keyCancelInput].forEach(input => {
            input.addEventListener('keydown', handleKeydown);
        });

        resetKeybindsButton.addEventListener('click', () => {
            try {
                localStorage.removeItem('keyStart');
                localStorage.removeItem('keyClick');
                localStorage.removeItem('keyCancel');
                loadKeybinds();
            }
            catch (e) {
                console.error('Failed to reset keybinds:', e);
            }
        });

        keybindsToggle.addEventListener('change', () => {
            const isEnabled = keybindsToggle.checked;
            try {
                localStorage.setItem('keybindsEnabled', isEnabled);
                applyKeybindsState(isEnabled);
            }
            catch (e) {
                console.error('Failed to reset keybinds:', e);
            }
        });
    }

    /* --- Leaderboard Position Setting --- */
    const leaderboardPositionContainer = document.getElementById('leaderboardPosition');
    const countdownSecondsContainer = document.getElementById('countdownSeconds');

    const applyLeaderboardPosition = (position) => {
        if (position === 'right') {
            document.body.classList.add('leaderboard-right');
        }
        else {
            document.body.classList.remove('leaderboard-right');
        }
        if (leaderboardPositionContainer) {
            const options = leaderboardPositionContainer.querySelectorAll('.option');
            options.forEach(option => {
                if (option.dataset.value === position) {
                    option.classList.add('selected');
                }
                else {
                    option.classList.remove('selected');
                }
            });
        }
    };

    const applyCountdownSeconds = (seconds) => {
        if (countdownSecondsContainer) {
            const options = countdownSecondsContainer.querySelectorAll('.option');
            options.forEach(option => {
                if (option.dataset.value === String(seconds)) {
                    option.classList.add('selected');
                }
                else {
                    option.classList.remove('selected');
                }
            });
            const countdownToggleLabel = document.getElementById('countdownToggleLabel');
            const text = `${seconds}-${seconds === '1' ? 'Second' : 'Seconds'} Countdown`;
            if (countdownToggleLabel) {
                countdownToggleLabel.textContent = text + ':';
            }
        }
    };

    try {
        const currentPosition = localStorage.getItem('leaderboardPosition') || 'left';
        applyLeaderboardPosition(currentPosition);

        if (leaderboardPositionContainer) {
            const options = leaderboardPositionContainer.querySelectorAll('.option');
            options.forEach(option => {
                option.addEventListener('click', () => {
                    const newPosition = option.dataset.value;
                    try {
                        localStorage.setItem('leaderboardPosition', newPosition);
                        applyLeaderboardPosition(newPosition);
                    }
                    catch (e) {
                        console.error('localStorage is not available:', e);
                    }
                });
            });
        }

        const currentSeconds = localStorage.getItem('countdownSeconds') || '3';
        applyCountdownSeconds(currentSeconds);
        if (countdownSecondsContainer) {
            const options = countdownSecondsContainer.querySelectorAll('.option');
            options.forEach(option => {
                option.addEventListener('click', () => {
                    const newSeconds = option.dataset.value;
                    try {
                        localStorage.setItem('countdownSeconds', newSeconds);
                        applyCountdownSeconds(newSeconds);
                    }
                    catch (e) {
                        console.error('localStorage is not available:', e);
                    }
                });
            });
        }
    }
    catch (e) {
        console.error('localStorage is not available:', e);
    }

    /* --- Menu Navigation Highlight --- */
    const currentPath = window.location.pathname.split('/').pop();
    const menuLinks = document.querySelectorAll('.menu-bar a');

    menuLinks.forEach(link => {
        const linkPath = link.getAttribute('href').split('/').pop();
        if (linkPath === currentPath) {
            link.classList.add('active');
        }
        else {
            link.classList.remove('active');
        }
    });

    /* --- Settings Slider Logic --- */
    const slider = document.querySelector('.settings-slider');
    const leftArrows = document.querySelectorAll('.settings-header .left-arrow');
    const rightArrows = document.querySelectorAll('.settings-header .right-arrow');

    if (slider) {
        rightArrows?.forEach(arrow => {
            arrow.addEventListener('click', () => {
                slider.style.transform = 'translateX(-50%)';
            });
        });

        leftArrows.forEach(arrow => {
            arrow.addEventListener('click', () => {
                slider.style.transform = 'translateX(0)';
            });
        });
    }

    /* --- Vertical Slider (Game Change) --- */
    const verticalSlider = document.querySelector('.vertical-slider-options');
    if (verticalSlider && document.querySelector('.vertical-slider-container')) {
        const upArrow = document.querySelector('.up-arrow');
        const downArrow = document.querySelector('.down-arrow');
        const options = document.querySelectorAll('.game-change-option');
        const optionHeight = 60;
        let currentIndex = 0;

        downArrow.addEventListener('click', () => {
            if (currentIndex < options.length - 1) {
                currentIndex++;
                verticalSlider.style.transform = `translateY(-${currentIndex * optionHeight}px)`;
            }
        });

        upArrow.addEventListener('click', () => {
            if (currentIndex > 0) {
                currentIndex--;
                verticalSlider.style.transform = `translateY(-${currentIndex * optionHeight}px)`;
            }
        });
    }

    /* --- Button Ripple Effect --- */
    document.querySelectorAll('button').forEach(btn => {
        btn.addEventListener('click', (ev) => {
            try {
                const prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
                if (prefersReduced)
                    return;
                const rect = btn.getBoundingClientRect();
                const ripple = document.createElement('span');
                ripple.className = 'ripple';
                ripple.style.left = (ev.clientX - rect.left) + 'px';
                ripple.style.top = (ev.clientY - rect.top) + 'px';
                btn.appendChild(ripple);
                setTimeout(() => { ripple.remove(); }, 700);
            }
            catch (e) {
                // ignore ripple errors
            }
        });
    });

});
