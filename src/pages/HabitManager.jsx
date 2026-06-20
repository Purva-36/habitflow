import React, { useState } from 'react';
import { useHabits } from '../hooks/useHabits';
import { Trash2, Archive, Calendar, Flame, AlertCircle } from 'lucide-react';

export default function HabitManager() {
  const { habits, addHabit, removeHabit, loading, error } = useHabits();
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('fitness');
  const [frequency, setFrequency] = useState('daily');
  const [customDays, setCustomDays] = useState([]); // [0,1,2,3,4,5,6]
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  const weekDays = [
    { label: 'S', value: 0 },
    { label: 'M', value: 1 },
    { label: 'T', value: 2 },
    { label: 'W', value: 3 },
    { label: 'T', value: 4 },
    { label: 'F', value: 5 },
    { label: 'S', value: 6 }
  ];

  const categories = [
    { value: 'fitness', label: '💪 Fitness & Sport' },
    { value: 'career', label: '💼 Career & Learning' },
    { value: 'health', label: '🥗 Health & Nutrition' },
    { value: 'mindfulness', label: '🧘 Mindfulness & Spirit' },
    { value: 'other', label: '⭐ Other routines' }
  ];

  function handleDayToggle(dayValue) {
    setCustomDays(prev => 
      prev.includes(dayValue)
        ? prev.filter(d => d !== dayValue)
        : [...prev, dayValue]
    );
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!name.trim()) return setFormError('Habit name is required');
    if (frequency === 'custom' && customDays.length === 0) {
      return setFormError('Please select at least one day for custom scheduling');
    }

    try {
      setSubmitting(true);
      setFormError('');
      await addHabit({
        name,
        description,
        category,
        frequency,
        customDays: frequency === 'custom' ? customDays : []
      });
      // Reset form
      setName('');
      setDescription('');
      setCategory('fitness');
      setFrequency('daily');
      setCustomDays([]);
      setShowForm(false);
    } catch (err) {
      setFormError(err.message || 'Failed to create habit');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div style={{ width: '100%' }}>
      {/* Header */}
      <header className="page-header">
        <div>
          <h1 className="page-title">Habits Hub</h1>
          <p className="page-subtitle">Formulate long-term behaviors, manage schedules, and track active streaks.</p>
        </div>
        <button 
          className="btn btn-primary"
          onClick={() => {
            setShowForm(!showForm);
            setFormError('');
          }}
        >
          {showForm ? 'Close Editor' : 'Create Custom Habit'}
        </button>
      </header>

      {/* Error state */}
      {error && (
        <div className="notification-banner" style={{ background: 'var(--grad-danger)' }}>
          <AlertCircle size={20} />
          <span>Error loading habits: {error}</span>
        </div>
      )}

      {/* Creation Form */}
      {showForm && (
        <div className="glass-card mb-lg" style={{ maxWidth: '600px', animation: 'slide-down 0.3s ease-out' }}>
          <h3 className="mb-md">New Routine Builder</h3>
          
          {formError && (
            <div style={{
              background: 'rgba(244, 63, 94, 0.1)',
              border: '1px solid rgba(244, 63, 94, 0.3)',
              color: '#f43f5e',
              padding: '0.5rem',
              borderRadius: '6px',
              marginBottom: '1rem',
              fontSize: '0.85rem'
            }}>
              ⚠️ {formError}
            </div>
          )}

          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label" htmlFor="habit-name-input">Habit Name</label>
              <input
                id="habit-name-input"
                type="text"
                className="form-input"
                placeholder="e.g. 20-min Cardio Walk"
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={40}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="habit-desc-input">Description / Notes</label>
              <textarea
                id="habit-desc-input"
                className="form-input"
                placeholder="e.g. Put running shoes next to the bed"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={2}
                maxLength={100}
              />
            </div>

            <div className="grid-cols-2">
              <div className="form-group">
                <label className="form-label" htmlFor="habit-category-select">Category</label>
                <select
                  id="habit-category-select"
                  className="form-input"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  style={{ background: 'var(--bg-deep)' }}
                >
                  {categories.map(c => (
                    <option key={c.value} value={c.value}>{c.label}</option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="habit-frequency-select">Frequency</label>
                <select
                  id="habit-frequency-select"
                  className="form-input"
                  value={frequency}
                  onChange={(e) => setFrequency(e.target.value)}
                  style={{ background: 'var(--bg-deep)' }}
                >
                  <option value="daily">Every Day</option>
                  <option value="weekly">Once a Week</option>
                  <option value="custom">Specific Weekdays</option>
                </select>
              </div>
            </div>

            {/* Custom Days Picker */}
            {frequency === 'custom' && (
              <div className="form-group">
                <label className="form-label">Days to Repeat</label>
                <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.25rem' }}>
                  {weekDays.map(day => {
                    const isSelected = customDays.includes(day.value);
                    return (
                      <button
                        key={day.value}
                        type="button"
                        onClick={() => handleDayToggle(day.value)}
                        style={{
                          width: '36px',
                          height: '36px',
                          borderRadius: '50%',
                          border: isSelected ? 'none' : '1px solid var(--border-light)',
                          background: isSelected ? 'var(--grad-secondary)' : 'rgba(255, 255, 255, 0.02)',
                          color: isSelected ? '#000' : 'var(--text-secondary)',
                          cursor: 'pointer',
                          fontWeight: '700',
                          transition: 'all 0.2s'
                        }}
                      >
                        {day.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <button
              id="create-habit-submit-btn"
              type="submit"
              className="btn btn-primary mt-md"
              disabled={submitting}
            >
              {submitting ? 'Creating...' : 'Create Habit'}
            </button>
          </form>
        </div>
      )}

      {/* Habits Grid */}
      {loading ? (
        <div className="glass-card text-center" style={{ padding: '4rem' }}>
          <p>Syncing routines...</p>
        </div>
      ) : habits.length === 0 ? (
        <div className="glass-card text-center" style={{ padding: '4rem' }}>
          <h3>No Active Habits</h3>
          <p style={{ color: 'var(--text-secondary)', margin: '0.5rem 0 1.5rem 0' }}>
            Get started by adding a custom habit or testing our AI generator.
          </p>
          <button className="btn btn-primary" onClick={() => setShowForm(true)}>Add Habit</button>
        </div>
      ) : (
        <div className="grid-cols-3">
          {habits.map((habit) => (
            <div key={habit.id} className="glass-card habit-card">
              <div className="habit-header">
                <h4 className="habit-name">{habit.name}</h4>
                <span className={`habit-category-badge badge-${habit.category}`}>
                  {habit.category}
                </span>
              </div>

              <p className="habit-body">{habit.description || 'No notes added.'}</p>

              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                <Calendar size={14} />
                <span>
                  {habit.frequency === 'daily' && 'Daily'}
                  {habit.frequency === 'weekly' && 'Weekly'}
                  {habit.frequency === 'custom' && `Days: ${habit.customDays.map(d => ['Su','Mo','Tu','We','Th','Fr','Sa'][d]).join(', ')}`}
                </span>
              </div>

              <div className="habit-footer">
                <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
                  <div className="streak-counter" title="Current streak">
                    <Flame size={18} className="streak-flame" />
                    <span>{habit.streak || 0}</span>
                  </div>
                  <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                    Best: {habit.maxStreak || 0}
                  </span>
                </div>

                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <button 
                    onClick={() => removeHabit(habit.id)}
                    style={{
                      background: 'transparent',
                      border: 'none',
                      color: 'var(--text-muted)',
                      cursor: 'pointer',
                      padding: '4px',
                      borderRadius: 'var(--radius-sm)'
                    }}
                    onMouseEnter={(e) => e.currentTarget.style.color = '#f43f5e'}
                    onMouseLeave={(e) => e.currentTarget.style.color = 'var(--text-muted)'}
                    title="Delete Habit"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
