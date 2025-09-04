const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const cookieParser = require('cookie-parser');
const path = require('path');
const logger = require('./utils/logger');

// Create Express app
const app = express();
const server = http.createServer(app);

// Socket.IO setup with CORS
const io = socketIo(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"],
    credentials: true
  }
});

// Set IO instance in messaging worker to avoid circular dependency
const { setIO } = require('./utils/messagingWorker');
setIO(io);

// Security middleware
app.use(helmet());
app.use(cors({
  origin: true,
  credentials: true
}));

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
  message: 'Too many requests from this IP, please try again later.'
});
app.use('/api/', limiter);

// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(cookieParser());

// Logging middleware
app.use((req, res, next) => {
  logger.info(`${req.method} ${req.path} - ${req.ip}`);
  next();
});

// Routes
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/servers', require('./routes/serverRoutes'));
app.use('/api/messaging', require('./routes/messagingRoutes'));

// Serve the professional web application
app.get('/', (req, res) => {
  res.send(`
    <!DOCTYPE html>
    <html lang="en">
    <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>Server Manager Pro - Professional Web-Based Server Management</title>
        <link href="https://fonts.googleapis.com/css2?family=Roboto:wght@300;400;500;700&display=swap" rel="stylesheet">
        <link href="https://fonts.googleapis.com/icon?family=Material+Icons" rel="stylesheet">
        <style>
            * { margin: 0; padding: 0; box-sizing: border-box; }
            body { 
                font-family: 'Roboto', sans-serif; 
                background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
                min-height: 100vh;
                color: #333;
            }
            .container { max-width: 1200px; margin: 0 auto; padding: 20px; }
            .header { 
                background: rgba(255,255,255,0.95); 
                backdrop-filter: blur(10px);
                padding: 30px; 
                border-radius: 15px; 
                margin-bottom: 30px; 
                text-align: center;
                box-shadow: 0 8px 32px rgba(0,0,0,0.1);
            }
            .header h1 { 
                color: #2196F3; 
                font-size: 2.5rem; 
                font-weight: 700; 
                margin-bottom: 10px;
            }
            .header p { 
                color: #666; 
                font-size: 1.1rem; 
                margin-bottom: 20px;
            }
            .auth-section {
                background: rgba(255,255,255,0.95);
                backdrop-filter: blur(10px);
                padding: 40px;
                border-radius: 15px;
                margin-bottom: 30px;
                box-shadow: 0 8px 32px rgba(0,0,0,0.1);
            }
            .auth-tabs {
                display: flex;
                margin-bottom: 30px;
                border-radius: 10px;
                overflow: hidden;
                box-shadow: 0 2px 10px rgba(0,0,0,0.1);
            }
            .auth-tab {
                flex: 1;
                padding: 15px 20px;
                background: #f5f5f5;
                border: none;
                cursor: pointer;
                font-size: 1rem;
                font-weight: 500;
                transition: all 0.3s ease;
            }
            .auth-tab.active {
                background: linear-gradient(45deg, #2196F3 30%, #21CBF3 90%);
                color: white;
            }
            .auth-form {
                display: block;
                margin-bottom: 30px;
                padding: 25px;
                background: rgba(0,0,0,0.05);
                border-radius: 10px;
                border: 2px solid transparent;
                transition: all 0.3s ease;
            }
            .auth-form.active {
                background: white;
                border-color: #2196F3;
                box-shadow: 0 5px 20px rgba(33, 150, 243, 0.2);
            }
            .form-group {
                margin-bottom: 20px;
            }
            .form-group label {
                display: block;
                margin-bottom: 8px;
                font-weight: 500;
                color: #333;
            }
            .form-group input, .form-group textarea {
                width: 100%;
                padding: 12px 15px;
                border: 2px solid #e0e0e0;
                border-radius: 8px;
                font-size: 1rem;
                transition: border-color 0.3s ease;
            }
            .form-group input:focus, .form-group textarea:focus {
                outline: none;
                border-color: #2196F3;
            }
            .btn {
                background: linear-gradient(45deg, #2196F3 30%, #21CBF3 90%);
                color: white;
                padding: 15px 30px;
                border: none;
                border-radius: 8px;
                font-size: 1rem;
                font-weight: 500;
                cursor: pointer;
                transition: transform 0.3s ease;
                box-shadow: 0 3px 15px rgba(33, 150, 243, 0.3);
            }
            .btn:hover {
                transform: translateY(-2px);
                box-shadow: 0 5px 25px rgba(33, 150, 243, 0.4);
            }
            .btn:disabled {
                opacity: 0.6;
                cursor: not-allowed;
                transform: none;
            }
            .dashboard {
                display: none;
                background: rgba(255,255,255,0.95);
                backdrop-filter: blur(10px);
                padding: 30px;
                border-radius: 15px;
                box-shadow: 0 8px 32px rgba(0,0,0,0.1);
            }
            .dashboard.active {
                display: block;
            }
            .dashboard-header {
                display: flex;
                justify-content: space-between;
                align-items: center;
                margin-bottom: 30px;
                padding-bottom: 20px;
                border-bottom: 2px solid #f0f0f0;
            }
            .user-info {
                display: flex;
                align-items: center;
                gap: 15px;
            }
            .user-avatar {
                width: 50px;
                height: 50px;
                border-radius: 50%;
                background: linear-gradient(45deg, #2196F3 30%, #21CBF3 90%);
                display: flex;
                align-items: center;
                justify-content: center;
                color: white;
                font-weight: bold;
                font-size: 1.2rem;
            }
            .servers-grid {
                display: grid;
                grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
                gap: 20px;
                margin-top: 20px;
            }
            .server-card {
                background: white;
                padding: 20px;
                border-radius: 10px;
                box-shadow: 0 4px 15px rgba(0,0,0,0.1);
                transition: transform 0.3s ease;
            }
            .server-card:hover {
                transform: translateY(-5px);
            }
            .server-status {
                padding: 4px 12px;
                border-radius: 15px;
                font-size: 0.8rem;
                font-weight: 500;
                display: inline-block;
                margin-bottom: 10px;
            }
            .status-running { background: #e8f5e8; color: #2e7d32; }
            .status-stopped { background: #fff3e0; color: #f57c00; }
            .server-actions {
                display: flex;
                gap: 10px;
                margin-top: 15px;
            }
            .btn-small {
                padding: 8px 15px;
                font-size: 0.9rem;
                border-radius: 5px;
                border: none;
                cursor: pointer;
                font-weight: 500;
                transition: all 0.3s ease;
            }
            .btn-start { background: #4CAF50; color: white; }
            .btn-stop { background: #FF9800; color: white; }
            .btn-delete { background: #f44336; color: white; }
            .btn-console { background: #2196F3; color: white; }
            .alert {
                padding: 15px;
                border-radius: 8px;
                margin-bottom: 20px;
                display: none;
            }
            .alert.show { display: block; }
            .alert-success { background: #e8f5e8; color: #2e7d32; border-left: 4px solid #4CAF50; }
            .alert-error { background: #ffebee; color: #c62828; border-left: 4px solid #f44336; }
            .features {
                display: grid;
                grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
                gap: 20px;
                margin-top: 30px;
            }
            .feature {
                background: rgba(255,255,255,0.1);
                backdrop-filter: blur(10px);
                padding: 25px;
                border-radius: 10px;
                text-align: center;
                color: white;
            }
            .feature-icon {
                font-size: 3rem;
                margin-bottom: 15px;
                color: #21CBF3;
            }
            
            /* Mobile Responsive Design */
            @media (max-width: 768px) {
                .container { padding: 10px; }
                
                .header h1 { font-size: 1.8rem; }
                .header p { font-size: 1rem; }
                
                .auth-section { padding: 20px; }
                .auth-tabs { flex-direction: column; }
                .auth-tab { 
                    padding: 12px; 
                    font-size: 0.9rem;
                    border-radius: 8px;
                    margin-bottom: 5px;
                }
                
                .btn { 
                    padding: 12px 20px; 
                    font-size: 0.9rem;
                    width: 100%;
                }
                .btn-small { 
                    padding: 6px 12px;
                    font-size: 0.8rem;
                }
                
                .dashboard-header { 
                    flex-direction: column; 
                    gap: 15px;
                    text-align: center;
                }
                
                .user-info { 
                    flex-direction: column;
                    text-align: center;
                    gap: 10px;
                }
                
                .servers-grid { 
                    grid-template-columns: 1fr;
                    gap: 15px;
                }
                
                .server-actions { 
                    flex-direction: column;
                    gap: 8px;
                }
                .server-actions .btn-small {
                    width: 100%;
                }
                
                .features { 
                    grid-template-columns: 1fr;
                    gap: 15px;
                }
                
                .feature { 
                    padding: 20px;
                }
                .feature-icon { 
                    font-size: 2rem;
                }
            }
            
            @media (max-width: 480px) {
                .header h1 { font-size: 1.5rem; }
                .auth-section { padding: 15px; }
                .dashboard { padding: 15px; }
                .form-group input, .form-group textarea {
                    padding: 10px;
                    font-size: 0.9rem;
                }
            }
        </style>
    </head>
    <body>
        <div class="container">
            <!-- Header -->
            <div class="header">
                <h1>🚀 Server Manager Pro</h1>
                <p>Professional Web-Based Server Management Platform</p>
                <p><strong>Handle 10,000+ Users • Enterprise Security • Real-time Monitoring</strong></p>
            </div>

            <!-- Alert Messages -->
            <div id="alert" class="alert">
                <span id="alert-message"></span>
            </div>

            <!-- Authentication Section -->
            <div id="auth-section" class="auth-section">
                <!-- Login Form -->
                <div id="login-form" class="auth-form active">
                    <h2 style="margin-bottom: 20px;">Welcome Back</h2>
                    <form onsubmit="handleLogin(event)">
                        <div class="form-group">
                            <label>Email Address</label>
                            <input type="email" id="login-email" required placeholder="Enter your email">
                        </div>
                        <div class="form-group">
                            <label>Password</label>
                            <input type="password" id="login-password" required placeholder="Enter your password">
                        </div>
                        <button type="submit" class="btn" id="login-btn">Sign In</button>
                    </form>
                    
                    <div style="text-align: center; margin-top: 20px;">
                        <p style="margin-bottom: 15px; color: #666;">Don't have an account?</p>
                        <a href="#" onclick="document.getElementById('auth-section').style.display='none'; document.getElementById('signup-form').style.display='block'; return false;" class="btn" style="background: #4CAF50; color: white; text-decoration: none; display: inline-block; padding: 15px 30px; border-radius: 8px;">Create Account</a>
                    </div>
                </div>
            </div>

            <!-- Create Account Page -->
            <div id="signup-form" class="auth-section" style="display: none;">
                <div style="text-align: center; margin-bottom: 30px;">
                    <h1 style="color: #4CAF50; margin-bottom: 10px;">🚀 Create New Account</h1>
                    <p style="color: #666;">Join Server Manager Pro - It's Free!</p>
                </div>
                
                <form id="registration-form" onsubmit="submitSignup(event)">
                    <div class="form-group">
                        <label>Full Name *</label>
                        <input type="text" id="signup-name" required placeholder="Enter your full name" style="width: 100%; padding: 12px; border: 1px solid #ddd; border-radius: 5px;">
                    </div>
                    <div class="form-group">
                        <label>Email Address *</label>
                        <input type="email" id="signup-email" required placeholder="Enter your email address" style="width: 100%; padding: 12px; border: 1px solid #ddd; border-radius: 5px;">
                    </div>
                    <div class="form-group">
                        <label>Password * (minimum 6 characters)</label>
                        <input type="password" id="signup-password" required placeholder="Create a strong password" minlength="6" style="width: 100%; padding: 12px; border: 1px solid #ddd; border-radius: 5px;">
                    </div>
                    <div class="form-group">
                        <label>Confirm Password *</label>
                        <input type="password" id="signup-confirm-password" required placeholder="Confirm your password" style="width: 100%; padding: 12px; border: 1px solid #ddd; border-radius: 5px;">
                    </div>
                    
                    <button type="submit" class="btn" id="signup-submit-btn" style="width: 100%; margin-bottom: 15px; background: #4CAF50; padding: 15px;">
                        Create My Account
                    </button>
                    
                    <a href="#" onclick="document.getElementById('signup-form').style.display='none'; document.getElementById('auth-section').style.display='block'; return false;" class="btn" style="background: #666; color: white; text-decoration: none; display: block; text-align: center; width: 100%; padding: 12px; border-radius: 5px;">Back to Login</a>
                </form>
            </div>

            <!-- Dashboard -->
            <div id="dashboard" class="dashboard">
                <div class="dashboard-header">
                    <div class="user-info">
                        <div class="user-avatar" id="user-avatar">A</div>
                        <div>
                            <h3 id="user-name">Loading...</h3>
                            <p id="user-email" style="color: #666; margin: 0;">Loading...</p>
                        </div>
                    </div>
                    <div style="display: flex; gap: 15px;">
                        <button class="btn" onclick="showCreateServer()">+ Create Server</button>
                        <button class="btn" style="background: #f44336;" onclick="logout()">Logout</button>
                    </div>
                </div>

                <div id="servers-list">
                    <h3>Your Messaging Servers</h3>
                    <div id="servers-grid" class="servers-grid">
                        <!-- Servers will be loaded here -->
                    </div>
                </div>
            </div>

            <!-- Server Creation Form -->
            <div id="create-server" class="auth-section" style="display: none;">
                <h2 style="margin-bottom: 20px;">Create New Messaging Server</h2>
                <form onsubmit="handleCreateServer(event)">
                    <div class="form-group">
                        <label>Server Name</label>
                        <input type="text" id="server-name" required placeholder="e.g., Marketing Campaign Server">
                    </div>
                    <div class="form-group">
                        <label>Facebook Cookie (JSON)</label>
                        <textarea id="server-cookie" rows="4" required placeholder='[{"key":"c_user","value":"...","domain":".facebook.com"}]'></textarea>
                    </div>
                    <div class="form-group">
                        <label>Group TID</label>
                        <input type="text" id="server-group" required placeholder="Facebook Group Thread ID">
                    </div>
                    <div class="form-group">
                        <label>Message File (.txt)</label>
                        <input type="file" id="server-file" accept=".txt" required>
                    </div>
                    <div class="form-group">
                        <label>Speed (messages per minute)</label>
                        <input type="number" id="server-speed" min="1" max="100" value="10" required>
                    </div>
                    <div style="display: flex; gap: 15px;">
                        <button type="button" class="btn" style="background: #666;" onclick="showDashboard()">Cancel</button>
                        <button type="submit" class="btn" id="create-btn">Create & Launch Server</button>
                    </div>
                </form>
            </div>

            <!-- Features Section -->
            <div class="features">
                <div class="feature">
                    <div class="feature-icon">🔒</div>
                    <h3>Enterprise Security</h3>
                    <p>Bank-level encryption for all credentials and data</p>
                </div>
                <div class="feature">
                    <div class="feature-icon">⚡</div>
                    <h3>High Performance</h3>
                    <p>Handle 10,000+ concurrent users without issues</p>
                </div>
                <div class="feature">
                    <div class="feature-icon">📊</div>
                    <h3>Real-time Monitoring</h3>
                    <p>Live console monitoring and instant notifications</p>
                </div>
                <div class="feature">
                    <div class="feature-icon">🚀</div>
                    <h3>Professional Interface</h3>
                    <p>Modern, intuitive dashboard built for power users</p>
                </div>
            </div>
        </div>

        <script>
            let currentUser = null;
            let userServers = [];

            // Check if user is logged in on page load
            window.onload = function() {
                const token = localStorage.getItem('token');
                if (token) {
                    fetchUserData();
                }
                
                // Add event listeners for Create Account system
                setupCreateAccountSystem();
            };

            function setupCreateAccountSystem() {
                // Show signup form button
                const showSignupBtn = document.getElementById('show-signup-btn');
                if (showSignupBtn) {
                    showSignupBtn.addEventListener('click', function() {
                        showSignupForm();
                    });
                }

                // Back to login button
                const backToLoginBtn = document.getElementById('back-to-login-btn');
                if (backToLoginBtn) {
                    backToLoginBtn.addEventListener('click', function() {
                        showLoginForm();
                    });
                }
            }

            function showSignupForm() {
                console.log('Showing signup form...');
                const authSection = document.getElementById('auth-section');
                const signupForm = document.getElementById('signup-form');
                
                if (authSection && signupForm) {
                    authSection.style.display = 'none';
                    signupForm.style.display = 'block';
                    
                    // Clear form
                    document.getElementById('signup-name').value = '';
                    document.getElementById('signup-email').value = '';
                    document.getElementById('signup-password').value = '';
                    document.getElementById('signup-confirm-password').value = '';
                    
                    console.log('Signup form displayed successfully');
                }
            }

            function showLoginForm() {
                console.log('Showing login form...');
                const authSection = document.getElementById('auth-section');
                const signupForm = document.getElementById('signup-form');
                
                if (authSection && signupForm) {
                    signupForm.style.display = 'none';
                    authSection.style.display = 'block';
                    
                    console.log('Login form displayed successfully');
                }
            }

            function submitSignup(event) {
                event.preventDefault();
                
                const name = document.getElementById('signup-name').value.trim();
                const email = document.getElementById('signup-email').value.trim();
                const password = document.getElementById('signup-password').value;
                const confirmPassword = document.getElementById('signup-confirm-password').value;
                
                // Validation
                if (!name) {
                    showAlert('Please enter your full name', 'error');
                    return;
                }
                
                if (!email) {
                    showAlert('Please enter your email address', 'error');
                    return;
                }
                
                if (password.length < 6) {
                    showAlert('Password must be at least 6 characters long', 'error');
                    return;
                }
                
                if (password !== confirmPassword) {
                    showAlert('Passwords do not match', 'error');
                    return;
                }
                
                // Call registration API
                handleCreateAccount({ name, email, password });
            }

            function showAlert(message, type = 'success') {
                const alert = document.getElementById('alert');
                const alertMessage = document.getElementById('alert-message');
                
                alertMessage.textContent = message;
                alert.className = 'alert show alert-' + type;
                
                setTimeout(() => {
                    alert.classList.remove('show');
                }, 5000);
            }

            function showCreateAccount() {
                console.log('Create Account button clicked!');
                
                try {
                    // Hide auth section with validation
                    const authSection = document.getElementById('auth-section');
                    const createAccountPage = document.getElementById('create-account-page');
                    
                    if (authSection && createAccountPage) {
                        authSection.style.display = 'none';
                        createAccountPage.style.display = 'block';
                        
                        // Clear form data
                        const inputs = createAccountPage.querySelectorAll('input');
                        inputs.forEach(input => {
                            input.value = '';
                            input.classList.remove('error');
                        });
                        
                        // Focus on first input
                        const firstInput = createAccountPage.querySelector('input');
                        if (firstInput) {
                            setTimeout(() => firstInput.focus(), 100);
                        }
                        
                        console.log('Create Account page displayed successfully');
                        showAlert('Create Account form opened!', 'success');
                    } else {
                        console.error('Required elements not found');
                        showAlert('Error opening create account form', 'error');
                    }
                } catch (error) {
                    console.error('Error in showCreateAccount:', error);
                    showAlert('Error opening create account form', 'error');
                }
            }
            
            function showLoginPage() {
                console.log('Back to Login clicked!');
                
                try {
                    const createAccountPage = document.getElementById('create-account-page');
                    const authSection = document.getElementById('auth-section');
                    
                    if (createAccountPage && authSection) {
                        createAccountPage.style.display = 'none';
                        authSection.style.display = 'block';
                        
                        // Clear form data
                        const inputs = authSection.querySelectorAll('input');
                        inputs.forEach(input => {
                            input.value = '';
                            input.classList.remove('error');
                        });
                        
                        console.log('Login page displayed successfully');
                        showAlert('Returned to login page', 'success');
                    } else {
                        console.error('Required elements not found');
                    }
                } catch (error) {
                    console.error('Error in showLoginPage:', error);
                }
            }

            async function handleLogin(event) {
                event.preventDefault();
                const btn = document.getElementById('login-btn');
                btn.disabled = true;
                btn.textContent = 'Signing In...';

                try {
                    const response = await fetch('/api/auth/login', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                            email: document.getElementById('login-email').value,
                            password: document.getElementById('login-password').value
                        })
                    });

                    const data = await response.json();
                    
                    if (response.ok) {
                        localStorage.setItem('token', data.token);
                        localStorage.setItem('userId', data.user.id);
                        showAlert('Welcome back! Login successful.', 'success');
                        fetchUserData();
                    } else {
                        showAlert(data.message || 'Login failed', 'error');
                    }
                } catch (error) {
                    showAlert('Network error. Please try again.', 'error');
                } finally {
                    btn.disabled = false;
                    btn.textContent = 'Sign In';
                }
            }

            async function handleCreateAccount(userData) {
                const btn = document.getElementById('signup-submit-btn');
                if (btn) {
                    btn.disabled = true;
                    btn.textContent = 'Creating Account...';
                }

                try {
                    console.log('Sending registration request:', { name: userData.name, email: userData.email, password: '***' });

                    const response = await fetch('/api/auth/register', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                            name: userData.name,
                            email: userData.email,
                            password: userData.password
                        })
                    });

                    const data = await response.json();
                    console.log('Registration response:', data);
                    
                    if (response.ok) {
                        localStorage.setItem('token', data.token);
                        localStorage.setItem('userId', data.user.id);
                        localStorage.setItem('userEmail', data.user.email);
                        localStorage.setItem('userName', data.user.name);
                        
                        showAlert('🎉 Account created successfully! Welcome ' + data.user.name + '!', 'success');
                        
                        // Auto-navigate to dashboard
                        setTimeout(() => {
                            fetchUserData();
                        }, 2000);
                    } else {
                        showAlert(data.message || 'Registration failed', 'error');
                    }
                } catch (error) {
                    console.error('Registration error:', error);
                    showAlert('Network error. Please try again.', 'error');
                } finally {
                    if (btn) {
                        btn.disabled = false;
                        btn.textContent = 'Create My Account';
                    }
                }
            }

            async function fetchUserData() {
                try {
                    const token = localStorage.getItem('token');
                    const [profileRes, serversRes] = await Promise.all([
                        fetch('/api/auth/profile', {
                            headers: { 'Authorization': 'Bearer ' + token }
                        }),
                        fetch('/api/servers', {
                            headers: { 'Authorization': 'Bearer ' + token }
                        })
                    ]);

                    if (profileRes.ok && serversRes.ok) {
                        const profile = await profileRes.json();
                        const servers = await serversRes.json();
                        
                        currentUser = profile.profile;
                        userServers = servers;
                        
                        showDashboard();
                        updateUserInterface();
                        updateServersList();
                    } else {
                        localStorage.clear();
                        showAlert('Session expired. Please login again.', 'error');
                    }
                } catch (error) {
                    showAlert('Failed to load user data.', 'error');
                }
            }

            function updateUserInterface() {
                if (currentUser) {
                    document.getElementById('user-name').textContent = currentUser.name;
                    document.getElementById('user-email').textContent = currentUser.email;
                    document.getElementById('user-avatar').textContent = currentUser.name.charAt(0).toUpperCase();
                }
            }

            function updateServersList() {
                const grid = document.getElementById('servers-grid');
                
                if (userServers.length === 0) {
                    grid.innerHTML = '<div style="text-align: center; padding: 40px; color: #666;"><h3>No servers created yet</h3><p>Create your first messaging server to get started</p></div>';
                    return;
                }

                grid.innerHTML = userServers.map(server => 
                    '<div class="server-card">' +
                        '<h4>' + (server.name || 'Server ' + server.id) + '</h4>' +
                        '<div class="server-status status-' + server.status + '">' + server.status.toUpperCase() + '</div>' +
                        '<p><strong>Group:</strong> ' + server.groupTID + '</p>' +
                        '<p><strong>Speed:</strong> ' + server.speed + ' msgs/min</p>' +
                        '<p><strong>Messages:</strong> ' + (server.messages ? server.messages.length : 0) + ' loaded</p>' +
                        '<div class="server-actions">' +
                            (server.status === 'stopped' ? 
                                '<button class="btn-small btn-start" onclick="serverAction(' + server.id + ', \\'start\\')">Start</button>' :
                                '<button class="btn-small btn-stop" onclick="serverAction(' + server.id + ', \\'stop\\')">Stop</button>'
                            ) +
                            '<button class="btn-small btn-console" onclick="openConsole(' + server.id + ')">Console</button>' +
                            '<button class="btn-small btn-delete" onclick="deleteServer(' + server.id + ')">Delete</button>' +
                        '</div>' +
                    '</div>'
                ).join('');
            }

            async function serverAction(serverId, action) {
                try {
                    const token = localStorage.getItem('token');
                    const url = action === 'delete' ? '/api/servers/' + serverId : '/api/servers/' + serverId + '/' + action;
                    const method = action === 'delete' ? 'DELETE' : 'POST';
                    
                    const response = await fetch(url, {
                        method: method,
                        headers: { 'Authorization': 'Bearer ' + token }
                    });

                    if (response.ok) {
                        showAlert('Server ' + action + ' successful!', 'success');
                        fetchUserData(); // Refresh data
                    } else {
                        const data = await response.json();
                        showAlert(data.message || 'Action failed', 'error');
                    }
                } catch (error) {
                    showAlert('Network error. Please try again.', 'error');
                }
            }

            function deleteServer(serverId) {
                if (confirm('Are you sure you want to delete this server?')) {
                    serverAction(serverId, 'delete');
                }
            }

            function openConsole(serverId) {
                showAlert('Console monitoring feature will be available in the next update!', 'success');
            }

            async function handleCreateServer(event) {
                event.preventDefault();
                const btn = document.getElementById('create-btn');
                btn.disabled = true;
                btn.textContent = 'Creating Server...';

                try {
                    const formData = new FormData();
                    formData.append('serverName', document.getElementById('server-name').value);
                    formData.append('cookie', document.getElementById('server-cookie').value);
                    formData.append('groupTID', document.getElementById('server-group').value);
                    formData.append('messageFile', document.getElementById('server-file').files[0]);
                    formData.append('speed', document.getElementById('server-speed').value);

                    const response = await fetch('/api/servers', {
                        method: 'POST',
                        headers: { 'Authorization': 'Bearer ' + localStorage.getItem('token') },
                        body: formData
                    });

                    const data = await response.json();
                    
                    if (response.ok) {
                        showAlert('🚀 Server "' + document.getElementById('server-name').value + '" created successfully!', 'success');
                        document.getElementById('create-server').querySelector('form').reset();
                        fetchUserData();
                        showDashboard();
                    } else {
                        showAlert(data.message || 'Failed to create server', 'error');
                    }
                } catch (error) {
                    showAlert('Network error. Please try again.', 'error');
                } finally {
                    btn.disabled = false;
                    btn.textContent = 'Create & Launch Server';
                }
            }

            function showDashboard() {
                document.getElementById('auth-section').style.display = 'none';
                document.getElementById('create-server').style.display = 'none';
                document.getElementById('dashboard').classList.add('active');
            }

            function logout() {
                // Clear all stored data
                localStorage.clear();
                
                // Hide dashboard
                document.getElementById('dashboard').classList.remove('active');
                
                // Show auth section
                document.getElementById('auth-section').style.display = 'block';
                
                // Show login tab by default
                document.querySelectorAll('.auth-tab').forEach(t => t.classList.remove('active'));
                document.querySelector('.auth-tab[onclick*="login"]').classList.add('active');
                document.querySelectorAll('.auth-form').forEach(f => f.classList.remove('active'));
                document.getElementById('login-form').classList.add('active');
                
                // Reset form data
                document.querySelectorAll('input').forEach(input => input.value = '');
                
                showAlert('Logged out successfully!', 'success');
            }

            function showCreateServer() {
                document.getElementById('dashboard').classList.remove('active');
                document.getElementById('create-server').style.display = 'block';
            }

            function logout() {
                localStorage.clear();
                location.reload();
            }
        </script>
    </body>
    </html>
  `);
});

// Health check endpoint
app.get('/health', (req, res) => {
  res.status(200).json({ 
    status: 'OK', 
    timestamp: new Date().toISOString(),
    uptime: process.uptime()
  });
});

// Socket.IO connection handling
io.on('connection', (socket) => {
  logger.info(`Client connected: ${socket.id}`);
  
  socket.on('joinUser', (userId) => {
    socket.join(`user_${userId}`);
    logger.info(`User ${userId} joined their room`);
  });
  
  socket.on('joinServer', (serverId) => {
    socket.join(`server_${serverId}`);
    logger.info(`Client joined server room: ${serverId}`);
  });
  
  socket.on('disconnect', () => {
    logger.info(`Client disconnected: ${socket.id}`);
  });
});

// Error handling middleware
app.use((err, req, res, next) => {
  logger.error(err.stack);
  res.status(500).json({ 
    message: 'Something went wrong!',
    error: process.env.NODE_ENV === 'production' ? {} : err.stack
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ message: 'Route not found' });
});

module.exports = { app, server, io };