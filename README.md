git add .# HabitFlow ⚡ — AI Habit & Routine Tracker

HabitFlow is a modern, high-fidelity React web application designed to help users track habits, schedules, and medical routines. It features a built-in AI accountability system and specialized accommodations for seniors.

## 🚀 Key Features

1. **User Authentication**: Secure sign-up/log-in with dedicated personal dashboards.
2. **Habit & Streak Tracker**: Daily routines management with dynamic streak counting and calendar logging.
3. **AI Accountability Coach**: Detects consecutive misses on habits and generates constructive corrective suggestions.
4. **AI Routine Generator**: Converts goals (e.g. fitness, tech prep, healthy aging) into customized daily workflows.
5. **Senior Citizen Health Module**: Tracks medications, alerts users on lapses, and prints visual warnings.
6. **Senior Mode (Accessibility)**: Sidebar toggle to scale font sizes and simplify UI interactions.

---

## 🛠️ Technology Stack

- **Frontend**: React (Vite SPA)
- **Database/Auth**: Firebase Firestore & Auth
- **AI Core**: Google Gemini API SDK (`@google/generative-ai`)
- **Styling**: Modern Custom CSS design system (Dark mode by default, glowing gradients, responsive)
- **Charts**: Chart.js (`react-chartjs-2`)

---

## 💻 Quick Start & Running Locally

The app features a **Zero-Setup Local Simulator Mode**. If Firebase keys are not configured, the app automatically persists all users, habits, and schedules locally in `localStorage`, meaning it is fully runnable immediately!

### 1. Install Dependencies
In your local terminal (outside the sandbox), navigate to the project directory and run:
```bash
npm install
```

### 2. Start Local Server
```bash
npm run dev
```
The server will boot up, typically at `http://localhost:3000`.

---

## ⚙️ Configuration Options

### ⚡ Option A: Connect Real Firebase Database
1. Copy the `.env.example` file to a new file named `.env.local`:
   ```bash
   cp .env.example .env.local
   ```
2. Populate the keys with your web configurations from the Firebase console.
3. Restart the dev server (`npm run dev`). The app will automatically connect to Firebase!

### 🤖 Option B: Configure Gemini Generative AI
1. Run the application.
2. Navigate to **Settings** in the sidebar.
3. Paste your Gemini API Key in the field and click **Save Key**.
4. Click **Test Connection** to confirm connectivity.
*(Note: If no API key is specified, the application uses local rules to simulate responses seamlessly.)*
