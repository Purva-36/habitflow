import React, { useState } from 'react';
import { getSavedGeminiKey, saveGeminiKey } from '../services/ai';
import { useAuth } from '../contexts/AuthContext';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { Key, Eye, EyeOff, Save, CheckCircle, AlertTriangle, ShieldCheck, Heart, Terminal } from 'lucide-react';

export default function Settings() {
  const { currentUser, isFirebase } = useAuth();
  const [apiKey, setApiKey] = useState(getSavedGeminiKey());
  const [showKey, setShowKey] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState({ status: '', message: '' });
  const [saveSuccess, setSaveSuccess] = useState(false);

  function handleSave(e) {
    e.preventDefault();
    saveGeminiKey(apiKey);
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 2000);
  }

  async function handleTestKey() {
    if (!apiKey) {
      return setTestResult({ status: 'error', message: 'Please enter a key before testing.' });
    }

    try {
      setTesting(true);
      setTestResult({ status: 'pending', message: 'Invoking test call to Gemini...' });
      
      const ai = new GoogleGenerativeAI({ apiKey });
      const model = ai.getGenerativeModel({ model: 'gemini-1.5-flash' });
      const result = await model.generateContent({
        contents: [{ role: 'user', parts: [{ text: "Write exactly two words: 'Key Valid'." }] }]
      });

      const responseText = result.response.text().trim();
      if (responseText.toLowerCase().includes('valid')) {
        setTestResult({ status: 'success', message: 'API Key verified successfully! Gemini is active.' });
      } else {
        setTestResult({ status: 'warning', message: `Key accepted, but response was unexpected: "${responseText}"` });
      }
    } catch (err) {
      console.error(err);
      setTestResult({ 
        status: 'error', 
        message: err.message || 'Verification failed. Please double check the key format and permissions.' 
      });
    } finally {
      setTesting(false);
    }
  }

  return (
    <div style={{ width: '100%', maxWidth: '800px' }}>
      {/* Header */}
      <header className="page-header">
        <div>
          <h1 className="page-title">Settings</h1>
          <p className="page-subtitle">Configure AI components, key managers, and access local storage details.</p>
        </div>
      </header>

      <div className="grid-cols-1" style={{ gap: '2rem' }}>
        
        {/* API Key settings card */}
        <section className="glass-card" style={{ padding: '2rem' }}>
          <h3 className="mb-md" style={{ display: 'flex', align: 'center', gap: '0.5rem' }}>
            <Key size={20} style={{ color: '#8b5cf6' }} />
            Gemini AI Settings
          </h3>
          
          <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginBottom: '1.5rem', lineHeight: '1.4' }}>
            To power the <strong>AI Accountability Coach</strong> and the <strong>AI Routine Generator</strong> with real generative AI, input a Google Gemini API Key. Your key is stored securely in your browser's local sandbox and is only sent directly to Google APIs.
          </p>

          <form onSubmit={handleSave}>
            <div className="form-group" style={{ position: 'relative' }}>
              <label className="form-label" htmlFor="gemini-api-key-input">Gemini API Key</label>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <input
                  id="gemini-api-key-input"
                  type={showKey ? 'text' : 'password'}
                  className="form-input"
                  placeholder="AIzaSy..."
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                  style={{ fontFamily: showKey ? 'monospace' : 'inherit' }}
                />
                <button
                  type="button"
                  onClick={() => setShowKey(!showKey)}
                  style={{
                    background: 'rgba(255,255,255,0.03)',
                    border: '1px solid var(--border-light)',
                    borderRadius: 'var(--radius-md)',
                    padding: '0.5rem 1rem',
                    cursor: 'pointer'
                  }}
                  title={showKey ? 'Hide Key' : 'Show Key'}
                >
                  {showKey ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <div style={{ display: 'flex', gap: '1rem', marginTop: '1.5rem' }}>
              <button type="submit" className="btn btn-primary" style={{ display: 'flex', gap: '4px' }}>
                <Save size={16} />
                <span>{saveSuccess ? 'Saved!' : 'Save Key'}</span>
              </button>

              <button
                type="button"
                onClick={handleTestKey}
                className="btn btn-secondary"
                disabled={testing || !apiKey}
              >
                {testing ? 'Testing...' : 'Test Connection'}
              </button>
            </div>
          </form>

          {/* Test connection report */}
          {testResult.message && (
            <div style={{
              marginTop: '1.5rem',
              padding: '1rem',
              borderRadius: 'var(--radius-md)',
              fontSize: '0.85rem',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              background: 
                testResult.status === 'success' ? 'rgba(16, 185, 129, 0.1)' :
                testResult.status === 'error' ? 'rgba(244, 63, 94, 0.1)' :
                testResult.status === 'pending' ? 'rgba(139, 92, 246, 0.1)' : 'rgba(245, 158, 11, 0.1)',
              border: `1px solid ${
                testResult.status === 'success' ? 'rgba(16, 185, 129, 0.3)' :
                testResult.status === 'error' ? 'rgba(244, 63, 94, 0.3)' :
                testResult.status === 'pending' ? 'rgba(139, 92, 246, 0.3)' : 'rgba(245, 158, 11, 0.3)'
              }`,
              color: 
                testResult.status === 'success' ? '#34d399' :
                testResult.status === 'error' ? '#fca5a5' :
                testResult.status === 'pending' ? '#a5b4fc' : '#fcd34d'
            }}>
              {testResult.status === 'success' ? <ShieldCheck size={18} /> : <AlertTriangle size={18} />}
              <span>{testResult.message}</span>
            </div>
          )}

          {!apiKey && (
            <div style={{
              marginTop: '1.5rem',
              padding: '1rem',
              background: 'rgba(20, 184, 166, 0.05)',
              border: '1px solid rgba(20, 184, 166, 0.15)',
              borderRadius: 'var(--radius-md)',
              fontSize: '0.85rem',
              color: '#14b8a6'
            }}>
              💡 <strong>No Key Configured:</strong> The application is currently running using the <strong>Local Template Engine</strong>. AI messages and goals are generated using local rules. Add a Gemini API Key to enable dynamic LLM generations!
            </div>
          )}
        </section>

        {/* Database & Account status card */}
        <section className="glass-card" style={{ padding: '2rem' }}>
          <h3 className="mb-md" style={{ display: 'flex', align: 'center', gap: '0.5rem' }}>
            <Terminal size={20} style={{ color: '#14b8a6' }} />
            Application State & Connections
          </h3>
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            
            <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '0.75rem', borderBottom: '1px solid var(--border-light)' }}>
              <span style={{ color: 'var(--text-secondary)' }}>User Profile</span>
              <strong style={{ color: 'var(--text-primary)' }}>{currentUser?.displayName || 'Mock Session'}</strong>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '0.75rem', borderBottom: '1px solid var(--border-light)' }}>
              <span style={{ color: 'var(--text-secondary)' }}>Account Email</span>
              <strong style={{ color: 'var(--text-primary)' }}>{currentUser?.email}</strong>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '0.75rem', borderBottom: '1px solid var(--border-light)' }}>
              <span style={{ color: 'var(--text-secondary)' }}>Storage Engine</span>
              <strong style={{ 
                color: isFirebase ? '#10b981' : '#14b8a6', 
                background: isFirebase ? 'rgba(16,185,129,0.1)' : 'rgba(20,184,166,0.1)',
                padding: '2px 8px',
                borderRadius: '4px',
                fontSize: '0.8rem'
              }}>
                {isFirebase ? 'Cloud Firebase Active' : 'Local Sandbox Simulator'}
              </strong>
            </div>

            {!isFirebase && (
              <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)', lineHeight: '1.4' }}>
                ℹ️ To switch from the <strong>Local Sandbox Simulator</strong> to <strong>Cloud Firebase</strong>, copy the `.env.example` file to `.env.local` at the root of the project folder and populate it with your Firebase project configurations. The app will automatically connect on reload.
              </div>
            )}
          </div>
        </section>

        {/* Footer credits */}
        <div style={{ textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.8rem' }}>
          HabitFlow v1.0.0 — Crafted with <Heart size={10} style={{ color: '#f43f5e' }} /> for Senior Wellness & Behavioral Growth.
        </div>
      </div>
    </div>
  );
}
