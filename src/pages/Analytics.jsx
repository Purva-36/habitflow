import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useHabits } from '../hooks/useHabits';
import { useMedications } from '../hooks/useMedications';
import { fetchHabitLogsForDate, fetchMedicationLogsForDate, getLocalDateString } from '../services/db';
import { Line, Bar } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  Filler
} from 'chart.js';
import { BarChart3, TrendingUp, ShieldCheck, HeartPulse, RefreshCw } from 'lucide-react';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

export default function Analytics() {
  const { currentUser } = useAuth();
  const { habits } = useHabits();
  const { medications } = useMedications();

  const [loading, setLoading] = useState(true);
  const [weeklyTrend, setWeeklyTrend] = useState([]); // [ { date, percentage } ]
  const [categoryData, setCategoryData] = useState({ fitness: 0, career: 0, health: 0, mindfulness: 0, other: 0 });
  const [medCompliance, setMedCompliance] = useState({ taken: 0, total: 0 });

  const loadAnalytics = useCallback(async () => {
    if (!currentUser) return;
    try {
      setLoading(true);

      // Get last 7 days dates
      const last7Days = [];
      const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
      for (let i = 6; i >= 0; i--) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        last7Days.push({
          dateStr: getLocalDateString(d),
          label: `${dayNames[d.getDay()]} (${d.getDate()})`
        });
      }

      // Fetch logs for habits and medications for the last 7 days
      const weeklyStats = [];
      const categoryCounts = { fitness: 0, career: 0, health: 0, mindfulness: 0, other: 0 };
      let totalMedsScheduled = 0;
      let totalMedsTaken = 0;

      await Promise.all(
        last7Days.map(async (day) => {
          // Habits
          const hLogs = await fetchHabitLogsForDate(currentUser.uid, day.dateStr);
          const completedCount = hLogs.filter(l => l.completed).length;
          const totalActive = habits.length; // fallback
          const pct = totalActive > 0 ? Math.round((completedCount / totalActive) * 100) : 0;
          
          weeklyStats.push({
            label: day.label,
            percentage: pct,
            rawDate: day.dateStr
          });

          // Aggregate category completion count
          hLogs.forEach(log => {
            if (log.completed) {
              const matchedHabit = habits.find(h => h.id === log.habitId);
              if (matchedHabit && categoryCounts[matchedHabit.category] !== undefined) {
                categoryCounts[matchedHabit.category]++;
              }
            }
          });

          // Medications
          const mLogs = await fetchMedicationLogsForDate(currentUser.uid, day.dateStr);
          totalMedsScheduled += medications.length;
          totalMedsTaken += mLogs.filter(l => l.taken).length;
        })
      );

      // Sort weeklyStats by date order (Promise.all might resolve out of order)
      weeklyStats.sort((a, b) => a.rawDate.localeCompare(b.rawDate));

      setWeeklyTrend(weeklyStats);
      setCategoryData(categoryCounts);
      setMedCompliance({ taken: totalMedsTaken, total: totalMedsScheduled });

    } catch (err) {
      console.error("Failed to compile analytics metrics:", err);
    } finally {
      setLoading(false);
    }
  }, [currentUser, habits, medications]);

  useEffect(() => {
    if (currentUser && habits.length >= 0 && medications.length >= 0) {
      loadAnalytics();
    }
  }, [currentUser, habits, medications, loadAnalytics]);

  // Chart config: Line chart options
  const lineChartData = {
    labels: weeklyTrend.map(w => w.label),
    datasets: [
      {
        label: 'Completion %',
        data: weeklyTrend.map(w => w.percentage),
        borderColor: '#8b5cf6',
        backgroundColor: 'rgba(139, 92, 246, 0.1)',
        tension: 0.4,
        fill: true,
        pointBackgroundColor: '#6366f1',
        pointHoverBackgroundColor: '#14b8a6',
        pointRadius: 4,
        pointHoverRadius: 6,
        borderWidth: 2
      }
    ]
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        backgroundColor: '#111827',
        titleFont: { family: 'Outfit', size: 13 },
        bodyFont: { family: 'Inter', size: 12 },
        borderColor: 'rgba(255,255,255,0.08)',
        borderWidth: 1
      }
    },
    scales: {
      y: {
        min: 0,
        max: 100,
        grid: { color: 'rgba(255, 255, 255, 0.04)' },
        ticks: { color: '#9ca3af', font: { family: 'Inter' }, callback: value => `${value}%` }
      },
      x: {
        grid: { display: false },
        ticks: { color: '#9ca3af', font: { family: 'Inter' } }
      }
    }
  };

  // Chart config: Bar chart options
  const barChartData = {
    labels: ['Fitness', 'Career', 'Health', 'Mindfulness', 'Other'],
    datasets: [
      {
        data: [categoryData.fitness, categoryData.career, categoryData.health, categoryData.mindfulness, categoryData.other],
        backgroundColor: [
          'rgba(16, 185, 129, 0.65)',
          'rgba(99, 102, 241, 0.65)',
          'rgba(244, 63, 94, 0.65)',
          'rgba(20, 184, 166, 0.65)',
          'rgba(156, 163, 175, 0.65)'
        ],
        borderColor: [
          '#10b981',
          '#6366f1',
          '#f43f5e',
          '#14b8a6',
          '#9ca3af'
        ],
        borderWidth: 1,
        borderRadius: 4
      }
    ]
  };

  const barChartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        backgroundColor: '#111827',
        titleFont: { family: 'Outfit', size: 13 },
        bodyFont: { family: 'Inter', size: 12 }
      }
    },
    scales: {
      y: {
        beginAtZero: true,
        grid: { color: 'rgba(255, 255, 255, 0.04)' },
        ticks: { color: '#9ca3af', font: { family: 'Inter' }, stepSize: 1 }
      },
      x: {
        grid: { display: false },
        ticks: { color: '#9ca3af', font: { family: 'Inter' } }
      }
    }
  };

  const compliancePercentage = medCompliance.total > 0 
    ? Math.round((medCompliance.taken / medCompliance.total) * 100) 
    : 100;

  return (
    <div style={{ width: '100%' }}>
      {/* Header */}
      <header className="page-header">
        <div>
          <h1 className="page-title">Analytics Room</h1>
          <p className="page-subtitle">Inspect historical completion curves, category breakdowns, and compliance ratios.</p>
        </div>
        <button className="btn btn-secondary" onClick={loadAnalytics} disabled={loading} title="Refresh Stats">
          <RefreshCw size={16} style={{ animation: loading ? 'spin 1.5s linear infinite' : 'none' }} />
          <span>Refresh</span>
        </button>
      </header>

      {loading ? (
        <div className="glass-card text-center" style={{ padding: '5rem 2rem' }}>
          <p>Compiling stats and tracking logs...</p>
        </div>
      ) : (
        <div className="grid-cols-1" style={{ gap: '2rem' }}>
          
          {/* Top Row cards */}
          <div className="grid-cols-2">
            
            {/* Weekly Line Chart */}
            <div className="glass-card" style={{ minHeight: '320px', display: 'flex', flexDirection: 'column' }}>
              <h3 className="mb-md" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '1.15rem' }}>
                <TrendingUp size={20} style={{ color: '#8b5cf6' }} />
                Weekly Completion Curve (Last 7 Days)
              </h3>
              <div style={{ flexGrow: 1, position: 'relative', minHeight: '220px' }}>
                <Line data={lineChartData} options={chartOptions} />
              </div>
            </div>

            {/* Category Bar Chart */}
            <div className="glass-card" style={{ minHeight: '320px', display: 'flex', flexDirection: 'column' }}>
              <h3 className="mb-md" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '1.15rem' }}>
                <BarChart3 size={20} style={{ color: '#14b8a6' }} />
                Completions by Category (Aggregated)
              </h3>
              <div style={{ flexGrow: 1, position: 'relative', minHeight: '220px' }}>
                <Bar data={barChartData} options={barChartOptions} />
              </div>
            </div>

          </div>

          {/* Bottom Row - Medication Compliance Card */}
          <div className="glass-card flex align-center justify-between" style={{ borderLeft: '4px solid #14b8a6', padding: '2rem' }}>
            <div className="flex align-center gap-md">
              <div style={{
                background: 'rgba(20, 184, 166, 0.1)',
                borderRadius: '50%',
                width: '56px',
                height: '56px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}>
                <HeartPulse size={30} style={{ color: '#14b8a6' }} />
              </div>
              <div>
                <h3 style={{ fontSize: '1.4rem', marginBottom: '0.25rem' }}>Senior Medication Compliance Rate</h3>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', maxWidth: '500px' }}>
                  A weekly audit of clinical medication tracking. High compliance is essential for sustaining optimal cardiovascular and metabolic stability.
                </p>
              </div>
            </div>

            <div style={{ textAlign: 'right' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', justifyContent: 'flex-end' }}>
                <ShieldCheck size={20} style={{ color: '#10b981' }} />
                <span style={{ fontSize: '2.5rem', fontWeight: '800', color: '#10b981', fontFamily: 'var(--font-heading)' }}>
                  {compliancePercentage}%
                </span>
              </div>
              <span style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
                Taken {medCompliance.taken} of {medCompliance.total} scheduled doses
              </span>
            </div>
          </div>

        </div>
      )}
    </div>
  );
}
