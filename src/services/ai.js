import { GoogleGenerativeAI } from '@google/generative-ai';

// Retrieve user's saved Gemini API Key
export function getSavedGeminiKey() {
  return localStorage.getItem('habitflow_gemini_api_key') || '';
}

export function saveGeminiKey(key) {
  if (key) {
    localStorage.setItem('habitflow_gemini_api_key', key);
  } else {
    localStorage.removeItem('habitflow_gemini_api_key');
  }
}

// Fallback Template Generator for AI Accountability
const MOCK_MOTIVATIONS = {
  fitness: {
    messages: [
      "No worries! Consistency isn't about being perfect; it's about not giving up. Let's make it super easy to start again.",
      "Your body deserves movement! Even 5 minutes makes a difference. Let's focus on the feeling after you finish."
    ],
    actions: [
      "Halve your target duration or reps for tomorrow (e.g., do 5 pushups instead of 20).",
      "Do your workout at a different time, like immediately after waking up.",
      "Lay out your training gear tonight so it's ready first thing in the morning."
    ]
  },
  career: {
    messages: [
      "Coding or studying every day is a marathon, not a sprint. A short rest is fine, but let's jump back in before inertia sets in.",
      "Big goals are achieved through tiny daily deposits. Let's lower the bar to get you coding again today."
    ],
    actions: [
      "Solve just one simple problem today to rebuild momentum.",
      "Block out 15 minutes of quiet time on your calendar specifically for this task.",
      "Reward yourself with your favorite beverage while working on this goal."
    ]
  },
  health: {
    messages: [
      "Taking care of your health is the foundation of everything else. Let's look at why this routine felt difficult this week.",
      "Small changes lead to lifetime rewards. Let's make this habit a natural part of your day."
    ],
    actions: [
      "Combine this habit with something you already do (habit-stacking, e.g., take vitamins right after brushing teeth).",
      "Set a phone alarm with a custom, peaceful ringtone as a gentle reminder.",
      "Ask a family member or friend to check in on your progress at a specific time."
    ]
  },
  mindfulness: {
    messages: [
      "Mindfulness is about being kind to yourself. If you missed it, just acknowledge it and take a deep breath. Let's restart gently.",
      "Slowing down in a busy world is tough. Let's aim for just 2 minutes of quiet reflection today."
    ],
    actions: [
      "Close your eyes and take 3 deep conscious breaths right now — that counts as today's start!",
      "Do your mindfulness session in bed, right before sleeping or immediately upon waking.",
      "Use a guided audio session rather than trying to sit in silence."
    ]
  },
  other: {
    messages: [
      "Life gets busy, and routines sometimes need adjustments. Let's adapt this habit to fit your current schedule better.",
      "Every day is a fresh opportunity. Don't worry about the past days, let's focus on today."
    ],
    actions: [
      "Write down the single biggest obstacle that stopped you, and remove it.",
      "Adjust the habit frequency to fewer days a week if daily feels overwhelming.",
      "Associate this habit with a dedicated workspace or room."
    ]
  }
};

// Fallback Template Generator for AI Routine Generator
const MOCK_ROUTINES = {
  fitness: [
    { name: "Morning Stretching", description: "10 mins of gentle stretching to activate the body", category: "fitness", frequency: "daily" },
    { name: "Hydration Intake", description: "Drink 500ml of water before coffee", category: "health", frequency: "daily" },
    { name: "Cardio Walk / Jog", description: "30 mins brisk walking or jog outdoors", category: "fitness", frequency: "daily" },
    { name: "Strength Core", description: "15 mins bodyweight exercises (squats, planks, pushups)", category: "fitness", frequency: "custom", customDays: [1, 3, 5] },
    { name: "Evening Cool Down", description: "5 mins deep breathing and light movements", category: "mindfulness", frequency: "daily" }
  ],
  interview: [
    { name: "Daily LeetCode Problem", description: "Solve 1 Easy/Medium problem focusing on arrays or strings", category: "career", frequency: "daily" },
    { name: "System Design Review", description: "Read 1 design chapter or watch a architecture video", category: "career", frequency: "custom", customDays: [1, 3, 5] },
    { name: "Behavioral Prep", description: "Review 1 past project and formulate a STAR-method answer", category: "career", frequency: "custom", customDays: [2, 4] },
    { name: "Mock Walkthrough", description: "Explain a solution out loud for 15 minutes to practice communication", category: "career", frequency: "daily" },
    { name: "Resume & Portfolio Polish", description: "Spend 20 mins reviewing CV formatting or project descriptions", category: "career", frequency: "weekly" }
  ],
  health: [
    { name: "Hydration Schedule", description: "Drink a full glass of water every 3 hours", category: "health", frequency: "daily" },
    { name: "Gentle Joint Mobilization", description: "15 mins of joint rotations and balance exercises", category: "health", frequency: "daily" },
    { name: "Blood Pressure/Vitals Check", description: "Check and log vitals in log book", category: "health", frequency: "daily" },
    { name: "After-Meal Stroll", description: "10 mins light walk after lunch to assist digestion", category: "health", frequency: "daily" },
    { name: "Sleep Hygiene Prep", description: "No screens 45 minutes before sleep; read a physical book", category: "mindfulness", frequency: "daily" }
  ]
};

