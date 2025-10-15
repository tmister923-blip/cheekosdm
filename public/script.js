// Socket.IO connection
const socket = io();

// DOM elements
const elements = {
    tokenInput: document.getElementById('token-input'),
    authBtn: document.getElementById('auth-btn'),
    channelInput: document.getElementById('channel-input'),
    channelBtn: document.getElementById('channel-btn'),
    messageInput: document.getElementById('message-input'),
    messageBtn: document.getElementById('message-btn'),
    fileInput: document.getElementById('file-input'),
    uploadArea: document.getElementById('upload-area'),
    imagePreview: document.getElementById('image-preview'),
    timerInput: document.getElementById('timer-input'),
    timerBtn: document.getElementById('timer-btn'),
    testBtn: document.getElementById('test-btn'),
    startBtn: document.getElementById('start-btn'),
    stopBtn: document.getElementById('stop-btn'),
    clearLogsBtn: document.getElementById('clear-logs'),
    logs: document.getElementById('logs'),
    statusElements: {
        auth: document.getElementById('auth-status'),
        channel: document.getElementById('channel-status'),
        message: document.getElementById('message-status'),
        images: document.getElementById('images-status'),
        timer: document.getElementById('timer-status'),
        scheduler: document.getElementById('scheduler-status')
    }
};

// State
let currentStatus = {
    authenticated: false,
    user: null,
    channelId: null,
    channelName: null,
    message: '',
    images: 0,
    timer: 0,
    schedulerRunning: false
};

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    setupEventListeners();
    addLog('🚀 Discord Scheduler initialized', 'info');
});

function setupEventListeners() {
    // Authentication
    elements.authBtn.addEventListener('click', authenticate);
    elements.tokenInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') authenticate();
    });

    // Channel
    elements.channelBtn.addEventListener('click', setChannel);
    elements.channelInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') setChannel();
    });

    // Message
    elements.messageBtn.addEventListener('click', saveMessage);
    elements.messageInput.addEventListener('input', () => {
        // Auto-save message as user types
        clearTimeout(window.messageTimeout);
        window.messageTimeout = setTimeout(saveMessage, 1000);
    });

    // File upload
    elements.uploadArea.addEventListener('click', () => elements.fileInput.click());
    elements.fileInput.addEventListener('change', handleFileUpload);
    
    // Drag and drop
    elements.uploadArea.addEventListener('dragover', handleDragOver);
    elements.uploadArea.addEventListener('dragleave', handleDragLeave);
    elements.uploadArea.addEventListener('drop', handleDrop);

    // Timer
    elements.timerBtn.addEventListener('click', setTimer);
    elements.timerInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') setTimer();
    });

    // Controls
    elements.testBtn.addEventListener('click', sendTestMessage);
    elements.startBtn.addEventListener('click', startScheduler);
    elements.stopBtn.addEventListener('click', stopScheduler);
    elements.clearLogsBtn.addEventListener('click', clearLogs);
}

// Authentication
async function authenticate() {
    const token = elements.tokenInput.value.trim();
    if (!token) {
        showNotification('Please enter your Discord token', 'error');
        return;
    }

    elements.authBtn.disabled = true;
    elements.authBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Authenticating...';

    try {
        const response = await fetch('/api/auth', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ token })
        });

        const data = await response.json();
        
        if (data.success) {
            showNotification('✅ Authentication successful!', 'success');
            addLog('🔐 Authenticated with Discord', 'success');
        } else {
            showNotification(`❌ ${data.message}`, 'error');
            addLog(`❌ Authentication failed: ${data.message}`, 'error');
        }
    } catch (error) {
        showNotification('❌ Network error during authentication', 'error');
        addLog(`❌ Network error: ${error.message}`, 'error');
    } finally {
        elements.authBtn.disabled = false;
        elements.authBtn.innerHTML = '<i class="fas fa-sign-in-alt"></i> Authenticate';
    }
}

