/**
 * SpeakSphere - Landing Page JavaScript
 * Handles navigation and interactions on index.html
 */

document.addEventListener('DOMContentLoaded', function() {
    // Get button elements
    const submitBtn = document.querySelector('[onclick*="addComplaint"]');
    const viewAllBtn = document.querySelector('[onclick*="home"]');
    
    // Add click animations
    if (submitBtn) {
        submitBtn.addEventListener('click', function(e) {
            // Add ripple effect
            createRipple(e);
        });
    }
    
    if (viewAllBtn) {
        viewAllBtn.addEventListener('click', function(e) {
            // Add ripple effect
            createRipple(e);
        });
    }
    
    // Smooth scroll to top on page load
    window.scrollTo(0, 0);
    
    // Add keyboard shortcuts
    document.addEventListener('keydown', function(e) {
        // Press 'S' to submit complaint
        if (e.key === 's' || e.key === 'S') {
            if (submitBtn) submitBtn.click();
        }
        // Press 'V' to view all
        if (e.key === 'v' || e.key === 'V') {
            if (viewAllBtn) viewAllBtn.click();
        }
    });
});

/**
 * Create ripple effect on button click
 */
function createRipple(e) {
    const button = e.currentTarget;
    
    // Create ripple element
    const ripple = document.createElement('span');
    ripple.classList.add('ripple');
    
    // Get click position
    const rect = button.getBoundingClientRect();
    const size = Math.max(rect.width, rect.height);
    const x = e.clientX - rect.left - size / 2;
    const y = e.clientY - rect.top - size / 2;
    
    ripple.style.width = ripple.style.height = size + 'px';
    ripple.style.left = x + 'px';
    ripple.style.top = y + 'px';
    
    button.appendChild(ripple);
    
    // Remove ripple after animation
    setTimeout(() => ripple.remove(), 600);
}

/**
 * Check if we're online
 */
function checkConnectivity() {
    if (!navigator.onLine) {
        console.warn('⚠️ You are offline. Some features may not work.');
    }
}

// Check connectivity on page load
window.addEventListener('online', () => {
    console.log('✅ Back online!');
});

window.addEventListener('offline', () => {
    console.warn('⚠️ You are offline.');
});

// Run on load
checkConnectivity();

/**
 * Logger function for debugging
 */
function log(message, type = 'info') {
    const timestamp = new Date().toLocaleTimeString();
    console.log(`[${timestamp}] ${type.toUpperCase()}: ${message}`);
}

// Log page load
log('SpeakSphere landing page loaded', 'info');
