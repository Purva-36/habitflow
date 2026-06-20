import { 
  collection, doc, getDoc, getDocs, setDoc, addDoc, updateDoc, 
  deleteDoc, query, where, orderBy, writeBatch, limit 
} from 'firebase/firestore';
import { db, isFirebaseConfigured } from '../firebase';

// Helper: Get local date string YYYY-MM-DD
export function getLocalDateString(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

// Helper: Calculate streak for a habit
export function calculateStreak(completedDates) {
  if (!completedDates || completedDates.length === 0) return 0;
  
  // Sort dates descending
  const sortedDates = [...completedDates].sort((a, b) => new Date(b) - new Date(a));
  
  const todayStr = getLocalDateString();
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayStr = getLocalDateString(yesterday);

  // If neither today nor yesterday is completed, streak is 0
  if (!sortedDates.includes(todayStr) && !sortedDates.includes(yesterdayStr)) {
    return 0;
  }

  let streak = 0;
  let checkDate = new Date();
  
  // If today isn't completed, start checking from yesterday
  if (!sortedDates.includes(todayStr)) {
    checkDate.setDate(checkDate.getDate() - 1);
  }

  // Walk backwards day-by-day
  while (true) {
    const checkStr = getLocalDateString(checkDate);
    if (sortedDates.includes(checkStr)) {
      streak++;
      checkDate.setDate(checkDate.getDate() - 1);
    } else {
      break;
    }
  }

  return streak;
}

// ==========================================
// HABIT SERVICES
// ==========================================

export async function fetchHabits(userId) {
  if (isFirebaseConfigured) {
    const q = query(
      collection(db, 'habits'), 
      where('userId', '==', userId),
      where('isArchived', '==', false)
    );
    const snap = await getDocs(q);
    return snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
  } else {
    const allHabits = JSON.parse(localStorage.getItem('habitflow_habits') || '[]');
    return allHabits.filter(h => h.userId === userId && !h.isArchived);
  }
}

export async function createHabit(userId, habitData) {
  const newHabit = {
    userId,
    name: habitData.name,
    description: habitData.description || '',
    frequency: habitData.frequency || 'daily',
    customDays: habitData.customDays || [],
    category: habitData.category || 'other',
    streak: 0,
    maxStreak: 0,
    createdAt: new Date().toISOString(),
    isArchived: false
  };

  if (isFirebaseConfigured) {
    const docRef = await addDoc(collection(db, 'habits'), newHabit);
    return { id: docRef.id, ...newHabit };
  } else {
    const habits = JSON.parse(localStorage.getItem('habitflow_habits') || '[]');
    const id = `habit_${Date.now()}`;
    const habit = { id, ...newHabit };
    habits.push(habit);
    localStorage.setItem('habitflow_habits', JSON.stringify(habits));
    return habit;
  }
}

export async function updateHabit(habitId, habitData) {
  if (isFirebaseConfigured) {
    const ref = doc(db, 'habits', habitId);
    await updateDoc(ref, habitData);
  } else {
    const habits = JSON.parse(localStorage.getItem('habitflow_habits') || '[]');
    const index = habits.findIndex(h => h.id === habitId);
    if (index !== -1) {
      habits[index] = { ...habits[index], ...habitData };
      localStorage.setItem('habitflow_habits', JSON.stringify(habits));
    }
  }
}

export async function deleteHabit(habitId) {
  if (isFirebaseConfigured) {
    await deleteDoc(doc(db, 'habits', habitId));
    // Also delete associated logs
    // (In production, a cloud function or batch deletion would handle this,
    // we'll just delete the habit document for simplicity)
  } else {
    const habits = JSON.parse(localStorage.getItem('habitflow_habits') || '[]');
    const filtered = habits.filter(h => h.id !== habitId);
    localStorage.setItem('habitflow_habits', JSON.stringify(filtered));

    const logs = JSON.parse(localStorage.getItem('habitflow_habit_logs') || '[]');
    const filteredLogs = logs.filter(l => l.habitId !== habitId);
    localStorage.setItem('habitflow_habit_logs', JSON.stringify(filteredLogs));
  }
}

// Fetch logs for a user on a specific date
export async function fetchHabitLogsForDate(userId, dateStr) {
  if (isFirebaseConfigured) {
    const q = query(
      collection(db, 'habitLogs'),
      where('userId', '==', userId),
      where('date', '==', dateStr)
    );
    const snap = await getDocs(q);
    return snap.docs.map(doc => doc.data());
  } else {
    const logs = JSON.parse(localStorage.getItem('habitflow_habit_logs') || '[]');
    return logs.filter(l => l.userId === userId && l.date === dateStr);
  }
}

// Fetch all logs for a specific habit (used for streak recalculation)
export async function fetchAllLogsForHabit(habitId) {
  if (isFirebaseConfigured) {
    const q = query(
      collection(db, 'habitLogs'),
      where('habitId', '==', habitId),
      where('completed', '==', true)
    );
    const snap = await getDocs(q);
    return snap.docs.map(doc => doc.data().date);
  } else {
    const logs = JSON.parse(localStorage.getItem('habitflow_habit_logs') || '[]');
    return logs
      .filter(l => l.habitId === habitId && l.completed)
      .map(l => l.date);
  }
}

export async function toggleHabitLog(userId, habitId, dateStr, completed) {
  const logId = `${habitId}_${dateStr}`;
  const logData = {
    id: logId,
    habitId,
    userId,
    date: dateStr,
    completed,
    completedAt: new Date().toISOString()
  };

  if (isFirebaseConfigured) {
    const logRef = doc(db, 'habitLogs', logId);
    await setDoc(logRef, logData);
  } else {
    let logs = JSON.parse(localStorage.getItem('habitflow_habit_logs') || '[]');
    logs = logs.filter(l => l.id !== logId);
    if (completed) {
      logs.push(logData);
    }
    localStorage.setItem('habitflow_habit_logs', JSON.stringify(logs));
  }

  // Recalculate streak
  const completedDates = await fetchAllLogsForHabit(habitId);
  const newStreak = calculateStreak(completedDates);
  
  // Get habit to check maxStreak
  let habit;
  if (isFirebaseConfigured) {
    const habitSnap = await getDoc(doc(db, 'habits', habitId));
    habit = habitSnap.data();
  } else {
    const habits = JSON.parse(localStorage.getItem('habitflow_habits') || '[]');
    habit = habits.find(h => h.id === habitId);
  }

  if (habit) {
    const maxStreak = Math.max(habit.maxStreak || 0, newStreak);
    await updateHabit(habitId, { streak: newStreak, maxStreak });
  }

  return newStreak;
}

// ==========================================
// MEDICATION SERVICES
// ==========================================

export async function fetchMedications(userId) {
  if (isFirebaseConfigured) {
    const q = query(collection(db, 'medications'), where('userId', '==', userId));
    const snap = await getDocs(q);
    return snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
  } else {
    const meds = JSON.parse(localStorage.getItem('habitflow_medications') || '[]');
    return meds.filter(m => m.userId === userId);
  }
}

export async function createMedication(userId, medData) {
  const newMed = {
    userId,
    name: medData.name,
    dosage: medData.dosage,
    time: medData.time, // e.g. "08:30"
    frequency: medData.frequency || 'daily',
    specificDays: medData.specificDays || [],
    instructions: medData.instructions || '',
    createdAt: new Date().toISOString()
  };

  if (isFirebaseConfigured) {
    const docRef = await addDoc(collection(db, 'medications'), newMed);
    return { id: docRef.id, ...newMed };
  } else {
    const meds = JSON.parse(localStorage.getItem('habitflow_medications') || '[]');
    const id = `med_${Date.now()}`;
    const med = { id, ...newMed };
    meds.push(med);
    localStorage.setItem('habitflow_medications', JSON.stringify(meds));
    return med;
  }
}

export async function deleteMedication(medId) {
  if (isFirebaseConfigured) {
    await deleteDoc(doc(db, 'medications', medId));
  } else {
    const meds = JSON.parse(localStorage.getItem('habitflow_medications') || '[]');
    const filtered = meds.filter(m => m.id !== medId);
    localStorage.setItem('habitflow_medications', JSON.stringify(filtered));

    const logs = JSON.parse(localStorage.getItem('habitflow_medication_logs') || '[]');
    const filteredLogs = logs.filter(l => l.medicationId !== medId);
    localStorage.setItem('habitflow_medication_logs', JSON.stringify(filteredLogs));
  }
}

export async function fetchMedicationLogsForDate(userId, dateStr) {
  if (isFirebaseConfigured) {
    const q = query(
      collection(db, 'medicationLogs'),
      where('userId', '==', userId),
      where('date', '==', dateStr)
    );
    const snap = await getDocs(q);
    return snap.docs.map(doc => doc.data());
  } else {
    const logs = JSON.parse(localStorage.getItem('habitflow_medication_logs') || '[]');
    return logs.filter(l => l.userId === userId && l.date === dateStr);
  }
}

export async function toggleMedicationLog(userId, medId, dateStr, taken) {
  const logId = `${medId}_${dateStr}`;
  const logData = {
    id: logId,
    medicationId: medId,
    userId,
    date: dateStr,
    taken,
    takenAt: new Date().toISOString()
  };

  if (isFirebaseConfigured) {
    const logRef = doc(db, 'medicationLogs', logId);
    await setDoc(logRef, logData);
  } else {
    let logs = JSON.parse(localStorage.getItem('habitflow_medication_logs') || '[]');
    logs = logs.filter(l => l.id !== logId);
    if (taken) {
      logs.push(logData);
    }
    localStorage.setItem('habitflow_medication_logs', JSON.stringify(logs));
  }
  return logData;
}

// ==========================================
// AI INTERVENTIONS SERVICES
// ==========================================

export async function fetchAIInterventions(userId) {
  if (isFirebaseConfigured) {
    const q = query(
      collection(db, 'aiInterventions'), 
      where('userId', '==', userId),
      orderBy('createdAt', 'desc'),
      limit(10)
    );
    const snap = await getDocs(q);
    return snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
  } else {
    const interventions = JSON.parse(localStorage.getItem('habitflow_ai_interventions') || '[]');
    return interventions
      .filter(i => i.userId === userId)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .slice(0, 10);
  }
}

export async function createAIIntervention(userId, habitId, habitName, missedCount, message, suggestions) {
  const newIntervention = {
    userId,
    habitId,
    habitName,
    date: getLocalDateString(),
    missedCount,
    message,
    suggestions,
    createdAt: new Date().toISOString()
  };

  if (isFirebaseConfigured) {
    const docRef = await addDoc(collection(db, 'aiInterventions'), newIntervention);
    return { id: docRef.id, ...newIntervention };
  } else {
    const interventions = JSON.parse(localStorage.getItem('habitflow_ai_interventions') || '[]');
    const id = `ai_${Date.now()}`;
    const intervention = { id, ...newIntervention };
    interventions.push(intervention);
    localStorage.setItem('habitflow_ai_interventions', JSON.stringify(interventions));
    return intervention;
  }
}
