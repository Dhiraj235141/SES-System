import { useState, useEffect } from 'react';
import axios from 'axios';
import toast from 'react-hot-toast';
import { BarChart2, Filter, Download, Search, TrendingUp, Users, Award } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

export default function TeacherResults() {
  const [subjects, setSubjects] = useState([]);
  const [results, setResults] = useState([]);
  const [filtered, setFiltered] = useState([]);
  const [selectedSubject, setSelectedSubject] = useState('');
  const [searchName, setSearchName] = useState('');
  const [gradeFilter, setGradeFilter] = useState('');
  const [loading, setLoading] = useState(false);
  const [fetched, setFetched] = useState(false);

  useEffect(() => {
    axios.get('/teacher/subjects').then(r => setSubjects(r.data.subjects));
  }, []);

  useEffect(() => {
    let data = [...results];
    if (searchName) data = data.filter(r => r.student?.name?.toLowerCase().includes(searchName.toLowerCase()) || r.student?.rollNo?.includes(searchName));
    if (gradeFilter) data = data.filter(r => r.grade === gradeFilter);
    setFiltered(data);
  }, [results, searchName, gradeFilter]);

  const fetchResults = async () => {
    setLoading(true);
    try {
      const url = selectedSubject ? `/teacher/results?subjectId=${selectedSubject}` : '/teacher/results';
      const res = await axios.get(url);
      setResults(res.data.results);
      setFiltered(res.data.results);
      setFetched(true);
    } catch (err) {
      toast.error('Failed to load results');
    } finally {
      setLoading(false);
    }
  };

  const downloadCSV = () => {
    const headers = ['Roll No', 'Student Name', 'Subject', 'Topic', 'Score', 'Grade', 'Easy', 'Medium', 'Hard', 'Date'];
    const rows = filtered.map(r => [
      r.student?.rollNo || '-',
      r.student?.name || '-',
      r.subject?.name || '-',
      r.test?.topic || '-',
      r.score + '/10',
      r.grade,
      (r.easyScore ?? '-') + '/4',
      (r.mediumScore ?? '-') + '/4',
      (r.hardScore ?? '-') + '/2',
      new Date(r.createdAt).toLocaleDateString()
    ]);
    const csv = [headers, ...rows].map(r => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Results_${new Date().toLocaleDateString()}.csv`;
    a.click();
    toast.success('CSV downloaded!');
  };

  const avgScore = filtered.length ? (filtered.reduce((a, b) => a + b.score, 0) / filtered.length).toFixed(1) : 0;
  const gradeDistribution = ['Excellent', 'Good', 'Average', 'Below Average', 'Poor'].map(g => ({
    grade: g, count: filtered.filter(r => r.grade === g).length
  }));

  const gradeColor = (g) => {
    if (g === 'Excellent') return 'bg-green-100 text-green-700';
    if (g === 'Good') return 'bg-blue-100 text-blue-700';
    if (g === 'Average') return 'bg-yellow-100 text-yellow-700';
    return 'bg-red-100 text-red-600';
  };

  const scoreColor = (s) => s >= 7 ? 'text-green-600' : s >= 5 ? 'text-yellow-600' : 'text-red-500';

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="card">
        <div className="flex items-center gap-3 mb-5">
          <div className="w-10 h-10 bg-primary rounded-xl flex items-center justify-center">
            <BarChart2 size={20} className="text-white" />
          </div>
          <div>
            <h1 className="font-bold text-gray-800 text-lg">Student Results</h1>
            <p className="text-xs text-gray-400">View and analyze all student test scores</p>
          </div>
        </div>

        {/* Filters */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-4">
          <select className="input" value={selectedSubject} onChange={e => setSelectedSubject(e.target.value)}>
            <option value="">All Subjects</option>
            {subjects.map(s => <option key={s._id} value={s._id}>{s.name}</option>)}
          </select>
          <div className="relative">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-300" />
            <input className="input pl-8" placeholder="Search by name or roll no..." value={searchName} onChange={e => setSearchName(e.target.value)} />
          </div>
          <select className="input" value={gradeFilter} onChange={e => setGradeFilter(e.target.value)}>
            <option value="">All Grades</option>
            {['Excellent', 'Good', 'Average', 'Below Average', 'Poor'].map(g => <option key={g} value={g}>{g}</option>)}
          </select>
        </div>

        <div className="flex gap-3">
          <button onClick={fetchResults} disabled={loading} className="btn-primary flex items-center gap-2 flex-1">
            <Search size={16} />{loading ? 'Loading...' : 'Load Results'}
          </button>
          {fetched && filtered.length > 0 && (
            <button onClick={downloadCSV} className="btn-secondary flex items-center gap-2 px-5">
              <Download size={16} />CSV
            </button>
          )}
        </div>
      </div>

      {fetched && (
        <>
          {/* Stats */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: 'Total Results', value: filtered.length, color: 'text-blue-500', bg: 'bg-blue-50' },
              { label: 'Average Score', value: `${avgScore}/10`, color: 'text-purple-500', bg: 'bg-purple-50' },
              { label: 'Excellent/Good', value: filtered.filter(r => ['Excellent','Good'].includes(r.grade)).length, color: 'text-green-500', bg: 'bg-green-50' },
              { label: 'Need Attention', value: filtered.filter(r => ['Below Average','Poor'].includes(r.grade)).length, color: 'text-red-500', bg: 'bg-red-50' },
            ].map((s, i) => (
              <div key={i} className="card flex items-center gap-3 py-4">
                <div className={`w-10 h-10 ${s.bg} rounded-xl flex items-center justify-center flex-shrink-0`}>
                  <span className={`text-sm font-bold ${s.color}`}>{s.value}</span>
                </div>
                <span className="text-xs text-gray-400 font-medium">{s.label}</span>
              </div>
            ))}
          </div>

          {/* Grade distribution chart */}
          {filtered.length > 0 && (
            <div className="card">
              <h2 className="font-semibold text-gray-700 mb-4 flex items-center gap-2">
                <Award size={16} className="text-primary" />Grade Distribution
              </h2>
              <ResponsiveContainer width="100%" height={180}>
                <BarChart data={gradeDistribution}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis dataKey="grade" tick={{ fontSize: 10 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="count" fill="#2563EB" radius={[4, 4, 0, 0]}
                    label={{ position: 'top', fontSize: 11, fill: '#6B7280' }} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}

          {/* Results table */}
          <div className="card">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-semibold text-gray-700 flex items-center gap-2">
                <Users size={16} className="text-primary" />All Results ({filtered.length})
              </h2>
            </div>
            {filtered.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-left text-xs text-gray-400 border-b border-gray-100">
                      <th className="pb-3 font-medium">Roll No</th>
                      <th className="pb-3 font-medium">Student</th>
                      <th className="pb-3 font-medium">Subject</th>
                      <th className="pb-3 font-medium">Topic</th>
                      <th className="pb-3 font-medium text-center">Score</th>
                      <th className="pb-3 font-medium text-center">Easy</th>
                      <th className="pb-3 font-medium text-center">Medium</th>
                      <th className="pb-3 font-medium text-center">Hard</th>
                      <th className="pb-3 font-medium text-center">Grade</th>
                      <th className="pb-3 font-medium">Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {filtered.map((r, i) => (
                      <tr key={i} className="hover:bg-gray-50 transition-colors">
                        <td className="py-3 text-xs text-gray-400">{r.student?.rollNo || '-'}</td>
                        <td className="py-3 font-medium text-gray-700">{r.student?.name}</td>
                        <td className="py-3 text-gray-500 text-xs">{r.subject?.name}</td>
                        <td className="py-3 text-gray-500 text-xs max-w-32 truncate">{r.test?.topic || '-'}</td>
                        <td className="py-3 text-center font-bold">
                          <span className={scoreColor(r.score)}>{r.score}/10</span>
                        </td>
                        <td className="py-3 text-center text-xs text-green-600">{r.easyScore ?? '-'}/4</td>
                        <td className="py-3 text-center text-xs text-yellow-600">{r.mediumScore ?? '-'}/4</td>
                        <td className="py-3 text-center text-xs text-red-500">{r.hardScore ?? '-'}/2</td>
                        <td className="py-3 text-center">
                          <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${gradeColor(r.grade)}`}>{r.grade}</span>
                        </td>
                        <td className="py-3 text-xs text-gray-400">{new Date(r.createdAt).toLocaleDateString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="text-center py-10 text-gray-400">
                <BarChart2 size={36} className="mx-auto mb-2 opacity-30" />
                <p>No results found for the selected filters</p>
              </div>
            )}
          </div>
        </>
      )}

      {!fetched && (
        <div className="card text-center py-16">
          <TrendingUp size={40} className="text-gray-200 mx-auto mb-3" />
          <p className="text-gray-400 font-medium">Select filters and click Load Results</p>
        </div>
      )}
    </div>
  );
}
