/**
 * Handles logic for the animation settings, including toggling,
 * style selection, and UI updates.
 */
function setupAnimationSettings() {
    const toggleButton = document.getElementById('animationToggle');
    const toggleValue = document.getElementById('animationToggleValue');
    const optionsContainer = document.getElementById('animationOptionsContainer');
    const styleContainer = document.getElementById('animationStyle');
    const animationOptions = styleContainer ? Array.from(styleContainer.querySelectorAll('.option')).map(opt => opt.dataset.value) : [];
    const styleLabel = document.getElementById('animationStyleLabel');

    if (!toggleButton || !styleContainer || !styleLabel) return;

    /**
     * Updates all UI elements related to the animation setting based on localStorage.
     */
    const updateAnimationDisplay = () => {
        const isEnabled = localStorage.getItem('animationEnabled') === 'on';
        const currentStyle = localStorage.getItem('animationStyle') || 'subtle';

        if (toggleValue) toggleValue.textContent = isEnabled ? 'On' : 'Off';
        if (optionsContainer) optionsContainer.style.display = isEnabled ? 'flex' : 'none';

        if (isEnabled) {
            let styleText = currentStyle.charAt(0).toUpperCase() + currentStyle.slice(1);
            styleLabel.textContent = `Fade-in Animation: ${styleText}`;
        } else {
            styleLabel.textContent = 'Fade-in Animation: Off';
        }

        const options = styleContainer.querySelectorAll('.option');
        options.forEach(option => {
            const isSelected = option.dataset.value === currentStyle;
            option.classList.toggle('selected', isSelected);
        });
    };

    toggleButton.addEventListener('click', () => {
        const isCurrentlyEnabled = localStorage.getItem('animationEnabled') === 'on';
        localStorage.setItem('animationEnabled', isCurrentlyEnabled ? 'off' : 'on');
        updateAnimationDisplay();
    });

    styleContainer.addEventListener('click', (e) => {
        if (e.target.classList.contains('option')) {
            const newStyle = e.target.dataset.value;
            const currentStyle = localStorage.getItem('animationStyle') || 'subtle';

            if (newStyle === currentStyle) return;

            localStorage.setItem('animationStyle', newStyle);
            updateAnimationDisplay();

            // Preview the new animation style
            const settingsContainer = document.querySelector('.settings-container');
            if (settingsContainer) {
                // Remove all possible animation style classes before adding the new one
                settingsContainer.classList.remove(...animationOptions);
                settingsContainer.classList.remove('anim-fade-in');
                void settingsContainer.offsetWidth; // Force reflow to restart animation
                settingsContainer.classList.add('anim-fade-in', newStyle);
            }
        }
    });

    // Initial setup on page load
    updateAnimationDisplay();
}

/**
 * Handles the expand/collapse functionality for all dropdowns on the page.
 */
function setupDropdowns() {
    const dropdowns = document.querySelectorAll('.setting-item.dropdown');
    dropdowns.forEach(dropdown => {
        const header = dropdown.querySelector('.setting-item-header');
        const content = dropdown.querySelector('.dropdown-content');
        // The expand button is inside a nested div, so we query the dropdown for it.
        const expandBtn = dropdown.querySelector('.expand-btn');

        // The header title is the label text part of the header.
        const headerTitle = header ? header.querySelector('.setting-item-header-title') : null;
        
        if (!header || !content || !expandBtn || !headerTitle) return;

        // This function toggles the necessary classes for the dropdown animation.
        const toggleDropdown = () => {
            const isExpanded = content.classList.toggle('expanded');
            expandBtn.classList.toggle('rotated', isExpanded);
        };
        
        // Attach the click listener to the header title area.
        headerTitle.addEventListener('click', (event) => {
            // Prevent clicks on the help icon within the title from toggling the dropdown.
            if (event.target.closest('.help-icon')) {
                return;
            }
            toggleDropdown();
        });

        // Attach the click listener specifically to the expand button.
        expandBtn.addEventListener('click', (event) => {
            // Stop the event from bubbling up to prevent any other listeners from firing.
            event.stopPropagation();
            toggleDropdown();
        });
    });
}

/**
 * Applies the saved fade-in animation to the main container on page load.
 */
function applyInitialPageAnimation() {
    const animationEnabled = localStorage.getItem('animationEnabled') === 'on';
    const animationStyle = localStorage.getItem('animationStyle') || 'subtle';
    const settingsContainer = document.querySelector('.settings-container');

    if (animationEnabled && settingsContainer) {
        // Ensure no previous animation classes are lingering
        settingsContainer.classList.remove('anim-fade-in', animationStyle);
        // Force a reflow to allow the animation to be re-triggered
        void settingsContainer.offsetWidth;
        // Add the animation classes
        settingsContainer.classList.add('anim-fade-in', animationStyle);

        // Animate help icons if they are enabled.
        const helpIconsEnabled = localStorage.getItem('helpIconsEnabled') !== 'false';
        if (helpIconsEnabled) {
            const helpIcons = document.querySelectorAll('.help-icon');
            helpIcons.forEach((icon, index) => {
                // Prepare icon for animation. The 'help-icons-hidden' class already sets opacity to 0.
                icon.style.opacity = ''; // Clear inline opacity to let CSS take over.
                // Remove any old animation classes to ensure a clean start.
                icon.classList.remove('anim-fade-in', 'subtle');
                // Add new classes and a staggered delay. 'subtle' is used for a consistent icon animation.
                icon.classList.add('anim-fade-in', 'subtle');
                // Set the final state of the animation to forwards to maintain opacity.
                icon.style.animationFillMode = 'forwards'; // Ensures icon stays visible after animation
                // Start the first icon's animation after 300ms, then stagger each subsequent icon by 80ms.
                icon.style.animationDelay = `${300 + index * 80}ms`;
            });
        }
    } else {
        // If animations are off, ensure all elements are immediately visible without animation.
        document.querySelectorAll('.help-icon').forEach(icon => {
            // Always clear animation-related inline styles if animations are off.
            icon.classList.remove('anim-fade-in', 'subtle');
            icon.style.animationFillMode = '';
            icon.style.animationDelay = '';
        });
    }
}

