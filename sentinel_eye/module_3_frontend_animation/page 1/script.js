document.addEventListener('DOMContentLoaded', () => {
    const addButton = document.getElementById('add-ship');
    const formPopup = document.getElementById('form-popup');
    const shipForm = document.getElementById('ship-form');
    const confirmation = document.getElementById('confirmation');

    // Show form when "+ Add" is clicked
    addButton.addEventListener('click', () => {
        formPopup.classList.remove('hidden');
        confirmation.classList.add('hidden');
        shipForm.reset();
    });

    // Handle form submission
    shipForm.addEventListener('submit', (e) => {
        e.preventDefault();

        // Hide form popup
        formPopup.classList.add('hidden');

        // Show confirmation message
        confirmation.classList.remove('hidden');

        // Auto-hide confirmation after 3 seconds
        setTimeout(() => {
            confirmation.classList.add('hidden');
        }, 3000);
    });

    // Ship selection logic
    const shipCards = document.querySelectorAll('.ship-card');
    shipCards.forEach(card => {
        card.addEventListener('click', () => {
            const imo = card.getAttribute('data-imo');
            sessionStorage.setItem('selectedIMO', imo);
            window.location.href = encodeURI('/sentinel_eye/module_3_frontend_animation/page 2/index.html');
        });
    });
});
