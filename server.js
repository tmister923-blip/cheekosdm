const express = require('express');
const multer = require('multer');
const cors = require('cors');
const http = require('http');
const socketIo = require('socket.io');
const path = require('path');
const fs = require('fs');
const axios = require('axios');

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static('public'));

// Create uploads directory if it doesn't exist
const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir);
}

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'uploads/');
  },
  filename: (req, file, cb) => {
    cb(null, Date.now() + '-' + file.originalname);
  }
});

const upload = multer({ 
  storage: storage,
  fileFilter: (req, file, cb) => {
    // Accept only image files
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are allowed!'), false);
    }
  },
  limits: {
    fileSize: 8 * 1024 * 1024 // 8MB limit
  }
});

// Global variables
let scheduler = null;
let isAuthenticated = false;
let currentConfig = {
  token: '',
  channelId: '',
  message: '',
  images: [],
  timer: 0
};

// Discord API base URL
const DISCORD_API_BASE = 'https://discord.com/api/v10';

// Authentication endpoint
app.post('/api/auth', async (req, res) => {
  try {
    const { token } = req.body;
    
    if (!token) {
      return res.status(400).json({ success: false, message: 'Discord token is required' });
    }

    // Test the token by getting user info
    try {
      const response = await axios.get(`${DISCORD_API_BASE}/users/@me`, {
        headers: {
          'Authorization': token,
          'Content-Type': 'application/json'
        }
      });

      if (response.data) {
        isAuthenticated = true;
        currentConfig.token = token;
        
        io.emit('auth-success', {
          user: `${response.data.username}#${response.data.discriminator}`,
          userId: response.data.id
        });
        
        res.json({ success: true, message: 'Discord authentication successful' });
      } else {
        throw new Error('Invalid response from Discord API');
      }
    } catch (apiError) {
      console.error('Discord API error:', apiError.response?.data || apiError.message);
      isAuthenticated = false;
      res.status(400).json({ 
        success: false, 
        message: 'Invalid Discord token or API error'
      });
    }
  } catch (error) {
    console.error('Auth error:', error);
    isAuthenticated = false;
    res.status(400).json({ 
      success: false, 
      message: 'Authentication failed'
    });
  }
});

// Set channel ID
app.post('/api/channel', async (req, res) => {
  const { channelId } = req.body;
  
  if (!channelId || !/^\d{17,19}$/.test(channelId)) {
    return res.status(400).json({ success: false, message: 'Invalid channel ID' });
  }

  currentConfig.channelId = channelId;
  
  // Verify channel exists using Discord API
  if (isAuthenticated) {
    try {
      const response = await axios.get(`${DISCORD_API_BASE}/channels/${channelId}`, {
        headers: {
          'Authorization': currentConfig.token,
          'Content-Type': 'application/json'
        }
      });

      if (response.data) {
        io.emit('channel-set', { 
          channelId, 
          channelName: response.data.name,
          channelType: response.data.type
        });
        res.json({ 
          success: true, 
          message: `Channel set to #${response.data.name}`,
          channelName: response.data.name
        });
      } else {
        res.status(400).json({ success: false, message: 'Channel not found' });
      }
    } catch (apiError) {
      console.error('Channel API error:', apiError.response?.data || apiError.message);
      res.status(400).json({ success: false, message: 'Channel not found or no access' });
    }
  } else {
    res.json({ success: true, message: 'Channel ID set (will verify after authentication)' });
  }
});

// Set message content
app.post('/api/message', (req, res) => {
  const { message } = req.body;
  currentConfig.message = message || '';
  res.json({ success: true, message: 'Message content updated' });
});

