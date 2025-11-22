# How to Start the Server

## Step 1: Install Dependencies
Open a terminal in the `server` folder and run:
```bash
npm install
```

## Step 2: Configure API Key
1. Open `server/.env` file
2. Replace `YOUR_OPENAI_KEY_HERE` with your actual OpenAI API key
3. Save the file

## Step 3: Start the Server
Run one of these commands:
```bash
npm start
```
OR
```bash
node server.js
```

## Step 4: Verify Server is Running
You should see:
```
Server running on http://localhost:3000
Health check: http://localhost:3000/api/health
```

If you see a warning about the API key, make sure you updated the `.env` file.

## Troubleshooting

**Error: "Cannot find module"**
- Run `npm install` in the server folder

**Error: "Port 3000 already in use"**
- Close the application using port 3000, or change PORT in server.js

**Server starts but chat doesn't work**
- Check browser console (F12) for errors
- Make sure you're opening index.html via a web server (not file://)
- Try accessing http://localhost:3000/api/health in your browser

**"OpenAI API key is missing" warning**
- Make sure server/.env exists and has: `OPENAI_API_KEY=your_actual_key_here`
- No quotes around the key value

