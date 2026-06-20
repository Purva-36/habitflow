import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useHabits } from '../hooks/useHabits';
import { generateRoutineFromGoal } from '../services/ai';
import { Brain, Sparkles, Check, ChevronRight, Activity, Award, HeartPulse, ShieldAlert } from 'lucide-react';

export default function AIRoutineGenerator() {
  const navigate = useNavigate();
  const { addHabit } = useHabits();
  const [selectedGoal, setSelectedGoal] = useState('fitness');
  const [customGoal, setCustomGoal] = useState('');
  const [loading, setLoading] = useState(false);
  const [generatedRoutine, setGeneratedRoutine] = useState(null);
  const [adopting, setAdopting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const goalPresets = [
    { id: 'fitness', title: 'Improve Fitness', desc: 'Build muscle, boost endurance, and stretch daily.', icon: Activity, color: '#10b981' },
    { id: 'interview', title: 'Crack Software Interviews', desc: 'Practice LeetCode, read architecture reviews, prepare CV.', icon: Award, color: '#8b5cf6' },
    { id: 'health', title: 'Healthy Aging / Health Boost', desc: 'Gentle mobility, blood pressure logs, hydration.', icon: HeartPulse, color: '#14b8a6' }
  ];

  async function handleGenerate() {
    setLoading(true);
    setError('');
    setGeneratedRoutine(null);
    setSuccess(false);

    try {
      const routine = await generateRoutineFromGoal(selectedGoal, customGoal);
      setGeneratedRoutine(routine);
    } catch (err) {
      console.error(err);
      setError('Failed to generate routine. Please check your network or try again.');
    } finally {
      setLoading(false);
    }
  }

  async function handleAdopt() {
    if (!generatedRoutine || generatedRoutine.length === 0) return;

    try {
      setAdopting(true);
      setError('');
      
      // Add each habit in the generated routine
      for (const item of generatedRoutine) {
        await addHabit({
          name: item.name,
          description: item.description,
          category: item.category,
          frequency: item.frequency || 'daily',
          customDays: item.customDays || []
        });
      }

      setSuccess(true);
      setTimeout(() => {
        navigate('/');
      }, 1500);
    } catch (err) {
      console.error(err);
      setError('Could not import all habits. Please try again.');
    } finally {
      setAdopting(false);
    }
  }

  return (
    <div style={{ width: '100%', maxWidth: '900px', margin: '0 auto' }}>
      {/* Header */}
      <header className="page-header" style={{ textAlign: 'center', flexDirection: 'column', alignItems: 'center', gap: '0.5rem', marginBottom: '2rem' }}>
        <div style={{
          background: 'rgba(99, 102, 241, 0.1)',
          borderRadius: '50%',
          width: '56px',
          height: '56px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          marginBottom: '0.5rem'
        }}>
          <Brain size={32} style={{ color: '#8b5cf6' }} />
        </div>
        <h1 className="page-title" style={{ fontSize: '2.5rem' }}>AI Routine Generator</h1>
        <p className="page-subtitle" style={{ maxWidth: '600px', textAlign: 'center' }}>
          Input your professional or personal aspirations. Our AI companion will structure a custom 5-step daily ritual to help you achieve them.
        </p>
      </header>

      {error && (
        <div className="notification-banner" style={{ background: 'var(--grad-danger)' }}>
          <ShieldAlert size={20} />
          <span>{error}</span>
        </div>
      )}

      {/* Routine Generation Workspace */}
      <div className="grid-cols-1" style={{ gap: '2rem' }}>
        
        {/* Step 1: Configure Goals */}
        {!generatedRoutine && !loading && (
          <div className="glass-card" style={{ padding: '2rem' }}>
            <h3 className="mb-lg" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Sparkles size={20} style={{ color: '#f59e0b' }} />
              Step 1: Choose or Define Your Target
            </h3>

            {/* Presets */}
            <div className="grid-cols-3 mb-lg">
              {goalPresets.map(preset => {
                const Icon = preset.icon;
                const isSelected = selectedGoal === preset.id;
                return (
                  <div
                    key={preset.id}
                    onClick={() => {
                      setSelectedGoal(preset.id);
                      setCustomGoal('');
                    }}
                    className="glass-card"
                    style={{
                      cursor: 'pointer',
                      border: isSelected ? `2px solid ${preset.color}` : '1px solid var(--border-light)',
                      background: isSelected ? 'rgba(255, 255, 255, 0.02)' : 'var(--bg-card)',
                      boxShadow: isSelected ? `0 0 15px -5px ${preset.color}` : 'none',
                      padding: '1.25rem'
                    }}
                  >
                    <div style={{
                      background: `${preset.color}20`,
                      borderRadius: '50%',
                      width: '40px',
                      height: '40px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      marginBottom: '0.75rem'
                    }}>
                      <Icon size={20} style={{ color: preset.color }} />
                    </div>
                    <h4 style={{ fontSize: '1.1rem', marginBottom: '0.25rem' }}>{preset.title}</h4>
                    <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{preset.desc}</p>
                  </div>
                );
              })}
            </div>

            {/* Custom goal input */}
            <div className="form-group">
              <label className="form-label" htmlFor="custom-goal-input">Or, Define a Custom Goal</label>
              <input
                id="custom-goal-input"
                type="text"
                className="form-input"
                placeholder="e.g. Write a fantasy novel, prepare for marathon, improve posture..."
                value={customGoal}
                onChange={(e) => {
                  setCustomGoal(e.target.value);
                  setSelectedGoal(''); // clear preset selection
                }}
              />
            </div>

            <button
              id="generate-routine-btn"
              onClick={handleGenerate}
              className="btn btn-primary w-full mt-md"
              style={{ padding: '1rem' }}
            >
              Generate Custom Routine
            </button>
          </div>
        )}

        {/* Loading State */}
        {loading && (
          <div className="glass-card text-center" style={{ padding: '5rem 2rem' }}>
            <Brain size={48} style={{ color: '#8b5cf6', animation: 'pulse 1.5s infinite' }} />
            <h3 style={{ marginTop: '1.5rem' }}>AI Coach analyzing goals...</h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginTop: '0.5rem' }}>
              Structuring core tasks, stacking habits, and drafting clinical guidelines.
            </p>
          </div>
        )}

        {/* Step 2: Review and Adopt Routine */}
        {generatedRoutine && (
          <div className="glass-card" style={{ padding: '2rem', animation: 'slide-down 0.4s ease-out' }}>
            
            {success ? (
              <div style={{ textAlign: 'center', padding: '3rem' }}>
                <div style={{
                  background: 'rgba(16, 185, 129, 0.1)',
                  borderRadius: '50%',
                  width: '64px',
                  height: '64px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  margin: '0 auto 1rem auto'
                }}>
                  <Check size={32} style={{ color: '#10b981' }} />
                </div>
                <h3>Routine Adopted!</h3>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                  Loading your dashboard checklist...
                </p>
              </div>
            ) : (
              <>
                <div className="flex justify-between align-center mb-lg">
                  <div>
                    <h3 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <Sparkles size={20} style={{ color: '#f59e0b' }} />
                      Step 2: AI Suggested Routine
                    </h3>
                    <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
                      Review this plan before importing it into your dashboard.
                    </p>
                  </div>
                  <button
                    onClick={() => setGeneratedRoutine(null)}
                    className="btn btn-secondary"
                    style={{ padding: '0.4rem 0.8rem', fontSize: '0.85rem' }}
                  >
                    Start Over
                  </button>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginBottom: '2rem' }}>
                  {generatedRoutine.map((item, idx) => (
                    <div key={idx} className="glass-card" style={{ background: 'rgba(255,255,255,0.01)', padding: '1rem 1.25rem' }}>
                      <div className="flex justify-between align-center mb-sm">
                        <div className="flex align-center gap-sm">
                          <span style={{
                            width: '24px',
                            height: '24px',
                            borderRadius: '50%',
                            background: 'var(--grad-primary)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: '0.8rem',
                            fontWeight: '700'
                          }}>{idx + 1}</span>
                          <span style={{ fontWeight: '700', fontSize: '1.1rem' }}>{item.name}</span>
                        </div>
                        <span className={`habit-category-badge badge-${item.category}`}>
                          {item.category}
                        </span>
                      </div>
                      <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                        {item.description}
                      </p>
                      <div style={{ marginTop: '0.5rem', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                        🗓️ Schedule: {item.frequency === 'daily' ? 'Daily' : item.frequency === 'weekly' ? 'Weekly' : 'Custom'}
                      </div>
                    </div>
                  ))}
                </div>

                <button
                  id="adopt-routine-submit-btn"
                  onClick={handleAdopt}
                  className="btn btn-primary w-full"
                  style={{ padding: '1rem', display: 'flex', gap: '0.5rem' }}
                  disabled={adopting}
                >
                  {adopting ? 'Importing Routine...' : 'Adopt & Import Routine to Dashboard'}
                  {!adopting && <ChevronRight size={18} />}
                </button>
              </>
            )}

          </div>
        )}

      </div>
    </div>
  );
}