// Channel
async function setChannel() {
    const channelId = elements.channelInput.value.trim();
    if (!channelId) {
        showNotification('Please enter a channel ID', 'error');
        return;
    }

    elements.channelBtn.disabled = true;
    elements.channelBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Setting...';

    try {
        const response = await fetch('/api/channel', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ channelId })
        });

        const data = await response.json();
        
        if (data.success) {
            showNotification(`✅ Channel set to #${data.channelName || channelId}`, 'success');
            addLog(`📍 Channel set: #${data.channelName || channelId}`, 'success');
        } else {
            showNotification(`❌ ${data.message}`, 'error');
            addLog(`❌ Channel error: ${data.message}`, 'error');
        }
    } catch (error) {
        showNotification('❌ Network error', 'error');
        addLog(`❌ Network error: ${error.message}`, 'error');
    } finally {
        elements.channelBtn.disabled = false;
        elements.channelBtn.innerHTML = '<i class="fas fa-check"></i> Set Channel';
    }
}

// Message
async function saveMessage() {
    const message = elements.messageInput.value.trim();
    
    try {
        const response = await fetch('/api/message', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ message })
        });

        const data = await response.json();
        
        if (data.success) {
            if (message) {
                addLog(`💬 Message saved: "${message.substring(0, 50)}${message.length > 50 ? '...' : ''}"`, 'success');
            } else {
                addLog('💬 Message cleared', 'info');
            }
        }
    } catch (error) {
        addLog(`❌ Error saving message: ${error.message}`, 'error');
    }
}

// File upload
function handleFileUpload(event) {
    const files = Array.from(event.target.files);
    uploadFiles(files);
}

function handleDragOver(event) {
    event.preventDefault();
    elements.uploadArea.classList.add('dragover');
}

function handleDragLeave(event) {
    event.preventDefault();
    elements.uploadArea.classList.remove('dragover');
}

function handleDrop(event) {
    event.preventDefault();
    elements.uploadArea.classList.remove('dragover');
    
    const files = Array.from(event.dataTransfer.files).filter(file => 
        file.type.startsWith('image/')
    );
    
    if (files.length > 0) {
        uploadFiles(files);
    } else {
        showNotification('Please drop only image files', 'warning');
    }
}

async function uploadFiles(files) {
    if (files.length === 0) return;

    const formData = new FormData();
    files.forEach(file => formData.append('images', file));

    try {
        const response = await fetch('/api/upload', {
            method: 'POST',
            body: formData
        });

        const data = await response.json();
        
        if (data.success) {
            showNotification(`✅ ${data.message}`, 'success');
            addLog(`📸 Uploaded ${files.length} image(s)`, 'success');
            updateImagePreview();
        } else {
            showNotification(`❌ ${data.message}`, 'error');
            addLog(`❌ Upload failed: ${data.message}`, 'error');
        }
    } catch (error) {
        showNotification('❌ Upload error', 'error');
        addLog(`❌ Upload error: ${error.message}`, 'error');
    }
}

async function removeImage(filename) {
    try {
        const response = await fetch(`/api/image/${filename}`, {
            method: 'DELETE'
        });

        const data = await response.json();
        
        if (data.success) {
            showNotification('✅ Image removed', 'success');
            addLog(`🗑️ Removed image: ${filename}`, 'info');
            updateImagePreview();
        } else {
            showNotification(`❌ ${data.message}`, 'error');
        }
    } catch (error) {
        showNotification('❌ Error removing image', 'error');
    }
}

async function updateImagePreview() {
    try {
        const response = await fetch('/api/status');
        const status = await response.json();
        
        if (status.images > 0) {
            // In a real implementation, you'd fetch the actual image list
            // For now, we'll just show the count
            addLog(`📸 Current images: ${status.images}`, 'info');
        }
    } catch (error) {
        console.error('Error updating image preview:', error);
    }
}

