import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useHabits } from '../hooks/useHabits';
import { useMedications } from '../hooks/useMedications';
import { 
  fetchAIInterventions, 
  createAIIntervention, 
  fetchHabitLogsForDate, 
  getLocalDateString 
} from '../services/db';
import { generateAccountabilityMessage } from '../services/ai';
import { 
  Flame, 
  Check, 
  Plus, 
  Pill, 
  AlertTriangle, 
  Heart, 
  Smile, 
  Clock, 
  Brain,
  Calendar,
  ChevronRight
} from 'lucide-react';

// Clinical warning generator for medications
function getMedicationWarning(name, dosage) {
  const lowercaseName = name.toLowerCase();
  if (lowercaseName.includes('insulin') || lowercaseName.includes('metformin') || lowercaseName.includes('glipizide') || lowercaseName.includes('jardiance')) {
    return `⚠️ Diabetes Warning: Skipping ${name} (${dosage}) can cause hyperglycemic spikes (high blood sugar), extreme fatigue, or dizziness. Monitor your glucose levels.`;
  }
  if (lowercaseName.includes('lisinopril') || lowercaseName.includes('metoprolol') || lowercaseName.includes('amlodipine') || lowercaseName.includes('losartan') || lowercaseName.includes('carvedilol')) {
    return `⚠️ Cardiovascular Warning: Skipping blood pressure medication can trigger sharp rebound hypertension (spikes in blood pressure). Avoid physical strain.`;
  }
  if (lowercaseName.includes('aspirin') || lowercaseName.includes('warfarin') || lowercaseName.includes('eliquis') || lowercaseName.includes('xarelto') || lowercaseName.includes('plavix')) {
    return `⚠️ Anticoagulant Warning: Missed blood thinner dose. Maintaining blood levels is essential to prevent clot risks. Do NOT double the next dose.`;
  }
  if (lowercaseName.includes('synthroid') || lowercaseName.includes('levothyroxine')) {
    return `⚠️ Endocrine Warning: Missed hormone supplement. Regular dosing is key for metabolic stability. Take as soon as possible.`;
  }
  return `⚠️ Lapsed Dose: Missing ${name} (${dosage}) disrupts your treatment schedule. If delayed by more than 2 hours, check with your physician or caregiver.`;
}

