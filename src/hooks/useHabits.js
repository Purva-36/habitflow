import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { 
  fetchHabits, 
  createHabit, 
  deleteHabit, 
  fetchHabitLogsForDate, 
  toggleHabitLog, 
  getLocalDateString 
} from '../services/db';

export function useHabits() {
  const { currentUser } = useAuth();
  const [habits, setHabits] = useState([]);
  const [todayLogs, setTodayLogs] = useState({}); // { [habitId]: boolean }
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadData = useCallback(async () => {
    if (!currentUser) return;
    try {
      setLoading(true);
      setError(null);
      
      const userHabits = await fetchHabits(currentUser.uid);
      const todayStr = getLocalDateString();
      const logs = await fetchHabitLogsForDate(currentUser.uid, todayStr);
      
      // Map logs to a key-value dictionary { [habitId]: completed }
      const logsDict = {};
      logs.forEach(log => {
        logsDict[log.habitId] = log.completed;
      });

      setHabits(userHabits);
      setTodayLogs(logsDict);
    } catch (err) {
      console.error("Error loading habits data:", err);
      setError(err.message || "Failed to fetch habits.");
    } finally {
      setLoading(false);
    }
  }, [currentUser]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const addHabit = async (habitData) => {
    if (!currentUser) throw new Error("User not logged in");
    try {
      const newHabit = await createHabit(currentUser.uid, habitData);
      setHabits(prev => [...prev, newHabit]);
      return newHabit;
    } catch (err) {
      console.error(err);
      throw err;
    }
  };

  const removeHabit = async (habitId) => {
    try {
      await deleteHabit(habitId);
      setHabits(prev => prev.filter(h => h.id !== habitId));
      setTodayLogs(prev => {
        const copy = { ...prev };
        delete copy[habitId];
        return copy;
      });
    } catch (err) {
      console.error(err);
      throw err;
    }
  };

  const toggleHabit = async (habitId) => {
    if (!currentUser) return;
    const isCompleted = !todayLogs[habitId];
    const todayStr = getLocalDateString();

    try {
      // Optimistic UI update
      setTodayLogs(prev => ({ ...prev, [habitId]: isCompleted }));
      
      // Update DB and get new streak
      const newStreak = await toggleHabitLog(currentUser.uid, habitId, todayStr, isCompleted);
      
      // Update habit streak locally
      setHabits(prev => prev.map(h => {
        if (h.id === habitId) {
          const max = Math.max(h.maxStreak || 0, newStreak);
          return { ...h, streak: newStreak, maxStreak: max };
        }
        return h;
      }));
    } catch (err) {
      console.error("Error toggling habit:", err);
      // Rollback UI update
      setTodayLogs(prev => ({ ...prev, [habitId]: !isCompleted }));
      throw err;
    }
  };

  return {
    habits,
    todayLogs,
    loading,
    error,
    addHabit,
    removeHabit,
    toggleHabit,
    refreshHabits: loadData
  };
}
