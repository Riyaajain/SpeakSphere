const API_URL = "http://127.0.0.1:5000/api";
const feed = document.getElementById("feed");
const refreshBtn = document.getElementById("refreshBtn");
const statsBtn = document.getElementById("statsBtn");
const statsModal = document.getElementById("statsModal");
const closeBtn = document.querySelector(".close");

// Event listeners
refreshBtn.addEventListener("click", loadComplaints);
statsBtn.addEventListener("click", loadStatistics);
closeBtn.addEventListener("click", () => statsModal.style.display = "none");
window.addEventListener("click", (e) => {
    if (e.target === statsModal) statsModal.style.display = "none";
});

// Load complaints on page load
document.addEventListener("DOMContentLoaded", () => {
    loadComplaints();
    setInterval(loadComplaints, 30000); // Auto-refresh every 30 seconds
});

async function loadComplaints() {
    try {
        const response = await fetch(`${API_URL}/complaints`);
        const data = await response.json();
        
        feed.innerHTML = "";
        
        if (!data.complaints || data.complaints.length === 0) {
            feed.innerHTML = "<p class='no-data'>No complaints yet. Be the first to submit!</p>";
            return;
        }
        
        data.complaints.forEach(complaint => {
            const card = document.createElement("div");
            card.className = "post";
            card.innerHTML = `
                <div class="post-header">
                    <span class="complaint-id">#${complaint.id}</span>
                    <span class="timestamp">${new Date(complaint.submitted_at).toLocaleDateString()}</span>
                </div>
                
                <div class="post-tags">
                    <span class="tag dept-tag">${complaint.department}</span>
                    <span class="tag sentiment-tag" style="background: ${getSentimentColor(complaint.sentiment.label)}">
                        ${getSentimentEmoji(complaint.sentiment.label)} ${complaint.sentiment.label}
                    </span>
                </div>
                
                <p class="post-text">${complaint.complaint}</p>
                
                <div class="post-footer">
                    <span class="sentiment-score">Sentiment: ${complaint.sentiment.score.toFixed(2)}</span>
                    <span class="status ${complaint.status}">${complaint.status}</span>
                </div>
            `;
            feed.appendChild(card);
        });
    } catch (error) {
        console.error("Error loading complaints:", error);
        feed.innerHTML = "<p class='error'>Failed to load complaints</p>";
    }
}

async function loadStatistics() {
    try {
        const response = await fetch(`${API_URL}/stats`);
        const data = await response.json();
        
        if (data.success) {
            const stats = data.statistics;
            
            document.getElementById("totalComplaints").textContent = stats.total_complaints;
            
            // By Department
            const deptDiv = document.getElementById("byDept");
            deptDiv.innerHTML = Object.entries(stats.by_department)
                .map(([dept, count]) => `<p>${dept}: ${count}</p>`)
                .join("");
            
            // By Sentiment
            const sentimentDiv = document.getElementById("bySentiment");
            sentimentDiv.innerHTML = Object.entries(stats.by_sentiment)
                .map(([sentiment, count]) => `<p>${getSentimentEmoji(sentiment)} ${sentiment}: ${count}</p>`)
                .join("");
            
            // By Status
            const statusDiv = document.getElementById("byStatus");
            statusDiv.innerHTML = Object.entries(stats.by_status)
                .map(([status, count]) => `<p>${status}: ${count}</p>`)
                .join("");
            
            statsModal.style.display = "flex";
        }
    } catch (error) {
        console.error("Error loading statistics:", error);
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