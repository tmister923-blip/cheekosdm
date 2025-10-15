# Discord Scheduler - Render.com Deployment Guide

## 🚀 Deploy to Render.com

### Step 1: Upload to GitHub

Upload these files to a new GitHub repository:

**Required Files:**
- `package.json` - Dependencies and scripts
- `server.js` - Main server file
- `public/index.html` - Web interface
- `public/style.css` - Styling
- `public/script.js` - Frontend JavaScript
- `README.md` - Documentation
- `.gitignore` - Git ignore rules
- `render.yaml` - Render.com configuration (optional)

**Directory Structure:**
```
discord-scheduler/
├── package.json
├── server.js
├── .gitignore
├── render.yaml
├── README.md
├── DEPLOYMENT.md
└── public/
    ├── index.html
    ├── style.css
    └── script.js
```

### Step 2: Deploy on Render.com

1. **Go to Render.com** and sign up/login
2. **Click "New +"** → **"Web Service"**
3. **Connect your GitHub repository**
4. **Configure the service:**
   - **Name**: `discord-scheduler` (or any name you prefer)
   - **Environment**: `Node`
   - **Build Command**: `npm install`
   - **Start Command**: `npm start`
   - **Plan**: Free (or paid if you prefer)

5. **Click "Create Web Service"**

### Step 3: Environment Variables (Optional)

If you want to set any environment variables in Render:
- Go to your service dashboard
- Click "Environment"
- Add any variables you need

### Step 4: Access Your App

Once deployed, Render will give you a URL like:
`https://discord-scheduler-xyz.onrender.com`

## 🔧 Production Features

- ✅ **Auto-deployment** from GitHub
- ✅ **HTTPS enabled** by default
- ✅ **Environment variables** support
- ✅ **Health checks** configured
- ✅ **Graceful shutdown** handling
- ✅ **File uploads** supported
- ✅ **Real-time updates** via WebSocket

## 📝 Notes

- **Free tier limitations**: App sleeps after 15 minutes of inactivity
- **File uploads**: Files are stored temporarily (lost on restart)
- **Discord tokens**: Keep them secure, never commit to GitHub
- **HTTPS**: Required for Discord API in production

## 🛠️ Troubleshooting

**App not starting?**
- Check the logs in Render dashboard
- Ensure all files are uploaded correctly
- Verify package.json has correct start script

**Discord API errors?**
- Make sure you're using a valid Discord token
- Check that your token has proper permissions
- Verify the channel ID is correct

**File upload issues?**
- Check file size limits (8MB max)
- Ensure file types are images only
- Verify uploads directory permissions

## 🔄 Updates

To update your deployed app:
1. Make changes to your code
2. Commit and push to GitHub
3. Render will automatically redeploy

## 📞 Support

If you need help:
- Check Render.com documentation
- Review the logs in your Render dashboard
- Ensure all dependencies are properly installed
