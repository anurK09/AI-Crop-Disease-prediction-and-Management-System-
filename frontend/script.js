


// frontend/script.js

const BACKEND_URL = 'http://localhost:5000'; // Your Node.js backend URL

// --- DOM Elements ---
const appContent = document.getElementById('app-content');
const authLinksContainer = document.getElementById('auth-links');
const loadingSpinner = document.getElementById('loading-spinner');
const errorMessage = document.getElementById('error-message');
const successMessage = document.getElementById('success-message');

// --- Utility Functions ---
function showMessage(element, message, type) {
    element.textContent = message;
    element.className = type; // 'error' or 'success'
    element.style.display = 'block';
    setTimeout(() => {
        element.style.display = 'none';
    }, 5000); // Hide after 5 seconds
}

function showLoading(isLoading) {
    loadingSpinner.style.display = isLoading ? 'block' : 'none';
}

function getToken() {
    return localStorage.getItem('jwt_token');
}

function setToken(token) {
    localStorage.setItem('jwt_token', token);
}

function removeToken() {
    localStorage.removeItem('jwt_token');
}

// --- Render Content Functions ---

function renderLoginPage() {
    appContent.innerHTML = `
        <h2>Login</h2>
        <form id="loginForm" class="form-container">
            <div class="form-group">
                <label for="loginUsername">Username:</label>
                <input type="text" id="loginUsername" required>
            </div>
            <div class="form-group">
                <label for="loginPassword">Password:</label>
                <input type="password" id="loginPassword" required>
            </div>
            <button type="submit">Login</button>
            <p class="alt-link">Don't have an account? <a href="#register">Register here</a></p>
        </form>
    `;
    document.getElementById('loginForm').addEventListener('submit', handleLogin);
}

function renderRegisterPage() {
    appContent.innerHTML = `
        <h2>Register</h2>
        <form id="registerForm" class="form-container">
            <div class="form-group">
                <label for="registerUsername">Username:</label>
                <input type="text" id="registerUsername" required>
            </div>
            <div class="form-group">
                <label for="registerPassword">Password:</label>
                <input type="password" id="registerPassword" required>
            </div>
            <button type="submit">Register</button>
            <p class="alt-link">Already have an account? <a href="#login">Login here</a></p>
        </form>
    `;
    document.getElementById('registerForm').addEventListener('submit', handleRegister);
}

function renderDashboardPage() {
    appContent.innerHTML = `
        <h2>Crop Disease Prediction</h2>
        <p>Upload an image of a crop leaf to get a disease prediction.</p>
        <div class="form-container">
            <div class="form-group">
                <label for="imageUpload">Select Image:</label>
                <input type="file" id="imageUpload" accept="image/*">
            </div>
            <button id="uploadButton" disabled>Upload & Predict</button>
        </div>
        <div id="imagePreview" class="image-preview" style="display: none;">
            <h3>Selected Image Preview:</h3>
            <img id="previewImg" src="" alt="Preview">
        </div>
        <div id="predictionResult" class="prediction-result" style="display: none;">
            </div>

        <hr style="margin: 40px 0;"> <h2>Your Past Predictions</h2>
        <div id="predictionsHistory" class="predictions-history">
            <p>Loading past predictions...</p>
            </div>
    `;

    const imageUpload = document.getElementById('imageUpload');
    const uploadButton = document.getElementById('uploadButton');
    const imagePreviewDiv = document.getElementById('imagePreview');
    const previewImg = document.getElementById('previewImg');
    const predictionResultDiv = document.getElementById('predictionResult');
    const predictionsHistoryDiv = document.getElementById('predictionsHistory'); // Get history div

    let selectedFile = null;

    imageUpload.addEventListener('change', (event) => {
        selectedFile = event.target.files[0];
        if (selectedFile) {
            uploadButton.disabled = false;
            previewImg.src = URL.createObjectURL(selectedFile);
            imagePreviewDiv.style.display = 'block';
            predictionResultDiv.style.display = 'none'; // Clear previous results
            errorMessage.style.display = 'none';
        } else {
            uploadButton.disabled = true;
            imagePreviewDiv.style.display = 'none';
        }
    });

    uploadButton.addEventListener('click', () => handleUpload(selectedFile, uploadButton, predictionResultDiv));

    // --- ADDITION: Fetch and display history when dashboard renders ---
    fetchAndDisplayPredictions(predictionsHistoryDiv);
}


