# Nova – Human-Like Conversational Chatbot

Nova is a human-like conversational AI with long-term memory, emotional adaptation, and identity consistency.

## Features
- Persistent user memory (MongoDB)
- Tone adaptation using sentiment analysis
- Memory stability and contradiction handling
- Context-aware prompt suggestions
- Modern UI with dark/light mode

## Tech Stack
Frontend: React + Tailwind + Framer Motion  
Backend: Node.js + Express  
Database: MongoDB Atlas  
LLM: Google Gemini (v1beta, gemini-2.5-flash)

## Run Locally

### Backend
cd server  
npm install  
node server.js  

### Frontend
cd client  
npm install  
npm start  

## Environment Variables

Create `server/.env`:

GEMINI_API_KEY=your_key_here  
MONGO_URI=your_mongo_uri_here  