// Upload images
app.post('/api/upload', upload.array('images', 10), (req, res) => {
  try {
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ success: false, message: 'No files uploaded' });
    }

    const uploadedFiles = req.files.map(file => ({
      filename: file.filename,
      originalname: file.originalname,
      path: file.path,
      size: file.size
    }));

    currentConfig.images = [...currentConfig.images, ...uploadedFiles];
    
    io.emit('images-uploaded', { 
      files: uploadedFiles,
      totalImages: currentConfig.images.length
    });

    res.json({ 
      success: true, 
      message: `${uploadedFiles.length} image(s) uploaded successfully`,
      files: uploadedFiles
    });
  } catch (error) {
    console.error('Upload error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// Remove image
app.delete('/api/image/:filename', (req, res) => {
  const { filename } = req.params;
  
  const imageIndex = currentConfig.images.findIndex(img => img.filename === filename);
  if (imageIndex === -1) {
    return res.status(404).json({ success: false, message: 'Image not found' });
  }

  // Remove file from filesystem
  const imagePath = currentConfig.images[imageIndex].path;
  if (fs.existsSync(imagePath)) {
    fs.unlinkSync(imagePath);
  }

  // Remove from config
  currentConfig.images.splice(imageIndex, 1);
  
  io.emit('image-removed', { filename, remainingImages: currentConfig.images.length });
  res.json({ success: true, message: 'Image removed successfully' });
});

// Set timer
app.post('/api/timer', (req, res) => {
  const { timer } = req.body;
  
  if (timer < 0) {
    return res.status(400).json({ success: false, message: 'Timer must be 0 or positive' });
  }

  currentConfig.timer = parseInt(timer);
  res.json({ 
    success: true, 
    message: `Timer set to ${currentConfig.timer} seconds`,
    timer: currentConfig.timer
  });
});

// Send test message
app.post('/api/test', async (req, res) => {
  try {
    if (!isAuthenticated) {
      return res.status(400).json({ success: false, message: 'Not authenticated' });
    }

    if (!currentConfig.channelId) {
      return res.status(400).json({ success: false, message: 'No channel set' });
    }

    // Prepare form data for message with files
    const FormData = require('form-data');
    const form = new FormData();
    
    form.append('content', currentConfig.message || 'Test message');
    
    // Add files if any
    currentConfig.images.forEach((img, index) => {
      if (fs.existsSync(img.path)) {
        form.append(`files[${index}]`, fs.createReadStream(img.path), {
          filename: img.originalname,
          contentType: 'image/*'
        });
      }
    });

    // Send message via Discord API
    const response = await axios.post(
      `${DISCORD_API_BASE}/channels/${currentConfig.channelId}/messages`,
      form,
      {
        headers: {
          'Authorization': currentConfig.token,
          ...form.getHeaders()
        }
      }
    );

    if (response.data) {
      io.emit('message-sent', {
        messageId: response.data.id,
        channelId: currentConfig.channelId,
        timestamp: new Date().toISOString()
      });

      res.json({ 
        success: true, 
        message: `Test message sent successfully`,
        messageId: response.data.id
      });
    } else {
      throw new Error('No response data from Discord API');
    }
  } catch (error) {
    console.error('Send message error:', error.response?.data || error.message);
    res.status(500).json({ 
      success: false, 
      message: error.response?.data?.message || error.message 
    });
  }
});

// Start scheduler
app.post('/api/start', (req, res) => {
  if (scheduler) {
    return res.status(400).json({ success: false, message: 'Scheduler already running' });
  }

  if (!isAuthenticated) {
    return res.status(400).json({ success: false, message: 'Not authenticated' });
  }

  if (!currentConfig.channelId) {
    return res.status(400).json({ success: false, message: 'No channel set' });
  }

  if (!currentConfig.message && currentConfig.images.length === 0) {
    return res.status(400).json({ success: false, message: 'No message content or images' });
  }

  if (currentConfig.timer <= 0) {
    return res.status(400).json({ success: false, message: 'Timer not set or invalid' });
  }

  // Start scheduler
  scheduler = setInterval(async () => {
    try {
      // Prepare form data for message with files
      const FormData = require('form-data');
      const form = new FormData();
      
      form.append('content', currentConfig.message || '');
      
      // Add files if any
      currentConfig.images.forEach((img, index) => {
        if (fs.existsSync(img.path)) {
          form.append(`files[${index}]`, fs.createReadStream(img.path), {
            filename: img.originalname,
            contentType: 'image/*'
          });
        }
      });

      // Send message via Discord API
      const response = await axios.post(
        `${DISCORD_API_BASE}/channels/${currentConfig.channelId}/messages`,
        form,
        {
          headers: {
            'Authorization': currentConfig.token,
            ...form.getHeaders()
          }
        }
      );

      if (response.data) {
        io.emit('scheduled-message-sent', {
          channelId: currentConfig.channelId,
          messageId: response.data.id,
          timestamp: new Date().toISOString()
        });
      }
    } catch (error) {
      console.error('Scheduled message error:', error.response?.data || error.message);
      io.emit('scheduler-error', { 
        message: error.response?.data?.message || error.message 
      });
    }
  }, currentConfig.timer * 1000);

  io.emit('scheduler-started', { 
    timer: currentConfig.timer,
    nextRun: new Date(Date.now() + currentConfig.timer * 1000).toISOString()
  });

  res.json({ 
    success: true, 
    message: 'Scheduler started successfully',
    timer: currentConfig.timer
  });
});

// Stop scheduler
app.post('/api/stop', (req, res) => {
  if (scheduler) {
    clearInterval(scheduler);
    scheduler = null;
    io.emit('scheduler-stopped');
    res.json({ success: true, message: 'Scheduler stopped' });
  } else {
    res.status(400).json({ success: false, message: 'No scheduler running' });
  }
});

// Get current status
app.get('/api/status', (req, res) => {
  res.json({
    authenticated: isAuthenticated,
    user: null, // Will be set by client from auth-success event
    channelId: currentConfig.channelId,
    channelName: null, // Will be set by client from channel-set event
    message: currentConfig.message,
    images: currentConfig.images.length,
    timer: currentConfig.timer,
    schedulerRunning: scheduler !== null
  });
});

// Socket.IO connection handling
io.on('connection', (socket) => {
  console.log('Client connected:', socket.id);
  
  // Send current status to new client
  socket.emit('status-update', {
    authenticated: isAuthenticated,
    user: null, // Will be set by client from auth-success event
    channelId: currentConfig.channelId,
    channelName: null, // Will be set by client from channel-set event
    message: currentConfig.message,
    images: currentConfig.images.length,
    timer: currentConfig.timer,
    schedulerRunning: scheduler !== null
  });

  socket.on('disconnect', () => {
    console.log('Client disconnected:', socket.id);
  });
});

// Serve the main page
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

const PORT = process.env.PORT || 3000;
const HOST = process.env.HOST || '0.0.0.0';

server.listen(PORT, HOST, () => {
  console.log(`🚀 Discord Scheduler running on http://${HOST}:${PORT}`);
  if (process.env.NODE_ENV === 'production') {
    console.log(`🌐 Production deployment ready!`);
  } else {
    console.log(`📱 Open your browser and navigate to http://localhost:${PORT}`);
  }
});

// Graceful shutdown
process.on('SIGINT', async () => {
  console.log('\n🛑 Shutting down gracefully...');
  
  if (scheduler) {
    clearInterval(scheduler);
  }
  
  server.close(() => {
    console.log('✅ Server closed');
    process.exit(0);
  });
});