/**
 * Sets up the functionality for help icons that show a modal on click.
 */
function setupHelpModals() {
    const helpIcons = document.querySelectorAll('.help-icon');
    const modalContainer = document.getElementById('helpModal');
    if (!modalContainer) return;

    const modalTitle = document.getElementById('modalTitle');
    const modalText = document.getElementById('modalText');
    const closeBtn = modalContainer.querySelector('.modal-close-btn');

    helpIcons.forEach(icon => {
        icon.addEventListener('click', (event) => {
            // Prevent the browser's default action for clicking inside a label (which would open the color picker).
            event.preventDefault();
            // Also stop the event from bubbling up, just in case.
            event.stopPropagation();

            const title = icon.getAttribute('data-modal-title');
            const text = icon.getAttribute('data-modal-text');

            if (modalTitle) modalTitle.textContent = title;
            if (modalText) modalText.textContent = text;

            modalContainer.style.display = 'flex';
        });
    });

    const closeModal = () => {
        modalContainer.style.display = 'none';
    };

    if (closeBtn) {
        closeBtn.addEventListener('click', closeModal);
    }

    modalContainer.addEventListener('click', (event) => {
        if (event.target === modalContainer) {
            closeModal();
        }
    });
}

/**
 * Adds functionality to the toggle that shows/hides all help icons.
 */
function setupHelpIconVisibility() {
    const toggle = document.getElementById('helpIconsToggle');
    const container = document.querySelector('.settings-container');
    if (!toggle || !container) return;

    /**
     * Applies the visibility state to the UI.
     * @param {boolean} enabled - Whether the icons should be visible.
     */
    const applyState = (enabled) => {
        toggle.checked = enabled;
        container.classList.toggle('help-icons-hidden', !enabled);
        // If animations are off, we need to manually set the opacity.
        const animationEnabled = localStorage.getItem('animationEnabled') === 'on';
        if (!animationEnabled) {
            const opacity = enabled ? '1' : '0';
            document.querySelectorAll('.help-icon').forEach(icon => icon.style.opacity = opacity);
        }
    };

    // Load saved state or default to true (visible)
    const savedState = localStorage.getItem('helpIconsEnabled') !== 'false'; // Defaults to true if null or 'true'
    applyState(savedState);

    // Listen for changes on the toggle
    toggle.addEventListener('change', () => {
        const isEnabled = toggle.checked;
        localStorage.setItem('helpIconsEnabled', isEnabled);
        applyState(isEnabled);
    });
}

/**
 * Displays a confirmation modal with a given message and executes a callback on confirmation.
 * @param {string} message - The message to display in the confirmation modal.
 * @param {function} onConfirm - The callback function to execute if the user confirms.
 */
function showConfirmationModal(message, onConfirm) {
    const modal = document.getElementById('confirmationModal');
    const text = document.getElementById('confirmationText');
    const yesBtn = document.getElementById('confirmYes');
    const noBtn = document.getElementById('confirmNo');

    if (!modal || !text || !yesBtn || !noBtn) return;

    text.textContent = message;

    const close = () => {
        modal.style.display = 'none';
        yesBtn.removeEventListener('click', confirmAndClose);
        noBtn.removeEventListener('click', close);
    };

    const confirmAndClose = () => {
        onConfirm();
        close();
    };

    yesBtn.addEventListener('click', confirmAndClose);
    noBtn.addEventListener('click', close);

    modal.style.display = 'flex';
}

/**
 * Sets up the functionality for the underline color reset button, including a confirmation modal.
 */
function setupUnderlineReset() {
    const resetBtn = document.getElementById('resetUnderlineColor');
    if (!resetBtn) return;

    resetBtn.addEventListener('click', () => {
        showConfirmationModal('Are you sure you want to reset the underline color to the default?', () => {
            // This relies on a function now expected to be in common.js
            if (typeof resetMenuUnderline === 'function') {
                resetMenuUnderline();
            }

            // Show a confirmation message to the user
            const resetMsg = document.getElementById('resetMsg');
            if (resetMsg) {
                resetMsg.style.display = 'inline';
                setTimeout(() => {
                    resetMsg.style.display = 'none';
                }, 2000); // Hide message after 2 seconds
            }
        });
    });
}

/**
 * Main entry point: Initializes all settings page functionality
 * after the DOM has fully loaded.
 */
document.addEventListener('DOMContentLoaded', () => {
    setupHelpIconVisibility(); // Ensure visibility is set first
    applyInitialPageAnimation();
    setupAnimationSettings();
    setupDropdowns();
    setupHelpModals();
    setupUnderlineReset(); // Setup the new confirmation functionality
});