export default function Dashboard() {
  const { currentUser } = useAuth();
  const { habits, todayLogs, toggleHabit, loading: habitsLoading } = useHabits();
  const { medications, todayLogs: medLogs, toggleMedication, loading: medsLoading } = useMedications();
  
  const [aiInterventions, setAiInterventions] = useState([]);
  const [loadingAi, setLoadingAi] = useState(true);
  const [now, setNow] = useState(new Date());

  // Tick the clock every 10 seconds to update medication status countdowns dynamically
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 10000);
    return () => clearInterval(timer);
  }, []);

  // Fetch AI accountability messages
  const loadInterventions = useCallback(async () => {
    if (!currentUser) return;
    try {
      setLoadingAi(true);
      const data = await fetchAIInterventions(currentUser.uid);
      setAiInterventions(data);
    } catch (err) {
      console.error("Failed to load AI interventions:", err);
    } finally {
      setLoadingAi(false);
    }
  }, [currentUser]);

  // Run the background habit misses evaluator
  const evaluateHabitMisses = useCallback(async () => {
    if (!currentUser || habits.length === 0) return;

    try {
      const todayStr = getLocalDateString();
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      const yesterdayStr = getLocalDateString(yesterday);
      
      const dayBefore = new Date();
      dayBefore.setDate(dayBefore.getDate() - 2);
      const dayBeforeStr = getLocalDateString(dayBefore);

      // Fetch logs for yesterday and day before
      const yesterdayLogsList = await fetchHabitLogsForDate(currentUser.uid, yesterdayStr);
      const dayBeforeLogsList = await fetchHabitLogsForDate(currentUser.uid, dayBeforeStr);

      const yesterdayDict = {};
      yesterdayLogsList.forEach(log => { yesterdayDict[log.habitId] = log.completed; });

      const dayBeforeDict = {};
      dayBeforeLogsList.forEach(log => { dayBeforeDict[log.habitId] = log.completed; });

      // Check current interventions to see if we already flagged a miss today
      const activeInterventions = await fetchAIInterventions(currentUser.uid);
      const alreadyFlaggedToday = activeInterventions.filter(i => i.date === todayStr).map(i => i.habitId);

      for (const habit of habits) {
        // Skip if already flagged today, or not daily frequency
        if (alreadyFlaggedToday.includes(habit.id) || habit.frequency !== 'daily') continue;

        const missedYesterday = !yesterdayDict[habit.id];
        const missedDayBefore = !dayBeforeDict[habit.id];

        if (missedYesterday && missedDayBefore) {
          // Trigger AI Coach!
          console.log(`Detected 2+ misses for: ${habit.name}. Generating accountability nudge...`);
          const aiResponse = await generateAccountabilityMessage(habit.name, habit.category, 2);
          
          await createAIIntervention(
            currentUser.uid,
            habit.id,
            habit.name,
            2,
            aiResponse.message,
            aiResponse.suggestions
          );
          
          // Refresh list
          loadInterventions();
        }
      }
    } catch (err) {
      console.error("Error evaluating habit misses:", err);
    }
  }, [currentUser, habits, loadInterventions]);

  useEffect(() => {
    loadInterventions();
  }, [loadInterventions]);

  useEffect(() => {
    if (habits.length > 0) {
      evaluateHabitMisses();
    }
  }, [habits, evaluateHabitMisses]);

  // Statistics calculation
  const totalHabits = habits.length;
  const completedHabitsCount = Object.values(todayLogs).filter(Boolean).length;
  const completionPercentage = totalHabits > 0 ? Math.round((completedHabitsCount / totalHabits) * 100) : 0;
  
  const activeStreak = habits.reduce((max, h) => Math.max(max, h.streak || 0), 0);

  // Medication status evaluator
  const processedMedications = medications.map(med => {
    const isTaken = !!medLogs[med.id];
    
    // Parse scheduled time (e.g. "08:30")
    const [hours, minutes] = med.time.split(':').map(Number);
    const medTime = new Date();
    medTime.setHours(hours, minutes, 0, 0);

    const diffMinutes = (now - medTime) / (1000 * 60); // positive if past due

    let status = 'scheduled'; // scheduled, due-soon, overdue
    if (isTaken) {
      status = 'taken';
    } else if (diffMinutes > 15) {
      status = 'overdue';
    } else if (diffMinutes <= 15 && diffMinutes >= -60) {
      status = 'due-soon';
    }

    return {
      ...med,
      isTaken,
      status,
      timeDiffMinutes: diffMinutes,
      displayTime: medTime
    };
  }).sort((a, b) => a.time.localeCompare(b.time));

  // Count overdue medications
  const overdueCount = processedMedications.filter(m => m.status === 'overdue').length;

  return (
    <div style={{ width: '100%' }}>
      {/* Dashboard Top Header */}
      <header className="page-header">
        <div>
          <h1 className="page-title">Hello, {currentUser?.displayName || 'User'}</h1>
          <p className="page-subtitle">Track your routines, check medication alerts, and stay accountable.</p>
        </div>
        <div style={{ display: 'flex', gap: '1rem' }}>
          <Link to="/habits" className="btn btn-secondary">
            <Plus size={16} /> Add Habit
          </Link>
          <Link to="/medications" className="btn btn-primary">
            <Plus size={16} /> Add Medication
          </Link>
        </div>
      </header>

      {/* Medication Warning banner at top of dashboard */}
      {overdueCount > 0 && (
        <div className="notification-banner" style={{ background: 'var(--grad-danger)', color: '#fff' }}>
          <AlertTriangle size={24} className="streak-flame" />
          <div style={{ flexGrow: 1 }}>
            <h4 style={{ color: '#fff', fontSize: '1.1rem' }}>Critical Alert: Overdue Medications</h4>
            <p style={{ fontSize: '0.9rem', opacity: 0.95 }}>
              You have {overdueCount} medication{overdueCount > 1 ? 's' : ''} not marked as taken. Please review the schedule below immediately.
            </p>
          </div>
        </div>
      )}

      {/* Metric Cards Grid */}
      <section className="grid-cols-3 mb-lg">
        {/* Streak card */}
        <div className="glass-card flex align-center gap-md">
          <div style={{
            background: 'rgba(245, 158, 11, 0.1)',
            borderRadius: '50%',
            padding: '1rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}>
            <Flame size={32} className="streak-flame" style={{ color: '#f59e0b' }} />
          </div>
          <div>
            <h2 style={{ fontSize: '2rem', fontFamily: 'var(--font-heading)' }}>{activeStreak} Days</h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Current Max Streak</p>
          </div>
        </div>

        {/* Completion percentage card */}
        <div className="glass-card flex align-center gap-md">
          <div style={{
            background: 'rgba(20, 184, 166, 0.1)',
            borderRadius: '50%',
            padding: '1rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}>
            <Heart size={32} style={{ color: '#14b8a6' }} />
          </div>
          <div>
            <h2 style={{ fontSize: '2rem', fontFamily: 'var(--font-heading)' }}>{completionPercentage}%</h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Habits Done Today</p>
          </div>
        </div>

        {/* Active habits card */}
        <div className="glass-card flex align-center gap-md">
          <div style={{
            background: 'rgba(139, 92, 246, 0.1)',
            borderRadius: '50%',
            padding: '1rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}>
            <Calendar size={32} style={{ color: '#8b5cf6' }} />
          </div>
          <div>
            <h2 style={{ fontSize: '2rem', fontFamily: 'var(--font-heading)' }}>{completedHabitsCount} / {totalHabits}</h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Active Tasks Registered</p>
          </div>
        </div>
      </section>

      {/* Main Grid: Checklist & Meds */}
      <div className="grid-cols-2">
        
        {/* Left Column: Habits Checklist */}
        <section className="flex flex-column gap-md">
          <div className="flex justify-between align-center">
            <h3>Today's Habits Checklist</h3>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
              {completedHabitsCount} of {totalHabits} completed
            </span>
          </div>

          {habitsLoading ? (
            <div className="glass-card text-center" style={{ padding: '3rem' }}>
              <Smile size={32} style={{ opacity: 0.5, animation: 'pulse 1.5s infinite' }} />
              <p style={{ marginTop: '1rem', color: 'var(--text-secondary)' }}>Gathering your routines...</p>
            </div>
          ) : habits.length === 0 ? (
            <div className="glass-card text-center" style={{ padding: '3rem' }}>
              <Calendar size={48} style={{ color: 'var(--text-muted)', marginBottom: '1rem' }} />
              <h4>No Habits Setup Yet</h4>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', margin: '0.5rem 0 1.5rem 0' }}>
                Start tracking by building a habit or generating a routine with AI.
              </p>
              <Link to="/habits" className="btn btn-primary btn-sm">
                Create First Habit
              </Link>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {habits.map((habit) => {
                const isCompleted = !!todayLogs[habit.id];
                return (
                  <div key={habit.id} className="glass-card habit-card" style={{ minHeight: 'unset', padding: '1.25rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '1rem' }}>
                      <label className="checkbox-container" style={{ margin: 0, paddingLeft: '35px', display: 'flex', alignItems: 'center' }}>
                        <input 
                          type="checkbox" 
                          checked={isCompleted} 
                          onChange={() => toggleHabit(habit.id)}
                        />
                        <span className="checkmark"></span>
                        <div style={{ marginLeft: '0.5rem' }}>
                          <span style={{ 
                            fontWeight: '600', 
                            fontSize: '1.05rem', 
                            textDecoration: isCompleted ? 'line-through' : 'none',
                            color: isCompleted ? 'var(--text-secondary)' : 'var(--text-primary)',
                            display: 'block'
                          }}>
                            {habit.name}
                          </span>
                          <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontWeight: '400' }}>
                            {habit.description}
                          </span>
                        </div>
                      </label>

                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                        {habit.streak > 0 && (
                          <span className="streak-counter" style={{ fontSize: '0.9rem' }}>
                            <Flame size={16} className="streak-flame" />
                            {habit.streak}
                          </span>
                        )}
                        <span className={`habit-category-badge badge-${habit.category}`}>
                          {habit.category}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Right Column: Senior Health Module (Meds) & AI Coach */}
        <section className="flex flex-column gap-lg">
          
          {/* Medications Section */}
          <div className="flex flex-column gap-md">
            <div className="flex justify-between align-center">
              <h3>Senior Medication Schedule</h3>
              <Link to="/medications" style={{ color: '#14b8a6', textDecoration: 'none', display: 'flex', align: 'center', fontSize: '0.9rem' }}>
                Manage Meds <ChevronRight size={16} />
              </Link>
            </div>

            {medsLoading ? (
              <div className="glass-card text-center" style={{ padding: '2rem' }}>
                <Clock size={24} style={{ opacity: 0.5, animation: 'spin 2s linear infinite' }} />
              </div>
            ) : processedMedications.length === 0 ? (
              <div className="glass-card text-center" style={{ padding: '2rem' }}>
                <Pill size={32} style={{ color: 'var(--text-muted)', marginBottom: '1rem' }} />
                <h4>No medications scheduled</h4>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', margin: '0.5rem 0' }}>
                  Keep medical schedules clean and safe by adding daily dosages.
                </p>
                <Link to="/medications" className="btn btn-secondary" style={{ padding: '0.4rem 1rem', fontSize: '0.85rem' }}>
                  Configure Meds
                </Link>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                {processedMedications.map((med) => {
                  const isOverdue = med.status === 'overdue';
                  const isDueSoon = med.status === 'due-soon';
                  const isTaken = med.status === 'taken';

                  let cardClass = "med-alert-card";
                  if (isOverdue) cardClass += " danger";
                  else if (isDueSoon) cardClass += " warning";

                  return (
                    <div key={med.id} className={`glass-card ${cardClass}`} style={{ padding: '1rem' }}>
                      <div className="flex justify-between align-center mb-sm">
                        <div className="flex align-center gap-sm">
                          <Pill size={18} style={{ color: isOverdue ? '#f43f5e' : isDueSoon ? '#f59e0b' : '#14b8a6' }} />
                          <span style={{ fontWeight: '700', fontSize: '1.1rem' }}>{med.name}</span>
                          <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>({med.dosage})</span>
                        </div>
                        <div className="flex align-center gap-sm">
                          <span className={isOverdue ? 'badge-med-warning' : 'badge-med'}>
                            {med.time}
                          </span>
                          <button
                            onClick={() => toggleMedication(med.id)}
                            style={{
                              background: isTaken ? 'var(--grad-success)' : 'transparent',
                              border: isTaken ? 'none' : '1px solid var(--border-light)',
                              borderRadius: 'var(--radius-sm)',
                              padding: '4px 8px',
                              cursor: 'pointer',
                              display: 'flex',
                              alignItems: 'center',
                              gap: '4px',
                              fontSize: '0.85rem',
                              color: isTaken ? '#fff' : 'var(--text-primary)',
                              transition: 'all 0.2s'
                            }}
                          >
                            {isTaken ? <Check size={14} /> : null}
                            {isTaken ? 'Taken' : 'Mark Taken'}
                          </button>
                        </div>
                      </div>

                      <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>
                        👉 <em>{med.instructions || 'No special directions'}</em>
                      </p>

                      {/* Display Alert warning if overdue */}
                      {isOverdue && (
                        <div style={{
                          marginTop: '0.75rem',
                          padding: '0.6rem',
                          background: 'rgba(244, 63, 94, 0.1)',
                          borderRadius: 'var(--radius-sm)',
                          fontSize: '0.85rem',
                          lineHeight: '1.4',
                          color: '#fca5a5',
                          border: '1px solid rgba(244, 63, 94, 0.2)'
                        }}>
                          {getMedicationWarning(med.name, med.dosage)}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* AI Coach Insights Box */}
          <div className="flex flex-column gap-md">
            <h3>AI Coach Insights</h3>
            
            {loadingAi ? (
              <div className="glass-card text-center" style={{ padding: '2rem' }}>
                <Brain size={24} style={{ opacity: 0.5, animation: 'pulse 1.5s infinite' }} />
              </div>
            ) : aiInterventions.length === 0 ? (
              <div className="glass-card ai-coach-card" style={{ padding: '1.5rem' }}>
                <div className="flex align-center gap-md mb-sm">
                  <div className="ai-coach-avatar">🤖</div>
                  <div>
                    <h4 style={{ margin: 0 }}>Coach Jarvis</h4>
                    <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Status: Monitoring</p>
                  </div>
                </div>
                <p style={{ fontSize: '0.9rem', color: 'var(--text-primary)', fontStyle: 'italic' }}>
                  "Great work! You are staying consistent with all your active habits this week. Keep up this excellent momentum!"
                </p>
              </div>
            ) : (
              <div className="glass-card ai-coach-card" style={{ padding: '1.5rem' }}>
                <div className="flex align-center gap-md mb-sm">
                  <div className="ai-coach-avatar">🤖</div>
                  <div>
                    <h4 style={{ margin: 0 }}>Coach Jarvis</h4>
                    <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Active Intervention Triggered</p>
                  </div>
                </div>
                
                <p style={{ fontSize: '0.95rem', color: 'var(--text-primary)', marginBottom: '1rem', lineHeight: '1.4' }}>
                  "{aiInterventions[0].message}"
                </p>

                <h5 style={{ fontSize: '0.85rem', textTransform: 'uppercase', letterSpacing: '0.05em', color: '#14b8a6', marginBottom: '0.5rem' }}>
                  Corrective Actions Suggested:
                </h5>
                <ul style={{ paddingLeft: '1.25rem', fontSize: '0.85rem', display: 'flex', flexDirection: 'column', gap: '4px', color: 'var(--text-secondary)' }}>
                  {aiInterventions[0].suggestions?.map((s, idx) => (
                    <li key={idx}>{s}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>

        </section>
      </div>
    </div>
  );
}