// Timer
async function setTimer() {
    const timer = parseInt(elements.timerInput.value);
    if (!timer || timer < 1) {
        showNotification('Please enter a valid timer (minimum 1 second)', 'error');
        return;
    }

    elements.timerBtn.disabled = true;
    elements.timerBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Setting...';

    try {
        const response = await fetch('/api/timer', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ timer })
        });

        const data = await response.json();
        
        if (data.success) {
            showNotification(`✅ Timer set to ${formatTime(timer)}`, 'success');
            addLog(`⏰ Timer set: ${formatTime(timer)}`, 'success');
        } else {
            showNotification(`❌ ${data.message}`, 'error');
        }
    } catch (error) {
        showNotification('❌ Network error', 'error');
    } finally {
        elements.timerBtn.disabled = false;
        elements.timerBtn.innerHTML = '<i class="fas fa-clock"></i> Set Timer';
    }
}

// Controls
async function sendTestMessage() {
    elements.testBtn.disabled = true;
    elements.testBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Sending...';

    try {
        const response = await fetch('/api/test', {
            method: 'POST'
        });

        const data = await response.json();
        
        if (data.success) {
            showNotification(`✅ ${data.message}`, 'success');
            addLog(`📤 Test message sent successfully`, 'success');
        } else {
            showNotification(`❌ ${data.message}`, 'error');
            addLog(`❌ Test message failed: ${data.message}`, 'error');
        }
    } catch (error) {
        showNotification('❌ Network error', 'error');
    } finally {
        elements.testBtn.disabled = false;
        elements.testBtn.innerHTML = '<i class="fas fa-paper-plane"></i> Send Test Message';
    }
}

async function startScheduler() {
    elements.startBtn.disabled = true;
    elements.startBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Starting...';

    try {
        const response = await fetch('/api/start', {
            method: 'POST'
        });

        const data = await response.json();
        
        if (data.success) {
            showNotification(`✅ ${data.message}`, 'success');
            addLog(`🚀 Scheduler started with ${formatTime(data.timer)} interval`, 'success');
        } else {
            showNotification(`❌ ${data.message}`, 'error');
            addLog(`❌ Failed to start scheduler: ${data.message}`, 'error');
        }
    } catch (error) {
        showNotification('❌ Network error', 'error');
    } finally {
        elements.startBtn.disabled = false;
        elements.startBtn.innerHTML = '<i class="fas fa-play"></i> Start Scheduler';
    }
}

async function stopScheduler() {
    elements.stopBtn.disabled = true;
    elements.stopBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Stopping...';

    try {
        const response = await fetch('/api/stop', {
            method: 'POST'
        });

        const data = await response.json();
        
        if (data.success) {
            showNotification(`✅ ${data.message}`, 'success');
            addLog(`⏹️ Scheduler stopped`, 'info');
        } else {
            showNotification(`❌ ${data.message}`, 'error');
        }
    } catch (error) {
        showNotification('❌ Network error', 'error');
    } finally {
        elements.stopBtn.disabled = false;
        elements.stopBtn.innerHTML = '<i class="fas fa-stop"></i> Stop Scheduler';
    }
}

// Logs
function addLog(message, type = 'info') {
    const timestamp = new Date().toLocaleTimeString();
    const logEntry = document.createElement('div');
    logEntry.className = `log-entry log-${type}`;
    logEntry.innerHTML = `
        <span class="log-timestamp">[${timestamp}]</span>
        <span class="log-message">${message}</span>
    `;
    
    elements.logs.appendChild(logEntry);
    elements.logs.scrollTop = elements.logs.scrollHeight;
}

function clearLogs() {
    elements.logs.innerHTML = '';
    addLog('📝 Logs cleared', 'info');
}

// Notifications
function showNotification(message, type = 'info') {
    const notification = document.createElement('div');
    notification.className = `notification ${type}`;
    notification.textContent = message;
    
    document.body.appendChild(notification);
    
    setTimeout(() => notification.classList.add('show'), 100);
    setTimeout(() => {
        notification.classList.remove('show');
        setTimeout(() => document.body.removeChild(notification), 300);
    }, 3000);
}

// Utility functions
function formatTime(seconds) {
    if (seconds < 60) return `${seconds} second${seconds !== 1 ? 's' : ''}`;
    if (seconds < 3600) return `${Math.floor(seconds / 60)} minute${Math.floor(seconds / 60) !== 1 ? 's' : ''}`;
    if (seconds < 86400) return `${Math.floor(seconds / 3600)} hour${Math.floor(seconds / 3600) !== 1 ? 's' : ''}`;
    return `${Math.floor(seconds / 86400)} day${Math.floor(seconds / 86400) !== 1 ? 's' : ''}`;
}

