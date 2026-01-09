InternReady.ai – AI-Powered Internship Roadmap Generator

InternReady.ai is a smart web platform that generates personalized, company-specific internship preparation roadmaps using AI. It helps students systematically prepare for internships at top tech companies while tracking progress through an interactive task system.

🚀 Live Project

Firebase Console: https://console.firebase.google.com/project/internship-readiness-2/overview

Live URL: https://internship-readiness-2.web.app

✨ Features
🤖 AI-Powered Roadmap Generation

Generates custom preparation roadmaps for specific companies (Google, Amazon, Microsoft, etc.)

Tailored to the target role (Frontend, Backend, SDE, etc.)

Structured week-by-week learning plan

✅ Interactive Task Tracker

AI-generated tasks converted into a dynamic checklist

Real-time progress tracking with percentage completion

Each task includes curated learning resources (YouTube, Docs, LeetCode)

🔐 Authentication & Persistence

Firebase Authentication (Email/Password + Google Sign-In)

User progress stored securely in Cloud Firestore

Persistent sessions across reloads

🧱 Tech Stack

Frontend: HTML5, CSS3, Vanilla JavaScript (ES6 Modules)

AI Engine: Google Gemini 1.5 Flash

Backend / Database: Firebase (Auth + Firestore)

Hosting: Firebase Hosting

📁 Project Structure
internship/
│
├── index.html          # Landing & login page
├── dashboard.html      # User dashboard
├── style.css           # Global styles
├── firebase.js         # Firebase configuration
├── auth.js             # Authentication logic
├── app.js              # Dashboard & roadmap logic
├── ai.js               # Gemini AI integration
├── firebase.json       # Firebase Hosting config
├── .firebaserc         # Firebase project mapping
└── README.md

🛠️ Local Development

This project uses ES Modules, so it must be served via a local server.

Steps

Clone the repository

git clone https://github.com/YOUR_USERNAME/internready.ai.git
cd internready.ai


Configure environment

Update firebase.js with your Firebase project config

Add your Gemini API key in ai.js

Run a local server

npx http-server .


OR

python -m http.server


OR use VS Code Live Server

🚀 Deployment (Firebase Hosting)

Login to Firebase

firebase login


Initialize hosting (already done for this project)

firebase init hosting


Deploy

firebase deploy

🔐 Firebase Configuration Notes

Add your deployed domain under:
Firebase Console → Authentication → Settings → Authorized Domains

Firestore rules should allow authenticated user access only

📌 Notes

This is a multi-page app, not a SPA

index.html and dashboard.html are routed normally

No framework dependency (pure Vanilla JS)

👨‍💻 Author

Keerthi Satti
Built with a focus on helping students prepare smarter for internships.

📄 License

This project currently does not include a license.

If you intend others to use, modify, or distribute this project, adding a license is strongly recommended.

⭐ If you find this project useful

Give it a ⭐ on GitHub to support the work.
