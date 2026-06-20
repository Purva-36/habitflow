import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { 
  fetchMedications, 
  createMedication, 
  deleteMedication, 
  fetchMedicationLogsForDate, 
  toggleMedicationLog, 
  getLocalDateString 
} from '../services/db';

export function useMedications() {
  const { currentUser } = useAuth();
  const [medications, setMedications] = useState([]);
  const [todayLogs, setTodayLogs] = useState({}); // { [medicationId]: boolean }
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadData = useCallback(async () => {
    if (!currentUser) return;
    try {
      setLoading(true);
      setError(null);
      
      const userMeds = await fetchMedications(currentUser.uid);
      const todayStr = getLocalDateString();
      const logs = await fetchMedicationLogsForDate(currentUser.uid, todayStr);
      
      // Map logs to a key-value dictionary { [medicationId]: taken }
      const logsDict = {};
      logs.forEach(log => {
        logsDict[log.medicationId] = log.taken;
      });

      setMedications(userMeds);
      setTodayLogs(logsDict);
    } catch (err) {
      console.error("Error loading medications:", err);
      setError(err.message || "Failed to fetch medications.");
    } finally {
      setLoading(false);
    }
  }, [currentUser]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const addMedication = async (medData) => {
    if (!currentUser) throw new Error("User not logged in");
    try {
      const newMed = await createMedication(currentUser.uid, medData);
      setMedications(prev => [...prev, newMed]);
      return newMed;
    } catch (err) {
      console.error(err);
      throw err;
    }
  };

  const removeMedication = async (medId) => {
    try {
      await deleteMedication(medId);
      setMedications(prev => prev.filter(m => m.id !== medId));
      setTodayLogs(prev => {
        const copy = { ...prev };
        delete copy[medId];
        return copy;
      });
    } catch (err) {
      console.error(err);
      throw err;
    }
  };

  const toggleMedication = async (medId) => {
    if (!currentUser) return;
    const isTaken = !todayLogs[medId];
    const todayStr = getLocalDateString();

    try {
      // Optimistic UI update
      setTodayLogs(prev => ({ ...prev, [medId]: isTaken }));
      
      // Update DB
      await toggleMedicationLog(currentUser.uid, medId, todayStr, isTaken);
    } catch (err) {
      console.error("Error toggling medication:", err);
      // Rollback UI update
      setTodayLogs(prev => ({ ...prev, [medId]: !isTaken }));
      throw err;
    }
  };

  return {
    medications,
    todayLogs,
    loading,
    error,
    addMedication,
    removeMedication,
    toggleMedication,
    refreshMedications: loadData
  };
}