// ==========================================
// API CALLS (GEMINI SDK)
// ==========================================

export async function generateAccountabilityMessage(habitName, category, missedCount) {
  const apiKey = getSavedGeminiKey();
  
  if (!apiKey) {
    // Return Local Mock Fallback
    console.log("Gemini API key not found. Using local template engine for accountability.");
    const catData = MOCK_MOTIVATIONS[category] || MOCK_MOTIVATIONS.other;
    const msgIndex = Math.min(missedCount - 2, catData.messages.length - 1) || 0;
    const message = `Coach Nudge: You've missed your habit "${habitName}" for ${missedCount} days. ${catData.messages[msgIndex]}`;
    return {
      message,
      suggestions: catData.actions
    };
  }

  try {
    const ai = new GoogleGenerativeAI({ apiKey });
    const model = ai.getGenerativeModel({ model: 'gemini-1.5-flash' });
    
    const prompt = `You are a supportive, positive AI accountability coach. 
    A user has missed their habit "${habitName}" (which falls under the "${category}" category) for ${missedCount} consecutive days.
    Write a short, highly motivating message (maximum 3 sentences) that is empathetic, positive, and non-punitive. Suggest adjustments.
    Also, list exactly 3 specific, actionable corrective actions the user can take (e.g. reducing the habit duration, habit-stacking, changing location).
    Format the output as a JSON object with this structure:
    {
      "message": "Write the supportive coaching paragraph here...",
      "suggestions": ["suggestion 1", "suggestion 2", "suggestion 3"]
    }`;
    
    const result = await model.generateContent({
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: { responseMimeType: "application/json" }
    });
    
    const responseText = result.response.text();
    return JSON.parse(responseText);
  } catch (error) {
    console.error("Error generating AI message from Gemini:", error);
    // Fall back to template
    const catData = MOCK_MOTIVATIONS[category] || MOCK_MOTIVATIONS.other;
    return {
      message: `Coach Nudge: Don't worry about missing "${habitName}" recently. Let's make small adjustments and get back on track today!`,
      suggestions: catData.actions
    };
  }
}

export async function generateRoutineFromGoal(goalType, customGoal = "") {
  const apiKey = getSavedGeminiKey();
  const targetGoal = customGoal || goalType;

  if (!apiKey) {
    // Return Local Mock Fallback
    console.log("Gemini API key not found. Using local template engine for routine generation.");
    if (MOCK_ROUTINES[goalType]) {
      return MOCK_ROUTINES[goalType];
    }
    // Return a generic custom routine based on custom text
    return [
      { name: `Start ${targetGoal}`, description: `Spend 15 mins setting up your target: ${targetGoal}`, category: "other", frequency: "daily" },
      { name: `Focus Study/Action`, description: `30 mins of deep focused work on ${targetGoal}`, category: "career", frequency: "daily" },
      { name: `Reflect & Adjust`, description: `Review progress and log any roadblocks`, category: "mindfulness", frequency: "daily" },
      { name: `Physical Reset`, description: `Step away, stretch, and hydrate`, category: "fitness", frequency: "daily" }
    ];
  }

  try {
    const ai = new GoogleGenerativeAI({ apiKey });
    const model = ai.getGenerativeModel({ model: 'gemini-1.5-flash' });
    
    const prompt = `Generate a daily routine of 4 to 5 habits/actions to help a user achieve their goal: "${targetGoal}".
    For each habit, define:
    1. name: Short concise title (e.g. "Leetcode Problem", "Brisk Walk").
    2. description: Short explanation of what to do (max 15 words).
    3. category: Must be one of: "fitness", "career", "health", "mindfulness", "other".
    4. frequency: Must be "daily" or "weekly" or "custom".
    5. customDays: Optional. If frequency is custom, specify array of days [0=Sunday, 1=Monday, ..., 6=Saturday].
    
    Format the response as a JSON array of objects matching this JSON structure:
    [
      { "name": "...", "description": "...", "category": "...", "frequency": "...", "customDays": [...] }
    ]`;
    
    const result = await model.generateContent({
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: { responseMimeType: "application/json" }
    });
    
    const responseText = result.response.text();
    return JSON.parse(responseText);
  } catch (error) {
    console.error("Error generating AI routine:", error);
    // Fall back to pre-defined templates
    return MOCK_ROUTINES[goalType] || MOCK_ROUTINES.health;
  }
}