// --- Event Handlers ---

async function handleLogin(event) {
    event.preventDefault();
    const username = document.getElementById('loginUsername').value;
    const password = document.getElementById('loginPassword').value;

    showLoading(true);
    errorMessage.style.display = 'none';
    successMessage.style.display = 'none';

    try {
        const response = await fetch(`${BACKEND_URL}/api/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, password })
        });
        const data = await response.json();

        if (response.ok) {
            setToken(data.token);
            showMessage(successMessage, data.message, 'success');
            window.location.hash = '#dashboard'; // Navigate to dashboard
        } else {
            showMessage(errorMessage, data.message || 'Login failed', 'error');
        }
    } catch (error) {
        console.error('Login fetch error:', error);
        showMessage(errorMessage, 'Network error during login. Is backend running?', 'error');
    } finally {
        showLoading(false);
    }
}

async function handleRegister(event) {
    event.preventDefault();
    const username = document.getElementById('registerUsername').value;
    const password = document.getElementById('registerPassword').value;

    showLoading(true);
    errorMessage.style.display = 'none';
    successMessage.style.display = 'none';

    try {
        const response = await fetch(`${BACKEND_URL}/api/auth/register`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, password })
        });
        const data = await response.json();

        if (response.ok) {
            showMessage(successMessage, data.message + ' Redirecting to login...', 'success');
            // Optional: setToken(data.token); // Automatically log in after register
            setTimeout(() => {
                window.location.hash = '#login';
            }, 2000);
        } else {
            showMessage(errorMessage, data.message || 'Registration failed', 'error');
        }
    } catch (error) {
        console.error('Register fetch error:', error);
        showMessage(errorMessage, 'Network error during registration. Is backend running?', 'error');
    } finally {
        showLoading(false);
    }
}

async function handleUpload(file, uploadButton, predictionResultDiv) {
    if (!file) {
        showMessage(errorMessage, 'Please select an image file first.', 'error');
        return;
    }

    showLoading(true);
    errorMessage.style.display = 'none';
    successMessage.style.display = 'none';
    uploadButton.disabled = true;

    const formData = new FormData();
    formData.append('image', file);

    const token = getToken();
    if (!token) {
        showMessage(errorMessage, 'You are not logged in. Please login.', 'error');
        showLoading(false);
        window.location.hash = '#login';
        return;
    }

    try {
        const response = await fetch(`${BACKEND_URL}/upload-image`, {
            method: 'POST',
            headers: {
                'x-auth-token': token // Send the JWT token
            },
            body: formData // Fetch API handles multipart/form-data automatically for FormData
        });

        const data = await response.json();

        if (response.ok) {
            const prediction = data.prediction_result.predicted_class; // Access predicted_class
            const confidence = (data.prediction_result.confidence * 100).toFixed(2); // Access confidence

            let probabilitiesHtml = '';
            // Make sure probabilities is an array before iterating
            if (data.prediction_result.probabilities && Array.isArray(data.prediction_result.probabilities)) {
                probabilitiesHtml = '<h3>All Probabilities:</h3><ul>';
                data.prediction_result.probabilities.forEach((prob, index) => {
                    probabilitiesHtml += `<li>Class ${index}: ${(prob * 100).toFixed(2)}%</li>`;
                });
                probabilitiesHtml += '</ul>';
            }

            predictionResultDiv.innerHTML = `
                <h2>Prediction Result:</h2>
                <p><strong>Predicted Class:</strong> ${prediction}</p>
                <p><strong>Confidence:</strong> ${confidence}%</p>
                ${probabilitiesHtml}
            `;
            predictionResultDiv.style.display = 'block';
            showMessage(successMessage, data.message, 'success');

            // After a successful upload and display, refresh the history
            const predictionsHistoryDiv = document.getElementById('predictionsHistory');
            if (predictionsHistoryDiv) { // Ensure the element exists before calling
                fetchAndDisplayPredictions(predictionsHistoryDiv);
            }

        } else {
            showMessage(errorMessage, data.message || 'Prediction failed', 'error');
            if (response.status === 401) { // Unauthorized
                removeToken();
                setTimeout(() => {
                    window.location.hash = '#login';
                }, 1000);
            }
        }
    } catch (error) {
        console.error('Upload fetch error:', error);
        showMessage(errorMessage, 'Network error during upload. Is backend/ML API running?', 'error');
    } finally {
        showLoading(false);
        uploadButton.disabled = false;
    }
}

function updateAuthLinks() {
    authLinksContainer.innerHTML = '';
    if (getToken()) {
        authLinksContainer.innerHTML = `
            <a href="#dashboard">Dashboard</a>
            <button id="logoutButton">Logout</button>
        `;
        document.getElementById('logoutButton').addEventListener('click', handleLogout);
    } else {
        authLinksContainer.innerHTML = `
            <a href="#login">Login</a>
            <a href="#register">Register</a>
        `;
    }
}

function handleLogout() {
    removeToken();
    updateAuthLinks();
    window.location.hash = '#login';
    showMessage(successMessage, 'Logged out successfully!', 'success');
}


// --- Router Logic ---
function router() {
    const hash = window.location.hash;
    updateAuthLinks(); // Always update nav links when route changes

    if (hash === '#register') {
        renderRegisterPage();
    } else if (hash === '#login' || !getToken()) {
        renderLoginPage();
    } else if (hash === '#dashboard') {
        renderDashboardPage();
    } else {
        // Default: if no hash or invalid hash and logged in, go to dashboard
        // if not logged in, go to login
        if (getToken()) {
            window.location.hash = '#dashboard';
        } else {
            window.location.hash = '#login';
        }
    }
    // Clear messages on route change
    errorMessage.style.display = 'none';
    successMessage.style.display = 'none';
}

// Listen for hash changes
window.addEventListener('hashchange', router);

// Initial route load
document.addEventListener('DOMContentLoaded', router);


async function fetchAndDisplayPredictions(historyDivElement) {
    showLoading(true);
    historyDivElement.innerHTML = '<p>Loading past predictions...</p>'; // Show loading message

    const token = getToken();
    if (!token) {
        historyDivElement.innerHTML = '<p>Please log in to see your prediction history.</p>';
        showLoading(false);
        return;
    }

    try {
        const response = await fetch(`${BACKEND_URL}/api/predictions`, {
            method: 'GET',
            headers: {
                'x-auth-token': token
            }
        });

        const predictions = await response.json();

        if (response.ok) {
            if (predictions.length === 0) {
                historyDivElement.innerHTML = '<p>You have no past predictions yet. Upload an image!</p>';
            } else {
                let historyHtml = '<ul class="prediction-list">';
                predictions.forEach(p => {
                    // Ensure p.createdAt exists before creating Date object
                    const date = p.createdAt ? new Date(p.createdAt).toLocaleDateString() : 'N/A';
                    const time = p.createdAt ? new Date(p.createdAt).toLocaleTimeString() : 'N/A';
                    historyHtml += `
                        <li>
                            <strong>${p.predictedClass || 'Unknown Class'}</strong>
                            (Confidence: ${(typeof p.confidence === 'number' ? (p.confidence * 100).toFixed(2) : 'N/A')}%)
                            <br>
                            <small>Uploaded: ${p.originalFileName || 'Unknown File'} on ${date} at ${time}</small>
                        </li>
                    `;
                });
                historyHtml += '</ul>';
                historyDivElement.innerHTML = historyHtml;
            }
        } else {
            showMessage(errorMessage, predictions.message || 'Failed to fetch prediction history', 'error');
            historyDivElement.innerHTML = '<p>Error loading history.</p>';
            if (response.status === 401) {
                removeToken();
                setTimeout(() => { window.location.hash = '#login'; }, 1000);
            }
        }
    } catch (error) {
        console.error('Fetch predictions error:', error);
        showMessage(errorMessage, 'Network error fetching prediction history. Is backend running?', 'error');
        historyDivElement.innerHTML = '<p>Error loading history.</p>';
    } finally {
        showLoading(false);
    }
}