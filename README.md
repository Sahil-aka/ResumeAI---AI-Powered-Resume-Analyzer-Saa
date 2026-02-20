# ResumeAI - AI-Powered Resume Analyzer SaaS

A modern SaaS product that analyzes resumes using AI to provide ATS compatibility scores, actionable feedback, and keyword suggestions.

## ✨ Features
- **AI-Powered Analysis**: Google Gemini analyzes resumes for ATS compatibility
- **ATS Score**: Get a 0-100 score showing how well your resume passes ATS filters
- **Strengths & Weaknesses**: Detailed AI feedback on every section
- **Missing Keywords**: Discover industry keywords to boost your chances
- **Scan History**: Track all past analyses in your dashboard
- **Pro Upgrade**: Razorpay integration for unlimited scans (₹199/mo)
- **Free Tier**: 3 free scans to get started

## 🛠️ Tech Stack
- **Backend**: FastAPI (Python) + SQLite + SQLAlchemy
- **Frontend**: HTML5, CSS3 (Glassmorphism dark theme), Vanilla JS
- **AI**: Google Gemini 1.5 Flash
- **Payments**: Razorpay

## 🚀 Setup

### 1. Prerequisites
- Python 3.8+
- [Google Gemini API Key](https://makersuite.google.com/app/apikey) (Free)

### 2. Install Dependencies
```bash
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
```

### 3. Configuration
1. Copy `.env.example` → `.env`
2. Add your Gemini API key:
   ```env
   GEMINI_API_KEY=your_actual_key_here
   ```
3. (Optional) Add Razorpay test keys for payment feature

### 4. Run Backend
```bash
# Option A: Double-click run_backend.bat
# Option B: Manual
.venv\Scripts\activate
uvicorn backend.main:app --reload --port 8000
```
API starts at `http://127.0.0.1:8000`

### 5. Run Frontend
Open `frontend/index.html` in your browser.
> **Tip**: Use "Open with Live Server" in VS Code for best results.

## 📋 Usage
1. **Sign Up** on the landing page
2. **Log In** with your credentials
3. **Upload** a PDF or DOCX resume
4. **View** your ATS score, feedback, and suggestions
5. **Track** your history in the sidebar
6. **Upgrade to Pro** for unlimited scans

## 📁 Project Structure
```
airesumer/
├── backend/
│   ├── main.py              # FastAPI app + CORS
│   ├── schemas.py            # Pydantic models
│   ├── database/
│   │   ├── database.py       # SQLite engine
│   │   └── models.py         # User + ScanHistory models
│   ├── routes/
│   │   ├── auth.py           # Signup/Login (JWT)
│   │   ├── upload.py         # Resume upload + analysis
│   │   ├── user.py           # /me, /history endpoints
│   │   └── payment.py        # Razorpay integration
│   └── services/
│       ├── ai_service.py     # Google Gemini analysis
│       └── resume_parser.py  # PDF/DOCX text extraction
├── frontend/
│   ├── index.html            # Landing page + auth
│   ├── dashboard.html        # Upload + results + history
│   ├── styles.css            # Premium dark theme
│   └── script.js             # All frontend logic
├── requirements.txt
├── run_backend.bat
├── .env.example
└── README.md
```

## 💰 Pricing
| Feature | Free | Pro (₹199/mo) |
|---------|------|---------------|
| Resume Scans | 3 | Unlimited |
| ATS Score | ✅ | ✅ |
| AI Feedback | ✅ | ✅ |
| Missing Keywords | ✅ | ✅ |
| Scan History | ❌ | ✅ |
| Priority Support | ❌ | ✅ |
