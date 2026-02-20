const API_URL = 'http://127.0.0.1:8000';

// ── Toast Notification System ──────────────────────
function showToast(message, type = 'info') {
    const container = document.getElementById('toast-container');
    if (!container) return;

    const icons = { success: '✅', error: '❌', info: 'ℹ️', warning: '⚠️' };
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.innerHTML = `
        <span class="toast-icon">${icons[type] || icons.info}</span>
        <span class="toast-message">${message}</span>
    `;
    container.appendChild(toast);

    setTimeout(() => {
        toast.classList.add('toast-exit');
        setTimeout(() => toast.remove(), 300);
    }, 4000);
}

// ── Auth Functions ─────────────────────────────────
function toggleAuth() {
    const loginForm = document.getElementById('login-form');
    const signupForm = document.getElementById('signup-form');
    if (loginForm.classList.contains('hidden')) {
        loginForm.classList.remove('hidden');
        signupForm.classList.add('hidden');
    } else {
        loginForm.classList.add('hidden');
        signupForm.classList.remove('hidden');
    }
}

async function handleLogin(e) {
    e.preventDefault();
    const email = document.getElementById('login-email').value;
    const password = document.getElementById('login-password').value;

    const formData = new FormData();
    formData.append('username', email);
    formData.append('password', password);

    try {
        const res = await fetch(`${API_URL}/login`, {
            method: 'POST',
            body: formData
        });

        const data = await res.json();
        if (res.ok) {
            localStorage.setItem('token', data.access_token);
            showToast('Logged in successfully!', 'success');
            setTimeout(() => window.location.href = 'dashboard.html', 500);
        } else {
            showToast(data.detail || 'Login failed', 'error');
        }
    } catch (err) {
        showToast('Unable to connect to server', 'error');
    }
}

async function handleSignup(e) {
    e.preventDefault();
    const email = document.getElementById('signup-email').value;
    const password = document.getElementById('signup-password').value;

    if (password.length < 6) {
        showToast('Password must be at least 6 characters', 'warning');
        return;
    }

    try {
        const res = await fetch(`${API_URL}/signup`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
        });

        if (res.ok) {
            showToast('Account created! Please sign in.', 'success');
            toggleAuth();
        } else {
            const data = await res.json();
            showToast(data.detail || 'Signup failed', 'error');
        }
    } catch (err) {
        showToast('Unable to connect to server', 'error');
    }
}

function logout() {
    localStorage.removeItem('token');
    window.location.href = 'index.html';
}

