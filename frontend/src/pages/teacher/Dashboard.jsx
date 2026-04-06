import { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../../context/AuthContext';
import { BookOpen, Users, ClipboardList, TrendingUp, Award, Calendar, BarChart2 } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line } from 'recharts';

export default function TeacherDashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState({ subjects: 0, tests: 0, students: 0 });
  const [recentResults, setRecentResults] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [subRes, resRes] = await Promise.all([
          axios.get('/teacher/subjects'),
          axios.get('/teacher/results')
        ]);
        setStats(s => ({ ...s, subjects: subRes.data.subjects.length }));
        setRecentResults(resRes.data.results.slice(0, 5));
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const statCards = [
    { label: 'My Subjects', value: user?.subjects?.length || 0, icon: BookOpen, color: 'bg-blue-500', bg: 'bg-blue-50' },
    { label: 'Tests Created', value: stats.tests || '-', icon: ClipboardList, color: 'bg-purple-500', bg: 'bg-purple-50' },
    { label: 'Total Students', value: stats.students || '-', icon: Users, color: 'bg-green-500', bg: 'bg-green-50' },
    { label: 'Avg Score', value: recentResults.length ? (recentResults.reduce((a,b) => a + b.score, 0) / recentResults.length).toFixed(1) + '/10' : '-', icon: TrendingUp, color: 'bg-orange-500', bg: 'bg-orange-50' },
  ];

  const chartData = recentResults.map(r => ({
    name: r.student?.name?.split(' ')[0] || 'Student',
    score: r.score,
    topic: r.test?.topic
  }));

  return (
    <div className="space-y-6">
      {/* Welcome */}
      <div className="card bg-gradient-to-r from-primary to-blue-400 text-white">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">Welcome back, {user?.name?.split(' ')[0]}! 👋</h1>
            <p className="text-blue-100 mt-1 text-sm">Here's what's happening with your students today.</p>
          </div>
          <Award size={48} className="text-blue-200 hidden sm:block" />
        </div>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((s, i) => (
          <div key={i} className="card flex items-center gap-4">
            <div className={`w-12 h-12 ${s.bg} rounded-xl flex items-center justify-center flex-shrink-0`}>
              <s.icon size={22} className={s.color.replace('bg-', 'text-')} />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-800">{s.value}</p>
              <p className="text-xs text-gray-400 mt-0.5">{s.label}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent scores chart */}
        <div className="card">
          <h2 className="font-semibold text-gray-700 mb-4 flex items-center gap-2">
            <BarChart2 className="text-primary" size={18} />Recent Test Scores
          </h2>
          {chartData.length > 0 ? (
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis domain={[0, 10]} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="score" fill="#2563EB" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-48 flex items-center justify-center text-gray-400 text-sm">No test results yet</div>
          )}
        </div>

        {/* Recent results table */}
        <div className="card">
          <h2 className="font-semibold text-gray-700 mb-4 flex items-center gap-2">
            <ClipboardList className="text-primary" size={18} />Recent Submissions
          </h2>
          <div className="space-y-3">
            {recentResults.length > 0 ? recentResults.map((r, i) => (
              <div key={i} className="flex items-center justify-between py-2 border-b border-gray-50 last:border-0">
                <div>
                  <p className="text-sm font-medium text-gray-700">{r.student?.name}</p>
                  <p className="text-xs text-gray-400">{r.test?.topic || 'Test'} • {r.subject?.name}</p>
                </div>
                <div className="text-right">
                  <span className={`text-sm font-bold ${r.score >= 7 ? 'text-green-600' : r.score >= 5 ? 'text-yellow-600' : 'text-red-500'}`}>
                    {r.score}/10
                  </span>
                  <p className="text-xs text-gray-400">{r.grade}</p>
                </div>
              </div>
            )) : (
              <p className="text-sm text-gray-400 text-center py-8">No results yet</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
