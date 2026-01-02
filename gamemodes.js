document.addEventListener('DOMContentLoaded', () => {
    const cards = document.querySelectorAll('.gamemode-card');
    
    // Load saved gamemode from localStorage, default to 'reaction'
    const savedMode = localStorage.getItem('selectedGamemode') || 'reaction';
    
    // Apply selected state to the saved mode
    cards.forEach(card => {
        if (card.dataset.mode === savedMode) {
            card.classList.add('selected');
        }
        
        card.addEventListener('click', () => {
            // Remove 'selected' class from all cards
            cards.forEach(c => c.classList.remove('selected'));
            
            // Add 'selected' class to the clicked card
            card.classList.add('selected');
            
            // Save the new selection to localStorage
            localStorage.setItem('selectedGamemode', card.dataset.mode);
        });
    });
});