// ── Dashboard Init ─────────────────────────────────
async function initDashboard() {
    const token = localStorage.getItem('token');
    if (!token) return;

    // Decode email from token
    try {
        const payload = JSON.parse(atob(token.split('.')[1]));
        const emailEl = document.getElementById('user-email');
        if (emailEl) emailEl.innerText = payload.sub;
    } catch (e) { }

    // Fetch user profile
    try {
        const res = await fetch(`${API_URL}/me`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        if (res.ok) {
            const user = await res.json();
            updateUserUI(user);
        }
    } catch (err) { }

    // Fetch scan history
    loadHistory();
}

function updateUserUI(user) {
    const upgradeBtnEl = document.getElementById('upgrade-btn');
    const proBadgeEl = document.getElementById('pro-badge-nav');
    const usageTextEl = document.getElementById('usage-text');
    const usageBarEl = document.getElementById('usage-bar');

    if (user.is_pro) {
        if (upgradeBtnEl) upgradeBtnEl.classList.add('hidden');
        if (proBadgeEl) proBadgeEl.classList.remove('hidden');
        if (usageTextEl) usageTextEl.innerText = 'Unlimited';
        if (usageBarEl) usageBarEl.style.width = '100%';
    } else {
        if (upgradeBtnEl) upgradeBtnEl.classList.remove('hidden');
        if (proBadgeEl) proBadgeEl.classList.add('hidden');
        const used = user.scans_used || 0;
        if (usageTextEl) usageTextEl.innerText = `${used} / 3`;
        if (usageBarEl) usageBarEl.style.width = `${Math.min((used / 3) * 100, 100)}%`;
    }
}

// ── Scan History ───────────────────────────────────
async function loadHistory() {
    const token = localStorage.getItem('token');
    if (!token) return;

    try {
        const res = await fetch(`${API_URL}/history`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        if (res.ok) {
            const scans = await res.json();
            renderHistory(scans);
        }
    } catch (err) { }
}

function renderHistory(scans) {
    const list = document.getElementById('history-list');
    const countEl = document.getElementById('scan-count');
    if (!list) return;

    if (scans.length === 0) {
        list.innerHTML = '<li class="empty-state">No scans yet. Upload your first resume!</li>';
        if (countEl) countEl.innerText = '';
        return;
    }

    if (countEl) countEl.innerText = `${scans.length} scan${scans.length > 1 ? 's' : ''}`;

    list.innerHTML = scans.map((scan, i) => {
        const score = Math.round(scan.ats_score || 0);
        const scoreClass = score >= 80 ? 'score-high' : score >= 60 ? 'score-mid' : 'score-low';
        const date = scan.created_at ? new Date(scan.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) : '';
        return `
            <li class="history-item" onclick='viewHistoryScan(${JSON.stringify(scan.analysis).replace(/'/g, "\\'")})'>
                <div class="history-filename">${escapeHtml(scan.filename)}</div>
                <div class="history-meta">
                    <span>${date}</span>
                    <span class="history-score ${scoreClass}">${score}%</span>
                </div>
            </li>
        `;
    }).join('');
}

function viewHistoryScan(analysis) {
    displayResults(analysis);
}

function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
}

// ── File Upload ────────────────────────────────────
function handleFileSelect(e) {
    const file = e.target.files[0];
    if (file) uploadFile(file);
}

// Drag & Drop
const dropZone = document.getElementById('drop-zone');
if (dropZone) {
    dropZone.addEventListener('dragover', (e) => {
        e.preventDefault();
        dropZone.classList.add('dragover');
    });

    dropZone.addEventListener('dragleave', () => {
        dropZone.classList.remove('dragover');
    });

    dropZone.addEventListener('drop', (e) => {
        e.preventDefault();
        dropZone.classList.remove('dragover');
        if (e.dataTransfer.files.length) {
            uploadFile(e.dataTransfer.files[0]);
        }
    });
}

async function uploadFile(file) {
    const token = localStorage.getItem('token');
    if (!token) { logout(); return; }

    // Validate size (5MB)
    if (file.size > 5 * 1024 * 1024) {
        showToast('File too large. Maximum size is 5MB.', 'warning');
        return;
    }

    const formData = new FormData();
    formData.append('file', file);

    const loadingEl = document.getElementById('loading');
    const dropZoneEl = document.getElementById('drop-zone');
    if (loadingEl) loadingEl.classList.remove('hidden');
    if (dropZoneEl) dropZoneEl.classList.add('hidden');

    try {
        const res = await fetch(`${API_URL}/analyze`, {
            method: 'POST',
            headers: { 'Authorization': `Bearer ${token}` },
            body: formData
        });

        const data = await res.json();

        if (res.ok) {
            showToast('Analysis complete!', 'success');
            displayResults(data.analysis);
            // Refresh sidebar
            loadHistory();
            // Update usage
            if (data.scans_used !== undefined) {
                updateUserUI({ is_pro: data.is_pro, scans_used: data.scans_used });
            }
        } else {
            showToast(data.detail || 'Analysis failed', 'error');
            resetUpload();
        }
    } catch (err) {
        showToast('Error uploading file: ' + err.message, 'error');
        resetUpload();
    } finally {
        if (loadingEl) loadingEl.classList.add('hidden');
    }
}

function resetUpload() {
    const uploadSection = document.getElementById('upload-section');
    const resultsSection = document.getElementById('results-section');
    const dropZoneEl = document.getElementById('drop-zone');
    const fileInput = document.getElementById('file-input');

    if (uploadSection) uploadSection.classList.remove('hidden');
    if (resultsSection) resultsSection.classList.add('hidden');
    if (dropZoneEl) dropZoneEl.classList.remove('hidden');
    if (fileInput) fileInput.value = '';
}

// ── Display Results ────────────────────────────────
function displayResults(analysis) {
    const uploadSection = document.getElementById('upload-section');
    const resultsSection = document.getElementById('results-section');
    if (uploadSection) uploadSection.classList.add('hidden');
    if (resultsSection) resultsSection.classList.remove('hidden');

    // Animated score
    const score = analysis.ats_score || 0;
    animateScore(score);

    // Score text
    let scoreText = '';
    if (score >= 80) scoreText = '🎉 Excellent! Your resume is ready for top-tier jobs.';
    else if (score >= 60) scoreText = '👍 Good, but needs some polish to beat the ATS.';
    else scoreText = '⚡ Needs improvement to pass ATS filters.';
    const scoreTextEl = document.getElementById('score-text');
    if (scoreTextEl) scoreTextEl.innerText = scoreText;

    // Summary
    const summaryEl = document.getElementById('summary-text');
    if (summaryEl) summaryEl.innerText = analysis.summary || '';

    // Lists
    fillList('strengths-list', analysis.strengths);
    fillList('weaknesses-list', analysis.weaknesses || analysis.weakness);
    fillList('suggestions-list', analysis.suggestions);

    // Keywords
    const keywordsContainer = document.getElementById('keywords-list');
    if (keywordsContainer) {
        keywordsContainer.innerHTML = '';
        const keywords = analysis.missing_keywords || [];
        if (keywords.length === 0) {
            keywordsContainer.innerHTML = '<span style="color: var(--text-secondary); font-size: 0.9rem;">No missing keywords found — great job!</span>';
        } else {
            keywords.forEach(kw => {
                const span = document.createElement('span');
                span.className = 'keyword-tag';
                span.innerText = kw;
                keywordsContainer.appendChild(span);
            });
        }
    }
}

function animateScore(targetScore) {
    const circle = document.getElementById('score-circle');
    if (!circle) return;

    const scoreColor = targetScore >= 80 ? 'var(--success)' : targetScore >= 60 ? 'var(--warning)' : 'var(--error)';
    circle.style.setProperty('--score-color', scoreColor);

    let current = 0;
    const step = Math.max(1, Math.floor(targetScore / 40));
    const interval = setInterval(() => {
        current += step;
        if (current >= targetScore) {
            current = targetScore;
            clearInterval(interval);
        }
        circle.style.setProperty('--score', current);
        circle.setAttribute('data-score', current);
    }, 30);
}

function fillList(elementId, items) {
    const ul = document.getElementById(elementId);
    if (!ul) return;
    ul.innerHTML = '';
    if (!items || items.length === 0) {
        ul.innerHTML = '<li style="color: var(--text-secondary); font-size: 0.85rem;">None found</li>';
        return;
    }
    items.forEach(item => {
        const li = document.createElement('li');
        li.innerText = item;
        ul.appendChild(li);
    });
}

// ── Razorpay Payment ───────────────────────────────
async function buyPro() {
    const token = localStorage.getItem('token');
    if (!token) return;

    try {
        const orderRes = await fetch(`${API_URL}/create-order`, {
            method: 'POST',
            headers: { 'Authorization': `Bearer ${token}` }
        });
        const orderData = await orderRes.json();

        if (orderData.message) {
            showToast(orderData.message, 'info');
            return;
        }

        if (!orderRes.ok) {
            showToast('Failed to create payment order', 'error');
            return;
        }

        const options = {
            key: orderData.key_id || 'rzp_test_YOUR_KEY_ID',
            amount: orderData.amount,
            currency: 'INR',
            name: 'ResumeAI Pro',
            description: 'Unlimited Resume Scans - Monthly',
            order_id: orderData.id,
            handler: async function (response) {
                const verifyRes = await fetch(
                    `${API_URL}/verify-payment?razorpay_order_id=${response.razorpay_order_id}&razorpay_payment_id=${response.razorpay_payment_id}&razorpay_signature=${response.razorpay_signature}`,
                    {
                        method: 'POST',
                        headers: { 'Authorization': `Bearer ${token}` }
                    }
                );

                if (verifyRes.ok) {
                    showToast('🎉 Welcome to Pro! Enjoy unlimited scans.', 'success');
                    setTimeout(() => location.reload(), 1500);
                } else {
                    showToast('Payment verification failed. Please contact support.', 'error');
                }
            },
            prefill: {
                email: document.getElementById('user-email')?.innerText || ''
            },
            theme: {
                color: '#6366f1'
            }
        };

        const rzp = new Razorpay(options);
        rzp.open();
    } catch (err) {
        console.error(err);
        showToast('Payment failed. Please try again.', 'error');
    }
}
