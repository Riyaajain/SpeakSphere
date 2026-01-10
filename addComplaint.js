const API_URL = "http://127.0.0.1:5000/api";

document.addEventListener("DOMContentLoaded", () => {
    // move DOM queries inside DOMContentLoaded to avoid null refs
    const form = document.getElementById("complaintForm");
    const complaintInput = document.getElementById("complaint");
    const categorySelect = document.getElementById("category");
    const messageDiv = document.getElementById("message");
    const charCount = document.getElementById("charCount");
    const complaintFeed = document.getElementById("complaintFeed");

    if (!form || !complaintInput || !categorySelect || !messageDiv || !charCount || !complaintFeed) {
        console.error("addComplaint.js: missing expected DOM elements");
        return;
    }

    // Character counter
    complaintInput.addEventListener("input", () => {
        charCount.textContent = `${complaintInput.value.length}/500 characters`;
    });

    // Form submission
    form.addEventListener("submit", async (e) => {
        e.preventDefault();

        const complaintText = complaintInput.value.trim();
        const category = categorySelect.value;

        if (!complaintText || !category) {
            showMessage("Please fill in all fields", "error");
            return;
        }

        if (complaintText.length < 10) {
            showMessage("Complaint must be at least 10 characters", "error");
            return;
        }

        try {
            const response = await fetch(`${API_URL}/complaints`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    complaint_text: complaintText,
                    category: category
                })
            });

            // safe JSON parse (server might return non-JSON on error)
            let data = {};
            try {
                data = await response.json();
            } catch (parseErr) {
                console.warn("Response not JSON:", parseErr);
            }

            if (response.ok) {
                showMessage(`✅ Success! ID: ${data.complaint_id || "unknown"}`, "success");
                form.reset();
                charCount.textContent = "0/500 characters";
                loadComplaints();
            } else {
                showMessage(`Error: ${data.error || response.statusText || "Failed to submit"}`, "error");
            }
        } catch (error) {
            showMessage(`Error: ${error.message}`, "error");
        }
    });

    // Show message
    function showMessage(msg, type) {
        messageDiv.textContent = msg;
        messageDiv.style.color = type === "success" ? "#4CAF50" : "#FF6B6B";
        messageDiv.style.padding = "12px";
        messageDiv.style.borderRadius = "8px";
        messageDiv.style.marginTop = "15px";
        messageDiv.style.background = type === "success" ? "rgba(76,175,80,0.1)" : "rgba(255,107,107,0.1)";

        setTimeout(() => {
            messageDiv.textContent = "";
        }, 4000);
    }

    // Load complaints
    async function loadComplaints() {
        try {
            const response = await fetch(`${API_URL}/complaints`);
            const data = await response.json();

            complaintFeed.innerHTML = "";

            if (!data.complaints || data.complaints.length === 0) {
                complaintFeed.innerHTML = "<p style='text-align:center; color:#999;'>No complaints yet</p>";
                return;
            }

            data.complaints.forEach(complaint => {
                const card = document.createElement("div");
                card.className = "complaint-card";

                // defensive field access in case API uses different keys
                const id = complaint.id || complaint.complaint_id || "";
                const submittedAt = complaint.submitted_at || complaint.created_at || "";
                const department = complaint.department || complaint.category || "General";
                const sentiment = complaint.sentiment || { label: "neutral", score: 0 };

                card.innerHTML = `
                    <div class="card-header">
                        <span class="id">#${id}</span>
                        <span class="date">${submittedAt ? new Date(submittedAt).toLocaleDateString() : ""}</span>
                    </div>
                    <div class="card-tags">
                        <span class="tag dept">${department}</span>
                        <span class="tag sentiment" style="background: ${getSentimentColor(sentiment.label)}">
                            ${getSentimentEmoji(sentiment.label)} ${sentiment.label}
                        </span>
                    </div>
                    <p class="complaint-text">${complaint.complaint || complaint.complaint_text || ""}</p>
                    <small class="sentiment-score">Sentiment: ${typeof sentiment.score === "number" ? sentiment.score.toFixed(2) : "0.00"}</small>
                `;
                complaintFeed.appendChild(card);
            });
        } catch (error) {
            console.error("Error loading complaints:", error);
        }
    }

    function getSentimentColor(label) {
        const colors = {
            positive: "#4CAF50",
            negative: "#FF6B6B",
            neutral: "#FFC107"
        };
        return colors[label] || "#999";
    }

    function getSentimentEmoji(label) {
        const emojis = {
            positive: "😊",
            negative: "😞",
            neutral: "😐"
        };
        return emojis[label] || "😐";
    }

    // initial load
    loadComplaints();
});