import React, { useState } from 'react';
import { useMedications } from '../hooks/useMedications';
import { Pill, Plus, Trash2, Clock, Info, ShieldAlert } from 'lucide-react';

export default function MedicationManager() {
  const { medications, addMedication, removeMedication, loading } = useMedications();
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState('');
  const [dosage, setDosage] = useState('');
  const [time, setTime] = useState('08:00');
  const [instructions, setInstructions] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    if (!name.trim()) return setFormError('Medication name is required');
    if (!dosage.trim()) return setFormError('Dosage (e.g. 500mg, 1 tablet) is required');
    if (!time) return setFormError('Schedule time is required');

    try {
      setSubmitting(true);
      setFormError('');
      await addMedication({
        name,
        dosage,
        time,
        instructions
      });
      // Reset
      setName('');
      setDosage('');
      setTime('08:00');
      setInstructions('');
      setShowForm(false);
    } catch (err) {
      setFormError(err.message || 'Failed to schedule medication');
    } finally {
      setSubmitting(false);
    }
  }

  // Pre-fill helper for common medicines to make entry simple
  const commonMedSuggestions = [
    { name: 'Metformin', dosage: '500mg', instructions: 'Take twice daily with breakfast and dinner' },
    { name: 'Lisinopril', dosage: '10mg', instructions: 'Take once daily in the morning' },
    { name: 'Aspirin', dosage: '81mg', instructions: 'Take once daily after a meal' },
    { name: 'Levothyroxine', dosage: '50mcg', instructions: 'Take on empty stomach 30 mins before breakfast' }
  ];

  return (
    <div style={{ width: '100%' }}>
      {/* Header */}
      <header className="page-header">
        <div>
          <h1 className="page-title">Medications Schedule</h1>
          <p className="page-subtitle">Add medical routines, configure dosage instructions, and review missed medication warnings.</p>
        </div>
        <button 
          className="btn btn-primary"
          onClick={() => {
            setShowForm(!showForm);
            setFormError('');
          }}
        >
          {showForm ? 'Close Scheduler' : 'Add Medication Schedule'}
        </button>
      </header>

      {/* Senior care notice */}
      <div className="glass-card flex align-center gap-md mb-lg" style={{ borderLeft: '4px solid #8b5cf6', background: 'rgba(139, 92, 246, 0.05)' }}>
        <ShieldAlert size={24} style={{ color: '#8b5cf6', flexShrink: 0 }} />
        <div>
          <h4 style={{ fontSize: '1rem', color: 'var(--text-primary)' }}>Caregiver & Senior Mode Active</h4>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
            To improve legibility, you can activate <strong>Senior Mode</strong> in the sidebar. This scales fonts, enlarges interactive checkboxes, and centers alarms.
          </p>
        </div>
      </div>

      {/* Scheduler Form */}
      {showForm && (
        <div className="glass-card mb-lg" style={{ maxWidth: '600px', animation: 'slide-down 0.3s ease-out' }}>
          <h3 className="mb-md">Schedule a Medication</h3>

          {/* Quick presets helper */}
          <div className="mb-md">
            <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', display: 'block', marginBottom: '0.5rem' }}>
              💡 Quick Pre-fill Templates:
            </span>
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              {commonMedSuggestions.map((s, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    setName(s.name);
                    setDosage(s.dosage);
                    setInstructions(s.instructions);
                  }}
                  style={{
                    background: 'rgba(255,255,255,0.03)',
                    border: '1px solid var(--border-light)',
                    borderRadius: 'var(--radius-sm)',
                    padding: '4px 8px',
                    fontSize: '0.8rem',
                    cursor: 'pointer'
                  }}
                  onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,0.08)'}
                  onMouseLeave={e => e.currentTarget.style.background = 'rgba(255,255,255,0.03)'}
                >
                  {s.name}
                </button>
              ))}
            </div>
          </div>
          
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
              <label className="form-label" htmlFor="med-name-input">Medication Name</label>
              <input
                id="med-name-input"
                type="text"
                className="form-input"
                placeholder="e.g. Metformin"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>

            <div className="grid-cols-2">
              <div className="form-group">
                <label className="form-label" htmlFor="med-dosage-input">Dosage (Strength/Amount)</label>
                <input
                  id="med-dosage-input"
                  type="text"
                  className="form-input"
                  placeholder="e.g. 500mg or 1 Tablet"
                  value={dosage}
                  onChange={(e) => setDosage(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="med-time-input">Scheduled Intake Time</label>
                <input
                  id="med-time-input"
                  type="time"
                  className="form-input"
                  value={time}
                  onChange={(e) => setTime(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="med-instructions-input">Intake Instructions</label>
              <textarea
                id="med-instructions-input"
                className="form-input"
                placeholder="e.g. Take with breakfast. Do not take on empty stomach."
                value={instructions}
                onChange={(e) => setInstructions(e.target.value)}
                rows={2}
                maxLength={150}
              />
            </div>

            <button
              id="medication-schedule-submit-btn"
              type="submit"
              className="btn btn-primary mt-md"
              disabled={submitting}
            >
              {submitting ? 'Scheduling...' : 'Add Schedule'}
            </button>
          </form>
        </div>
      )}

      {/* Medications Schedule List */}
      {loading ? (
        <div className="glass-card text-center" style={{ padding: '4rem' }}>
          <p>Syncing medication logs...</p>
        </div>
      ) : medications.length === 0 ? (
        <div className="glass-card text-center" style={{ padding: '4rem' }}>
          <Pill size={48} style={{ color: 'var(--text-muted)', marginBottom: '1rem' }} />
          <h3>No Medications Scheduled</h3>
          <p style={{ color: 'var(--text-secondary)', margin: '0.5rem 0 1.5rem 0' }}>
            Ensure healthcare routines are followed by registering medications.
          </p>
          <button className="btn btn-primary" onClick={() => setShowForm(true)}>Add Medication</button>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {medications.map((med) => (
            <div key={med.id} className="glass-card" style={{ borderLeft: '4px solid #14b8a6', padding: '1.25rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
                
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                  <div style={{
                    background: 'rgba(20, 184, 166, 0.1)',
                    borderRadius: '50%',
                    width: '44px',
                    height: '44px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}>
                    <Pill size={22} style={{ color: '#14b8a6' }} />
                  </div>
                  <div>
                    <h3 style={{ fontSize: '1.2rem', margin: 0 }}>{med.name}</h3>
                    <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                      Dosage: <strong>{med.dosage}</strong>
                    </span>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
                  <div className="flex align-center gap-sm" style={{ background: 'rgba(255,255,255,0.03)', padding: '0.5rem 0.75rem', borderRadius: 'var(--radius-sm)' }}>
                    <Clock size={16} style={{ color: '#8b5cf6' }} />
                    <span style={{ fontWeight: '700', letterSpacing: '0.05em' }}>{med.time}</span>
                  </div>

                  <button
                    onClick={() => removeMedication(med.id)}
                    style={{
                      background: 'transparent',
                      border: '1px solid var(--border-light)',
                      color: 'var(--text-muted)',
                      cursor: 'pointer',
                      padding: '8px',
                      borderRadius: 'var(--radius-sm)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center'
                    }}
                    onMouseEnter={e => {
                      e.currentTarget.style.color = '#f43f5e';
                      e.currentTarget.style.borderColor = 'rgba(244,63,94,0.3)';
                    }}
                    onMouseLeave={e => {
                      e.currentTarget.style.color = 'var(--text-muted)';
                      e.currentTarget.style.borderColor = 'var(--border-light)';
                    }}
                    title="Remove Schedule"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>

              </div>

              {med.instructions && (
                <div style={{
                  marginTop: '1rem',
                  paddingTop: '0.75rem',
                  borderTop: '1px solid var(--border-light)',
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: '0.5rem',
                  fontSize: '0.9rem',
                  color: 'var(--text-secondary)'
                }}>
                  <Info size={16} style={{ color: '#14b8a6', flexShrink: 0, marginTop: '2px' }} />
                  <span>{med.instructions}</span>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
