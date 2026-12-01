# Pocket AI Chat

A beginner-friendly AI chat website. It uses the OpenAI API, saves chat history in a local JSON file, and works on desktop and mobile.

## Requirements
- Node.js 18 or newer
- An OpenAI API key with API access/billing enabled

## Setup (Windows)
1. Extract this ZIP file.
2. Open the extracted `pocket-ai-chat` folder in VS Code.
3. Open **Terminal → New Terminal**.
4. Run:
   ```powershell
   npm.cmd install
   ```
5. In VS Code, make a copy of `.env.example` and name the copy exactly `.env`.
6. Open `.env` and replace `put_your_api_key_here` with your own API key. Do not share this file or upload it publicly.
7. Save all files with `Ctrl + Shift + S`.
8. Start the app:
   ```powershell
   npm.cmd start
   ```
9. Open `http://localhost:3000` in your browser.

## Change the model
The default model is set in `.env` as `OPENAI_MODEL=gpt-5.5`. If your API account does not have access to that model, change it to a model available to your account. Restart the server after changing `.env`.

## Important
- Keep your API key private. Do not paste it into `public/app.js` or `index.html`.
- API usage may incur charges on your OpenAI API account.
- Conversations are saved locally in `data/conversations.json`.
- To stop the server, click the terminal and press `Ctrl + C`.