function updateStatus() {
    // Update status indicators
    elements.statusElements.auth.textContent = currentStatus.authenticated ? 
        `✅ ${currentStatus.user}` : '❌ Not Connected';
    elements.statusElements.auth.className = `status-value ${currentStatus.authenticated ? 'success' : 'error'}`;
    
    elements.statusElements.channel.textContent = currentStatus.channelName ? 
        `✅ #${currentStatus.channelName}` : '❌ Not Set';
    elements.statusElements.channel.className = `status-value ${currentStatus.channelName ? 'success' : 'error'}`;
    
    elements.statusElements.message.textContent = currentStatus.message ? 
        `✅ Set (${currentStatus.message.length} chars)` : '❌ Not Set';
    elements.statusElements.message.className = `status-value ${currentStatus.message ? 'success' : 'error'}`;
    
    elements.statusElements.images.textContent = currentStatus.images > 0 ? 
        `✅ ${currentStatus.images} image${currentStatus.images !== 1 ? 's' : ''}` : '❌ None';
    elements.statusElements.images.className = `status-value ${currentStatus.images > 0 ? 'success' : 'error'}`;
    
    elements.statusElements.timer.textContent = currentStatus.timer > 0 ? 
        `✅ ${formatTime(currentStatus.timer)}` : '❌ Not Set';
    elements.statusElements.timer.className = `status-value ${currentStatus.timer > 0 ? 'success' : 'error'}`;
    
    elements.statusElements.scheduler.textContent = currentStatus.schedulerRunning ? 
        '🟢 Running' : '🔴 Stopped';
    elements.statusElements.scheduler.className = `status-value ${currentStatus.schedulerRunning ? 'success' : 'error'}`;
}

// Socket.IO event handlers
socket.on('status-update', (status) => {
    currentStatus = status;
    updateStatus();
});

socket.on('auth-success', (data) => {
    currentStatus.authenticated = true;
    currentStatus.user = data.user;
    updateStatus();
    addLog(`🔐 Authenticated as ${data.user}`, 'success');
});

socket.on('auth-error', (data) => {
    currentStatus.authenticated = false;
    currentStatus.user = null;
    updateStatus();
    addLog(`❌ Auth error: ${data.message}`, 'error');
});

socket.on('channel-set', (data) => {
    currentStatus.channelId = data.channelId;
    currentStatus.channelName = data.channelName;
    updateStatus();
    addLog(`📍 Channel set: #${data.channelName}`, 'success');
});

socket.on('images-uploaded', (data) => {
    currentStatus.images += data.files.length;
    updateStatus();
    addLog(`📸 Uploaded ${data.files.length} image(s)`, 'success');
});

socket.on('image-removed', (data) => {
    currentStatus.images = data.remainingImages;
    updateStatus();
    addLog(`🗑️ Image removed`, 'info');
});

socket.on('scheduler-started', (data) => {
    currentStatus.schedulerRunning = true;
    updateStatus();
    addLog(`🚀 Scheduler started - next run in ${formatTime(data.timer)}`, 'success');
});

socket.on('scheduler-stopped', () => {
    currentStatus.schedulerRunning = false;
    updateStatus();
    addLog(`⏹️ Scheduler stopped`, 'info');
});

socket.on('scheduled-message-sent', (data) => {
    addLog(`📤 Scheduled message sent to #${data.channelName}`, 'success');
});

socket.on('scheduler-error', (data) => {
    addLog(`❌ Scheduler error: ${data.message}`, 'error');
});

socket.on('message-sent', (data) => {
    addLog(`📤 Message sent to #${data.channelName}`, 'success');
});

// Auto-refresh status every 5 seconds
setInterval(async () => {
    try {
        const response = await fetch('/api/status');
        const status = await response.json();
        currentStatus = status;
        updateStatus();
    } catch (error) {
        // Silently handle network errors
    }
}, 5000);
