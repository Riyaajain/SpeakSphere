document.addEventListener("DOMContentLoaded", () => {
    const loginForm = document.getElementById("loginForm");
    const signupForm = document.getElementById("signupForm");
    const showSignup = document.getElementById("showSignup");
    const showLogin = document.getElementById("showLogin");
    
    // Toggle forms
    showSignup.addEventListener("click", (e) => {
        e.preventDefault();
        loginForm.classList.remove("active");
        signupForm.classList.add("active");
    });
    
    showLogin.addEventListener("click", (e) => {
        e.preventDefault();
        signupForm.classList.remove("active");
        loginForm.classList.add("active");
    });
    
    // Helper functions
    const validateEmail = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
    
    const showMessage = (msg, color = "red") => {
        let messageBox = document.getElementById("message");
        if (!messageBox) {
            messageBox = document.createElement("p");
            messageBox.id = "message";
            messageBox.style.textAlign = "center";
            messageBox.style.padding = "12px";
            messageBox.style.borderRadius = "6px";
            messageBox.style.marginTop = "15px";
            signupForm.appendChild(messageBox);
        }
        messageBox.textContent = msg;
        messageBox.style.color = color;
    };
    
    // Login form submission (placeholder)
    loginForm.querySelector("form").addEventListener("submit", (e) => {
        e.preventDefault();
        showMessage("✅ Login successful!", "green");
        setTimeout(() => {
            window.location.href = "index.html";
        }, 1200);
    });
    
    // Signup form submission (placeholder)
    signupForm.querySelector("form").addEventListener("submit", (e) => {
        e.preventDefault();
        showMessage("✅ Account created! Redirecting...", "green");
        setTimeout(() => {
            signupForm.classList.remove("active");
            loginForm.classList.add("active");
        }, 1200);
    });
});