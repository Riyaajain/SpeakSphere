from flask import Flask, request, jsonify
from flask_cors import CORS
import sqlite3
from datetime import datetime
import uuid
import re

# NLP Libraries
from transformers import pipeline
from vaderSentiment.vaderSentiment import SentimentIntensityAnalyzer

# ==================== FLASK SETUP ====================
app = Flask(__name__)
CORS(app)

DATABASE = "complaints.db"

# ==================== DATABASE INITIALIZATION ====================
def init_db():
    """Initialize SQLite database with complaints table"""
    conn = sqlite3.connect(DATABASE)
    cursor = conn.cursor()
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS complaints (
            id TEXT PRIMARY KEY,
            original_complaint TEXT NOT NULL,
            rephrased_complaint TEXT NOT NULL,
            sentiment_score REAL NOT NULL,
            sentiment_label TEXT NOT NULL,
            assigned_department TEXT NOT NULL,
            category TEXT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            status TEXT DEFAULT 'open'
        )
    """)
    conn.commit()
    conn.close()

def get_db():
    """Get database connection"""
    conn = sqlite3.connect(DATABASE)
    conn.row_factory = sqlite3.Row
    return conn

# ==================== AI MODELS INITIALIZATION ====================
sentiment_analyzer = SentimentIntensityAnalyzer()

from transformers import AutoModelForSequenceClassification, AutoTokenizer

try:
    tokenizer = AutoTokenizer.from_pretrained("typeform/distilbert-base-uncased-mnli")
    model = AutoModelForSequenceClassification.from_pretrained("typeform/distilbert-base-uncased-mnli")
    classifier = pipeline("zero-shot-classification", model=model, tokenizer=tokenizer)
    print("✅ Lightweight zero-shot classifier loaded")
except Exception as e:
    print(f"⚠️ Warning loading classifier: {e}")
    classifier = None

# ==================== UTILITY FUNCTIONS ====================

def rephrase_complaint(text):
    """Improve complaint text clarity"""
    text = text.strip()
    text = re.sub(r'\s+', ' ', text)
    text = text[0].upper() + text[1:] if len(text) > 0 else text
    if not text.endswith(('.', '!', '?')):
        text += '.'
    return text

def analyze_sentiment(text):
    """Analyze sentiment using VADER"""
    scores = sentiment_analyzer.polarity_scores(text)
    compound = scores['compound']

    if compound >= 0.05:
        label = 'positive'
    elif compound <= -0.05:
        label = 'negative'
    else:
        label = 'neutral'

    return {
        'score': round(compound, 3),
        'label': label
    }

def assign_department(text):
    """Assign department using zero-shot classification"""
    if classifier is None:
        return 'General', 0.0

    candidate_departments = [
        'Facility & Maintenance',
        'Academic Affairs',
        'Student Services',
        'IT & Technology',
        'Food & Dining',
        'Transportation',
        'Health & Wellness',
        'General'
    ]

    try:
        result = classifier(text, candidate_departments)
        top_dept = result['labels'][0] if result['labels'] else 'General'
        confidence = result['scores'][0] if result['scores'] else 0
        return top_dept, round(confidence, 3)
    except Exception as e:
        print(f"Classification error: {e}")
        return 'General', 0.0

# ==================== HOME ENDPOINT (NEWLY ADDED) ====================

@app.route('/', methods=['GET'])
def home():
    return jsonify({
        "message": "SpeakSphere API is running successfully.",
        "available_endpoints": {
            "Submit Complaint (POST)": "/api/complaints",
            "List Complaints (GET)": "/api/complaints",
            "Complaint Details (GET)": "/api/complaints/<complaint_id>",
            "Platform Stats (GET)": "/api/stats",
            "Health Check (GET)": "/api/health"
        }
    }), 200

# ==================== API ENDPOINTS ====================

@app.route('/api/complaints', methods=['POST'])
def submit_complaint():
    """Submit new complaint with AI analysis"""
    try:
        data = request.json

        if not data or 'complaint_text' not in data:
            return jsonify({'error': 'Complaint text is required'}), 400

        complaint_text = data['complaint_text'].strip()
        category = data.get('category', 'other')

        if len(complaint_text) < 10:
            return jsonify({'error': 'Complaint must be at least 10 characters'}), 400

        complaint_id = str(uuid.uuid4())[:8]

        rephrased = rephrase_complaint(complaint_text)
        sentiment = analyze_sentiment(complaint_text)
        department, confidence = assign_department(complaint_text)

        conn = get_db()
        cursor = conn.cursor()
        cursor.execute("""
            INSERT INTO complaints 
            (id, original_complaint, rephrased_complaint, sentiment_score, 
             sentiment_label, assigned_department, category)
            VALUES (?, ?, ?, ?, ?, ?, ?)
        """, (
            complaint_id,
            complaint_text,
            rephrased,
            sentiment['score'],
            sentiment['label'],
            department,
            category
        ))
        conn.commit()
        conn.close()

        return jsonify({
            'success': True,
            'complaint_id': complaint_id,
            'message': 'Complaint submitted successfully!',
            'data': {
                'id': complaint_id,
                'original': complaint_text,
                'rephrased': rephrased,
                'sentiment': sentiment,
                'assigned_department': department,
                'confidence': confidence
            }
        }), 201

    except Exception as e:
        return jsonify({'error': str(e)}), 500


@app.route('/api/complaints', methods=['GET'])
def get_complaints():
    """Get all complaints"""
    try:
        conn = get_db()
        cursor = conn.cursor()
        cursor.execute("""
            SELECT id, rephrased_complaint, sentiment_score, sentiment_label, 
                   assigned_department, category, created_at, status
            FROM complaints
            ORDER BY created_at DESC
        """)
        complaints = cursor.fetchall()
        conn.close()

        complaints_list = [{
            'id': c['id'],
            'complaint': c['rephrased_complaint'],
            'sentiment': {
                'score': c['sentiment_score'],
                'label': c['sentiment_label']
            },
            'department': c['assigned_department'],
            'category': c['category'],
            'submitted_at': c['created_at'],
            'status': c['status']
        } for c in complaints]

        return jsonify({
            'success': True,
            'total': len(complaints_list),
            'complaints': complaints_list
        }), 200

    except Exception as e:
        return jsonify({'error': str(e)}), 500


@app.route('/api/complaints/<complaint_id>', methods=['GET'])
def get_complaint(complaint_id):
    """Get specific complaint details"""
    try:
        conn = get_db()
        cursor = conn.cursor()
        cursor.execute("""
            SELECT id, rephrased_complaint, sentiment_score, sentiment_label, 
                   assigned_department, category, created_at, status
            FROM complaints
            WHERE id = ?
        """, (complaint_id,))
        complaint = cursor.fetchone()
        conn.close()

        if not complaint:
            return jsonify({'error': 'Complaint not found'}), 404

        return jsonify({
            'success': True,
            'complaint': {
                'id': complaint['id'],
                'complaint': complaint['rephrased_complaint'],
                'sentiment': {
                    'score': complaint['sentiment_score'],
                    'label': complaint['sentiment_label']
                },
                'department': complaint['assigned_department'],
                'category': complaint['category'],
                'submitted_at': complaint['created_at'],
                'status': complaint['status']
            }
        }), 200

    except Exception as e:
        return jsonify({'error': str(e)}), 500


@app.route('/api/stats', methods=['GET'])
def get_stats():
    """Get platform statistics"""
    try:
        conn = get_db()
        cursor = conn.cursor()

        cursor.execute("SELECT COUNT(*) as total FROM complaints")
        total = cursor.fetchone()['total']

        cursor.execute("""
            SELECT assigned_department, COUNT(*) as count 
            FROM complaints 
            GROUP BY assigned_department
        """)
        by_department = {row[0]: row[1] for row in cursor.fetchall()}

        cursor.execute("""
            SELECT sentiment_label, COUNT(*) as count 
            FROM complaints 
            GROUP BY sentiment_label
        """)
        by_sentiment = {row[0]: row[1] for row in cursor.fetchall()}

        cursor.execute("""
            SELECT status, COUNT(*) as count 
            FROM complaints 
            GROUP BY status
        """)
        by_status = {row[0]: row[1] for row in cursor.fetchall()}

        conn.close()

        return jsonify({
            'success': True,
            'statistics': {
                'total_complaints': total,
                'by_department': by_department,
                'by_sentiment': by_sentiment,
                'by_status': by_status
            }
        }), 200

    except Exception as e:
        return jsonify({'error': str(e)}), 500


@app.route('/api/health', methods=['GET'])
def health():
    """Health check endpoint"""
    return jsonify({'status': 'ok', 'message': 'API is running'}), 200

# ==================== INITIALIZATION ====================
if __name__ == '__main__':
    init_db()
    print("Database initialized")
    app.run(debug=True, port=5000)
