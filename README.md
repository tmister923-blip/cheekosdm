# Discord Message Scheduler Tool

A web-based Discord tool that runs on localhost, allowing you to schedule and send recurring messages with image attachments to specific Discord channels.

## Features

- 🌐 **Web Interface**: Beautiful, modern web interface running on localhost
- 🔐 **Discord Authentication**: Secure token-based authentication
- 📍 **Channel Selection**: Target specific Discord channels by ID
- 💬 **Message Content**: Send custom text messages
- 🖼️ **Image Attachments**: Drag & drop or click to upload multiple images
- ⏰ **Timer System**: Schedule messages to repeat at specified intervals
- 📊 **Real-time Status**: Live status updates and activity logs
- 🔄 **Auto-save**: Message content auto-saves as you type

## Installation

1. Install Node.js (version 14 or higher)
2. Install required dependencies:
   ```bash
   npm install
   ```

## Getting Your Discord Token

⚠️ **IMPORTANT**: Never share your Discord token with anyone!

### Step-by-Step Token Extraction:

1. **Open Discord in Browser**
   - Go to [https://discord.com/app](https://discord.com/app)
   - Log in to your Discord account

2. **Open Developer Tools**
   - Press `F12` or right-click → "Inspect"
   - This opens the browser's developer tools

3. **Go to Network Tab**
   - Click on the "Network" tab in developer tools

4. **Send a Message**
   - Send any message in any Discord channel
   - This generates network requests you can see

5. **Find the API Request**
   - Look for a request to `discord.com/api` in the Network tab
   - Click on it to see details

6. **Copy Authorization Header**
   - Go to "Headers" section
   - Find "authorization" in the request headers
   - Copy the value (that's your token!)

7. **Use Your Token**
   - Paste the token in the web interface
   - ⚠️ **Keep this token secret!**

## Getting Channel ID

1. Enable Developer Mode in Discord:
   - Go to User Settings → Advanced → Developer Mode (ON)
2. Right-click on the channel you want to target
3. Select "Copy ID"

## Usage

1. Start the server:
   ```bash
   npm start
   ```

2. Open your browser and go to:
   ```
   http://localhost:3000
   ```

3. Use the web interface:
   - **Authentication**: Enter your Discord token
   - **Channel**: Enter the target channel ID
   - **Message**: Type your message content (auto-saves)
   - **Images**: Drag & drop or click to upload images
   - **Timer**: Set interval in seconds
   - **Controls**: Send test messages, start/stop scheduler

## Example Workflow

1. Start the server with `npm start`
2. Open `http://localhost:3000` in your browser
3. Enter your Discord token and click "Authenticate"
4. Enter the channel ID and click "Set Channel"
5. Type your message content (auto-saves as you type)
6. Upload images by dragging & dropping or clicking the upload area
7. Set timer (e.g., 3600 for 1 hour)
8. Click "Send Test Message" to test
9. Click "Start Scheduler" to begin automated sending

## Web Interface Features

- **Real-time Status Panel**: See all settings at a glance
- **Drag & Drop Upload**: Easy image uploading
- **Activity Logs**: Real-time logs of all actions
- **Responsive Design**: Works on desktop and mobile
- **Auto-save**: Message content saves automatically
- **Notifications**: Success/error notifications
- **Live Updates**: Status updates via WebSocket

## API Endpoints

- `POST /api/auth` - Authenticate with Discord
- `POST /api/channel` - Set target channel
- `POST /api/message` - Set message content
- `POST /api/upload` - Upload images
- `DELETE /api/image/:filename` - Remove image
- `POST /api/timer` - Set timer interval
- `POST /api/test` - Send test message
- `POST /api/start` - Start scheduler
- `POST /api/stop` - Stop scheduler
- `GET /api/status` - Get current status

## Safety Notes

- Always test with a test channel first
- Be mindful of Discord's rate limits
- Don't spam channels - use reasonable timer intervals
- Keep your token secure and never share it
- The server runs locally - your data stays on your machine

## Troubleshooting

- **"Invalid Discord token"**: Double-check your token
- **"Channel not found"**: Verify the channel ID and permissions
- **"No permission"**: Make sure your account can send messages to that channel
- **"Upload failed"**: Check file size (8MB limit) and file type (images only)
- **Server won't start**: Make sure port 3000 is available

## Requirements

- Node.js 14+
- Valid Discord account with access to target channels
- Modern web browser (Chrome, Firefox, Safari, Edge)

## Development

For development with auto-restart:
```bash
npm run dev
```

## Deployment

### Deploy to Render.com

1. **Upload to GitHub**: Upload all files to a new repository
2. **Connect to Render**: Create a new Web Service on Render.com
3. **Configure**: Use `npm install` as build command and `npm start` as start command
4. **Deploy**: Your app will be available at a public URL

See `DEPLOYMENT.md` for detailed deployment instructions.

### Required Files for GitHub

Upload these files to your GitHub repository:
- `package.json`
- `server.js`
- `public/` folder (index.html, style.css, script.js)
- `README.md`
- `.gitignore`
- `render.yaml` (optional)
- `DEPLOYMENT.md`
