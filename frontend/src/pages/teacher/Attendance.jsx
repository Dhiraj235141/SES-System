import { useState, useEffect } from 'react';
import axios from 'axios';
import toast from 'react-hot-toast';
import { Calendar, Download, Search, Users } from 'lucide-react';

const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const currentYear = new Date().getFullYear();
const currentMonth = new Date().getMonth() + 1;

export default function TeacherAttendance() {
  const [subjects, setSubjects] = useState([]);
  const [selectedSubject, setSelectedSubject] = useState('');
  const [month, setMonth] = useState(currentMonth);
  const [year, setYear] = useState(currentYear);
  const [summary, setSummary] = useState([]);
  const [loading, setLoading] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [searched, setSearched] = useState(false);

  useEffect(() => {
    axios.get('/teacher/subjects').then(r => setSubjects(r.data.subjects));
  }, []);

  const fetchAttendance = async () => {
    if (!selectedSubject) { toast.error('Please select a subject'); return; }
    setLoading(true);
    try {
      const res = await axios.get(`/teacher/attendance?subjectId=${selectedSubject}&month=${month}&year=${year}`);
      setSummary(res.data.summary);
      setSearched(true);
    } catch (err) {
      toast.error('Failed to load attendance');
    } finally {
      setLoading(false);
    }
  };

  const downloadPDF = async () => {
    setDownloading(true);
    try {
      const res = await axios.get(`/reports/attendance/pdf?subjectId=${selectedSubject}&month=${month}&year=${year}`, { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement('a');
      a.href = url;
      a.download = `Attendance_${MONTHS[month-1]}_${year}.pdf`;
      a.click();
      window.URL.revokeObjectURL(url);
      toast.success('Attendance PDF downloaded!');
    } catch (err) {
      toast.error('Download failed');
    } finally {
      setDownloading(false);
    }
  };

  const avgAtt = summary.length ? (summary.reduce((a, b) => a + parseFloat(b.percentage), 0) / summary.length).toFixed(1) : 0;

  return (
    <div className="space-y-6">
      <div className="card">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 bg-primary rounded-xl flex items-center justify-center">
            <Calendar size={20} className="text-white" />
          </div>
          <div>
            <h1 className="font-bold text-gray-800 text-lg">Attendance Report</h1>
            <p className="text-xs text-gray-400">View monthly attendance and download reports</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <select className="input sm:col-span-2" value={selectedSubject} onChange={e => setSelectedSubject(e.target.value)}>
            <option value="">-- Select Subject --</option>
            {subjects.map(s => <option key={s._id} value={s._id}>{s.name} ({s.code})</option>)}
          </select>
          <select className="input" value={month} onChange={e => setMonth(parseInt(e.target.value))}>
            {MONTHS.map((m, i) => <option key={i} value={i + 1}>{m}</option>)}
          </select>
          <select className="input" value={year} onChange={e => setYear(parseInt(e.target.value))}>
            {[currentYear, currentYear - 1].map(y => <option key={y} value={y}>{y}</option>)}
          </select>
        </div>

        <div className="flex gap-3 mt-4">
          <button onClick={fetchAttendance} disabled={loading} className="btn-primary flex items-center gap-2 flex-1">
            <Search size={16} />{loading ? 'Loading...' : 'View Attendance'}
          </button>
          <button onClick={downloadPDF} disabled={downloading || !searched} className="btn-secondary flex items-center gap-2 px-6">
            <Download size={16} />{downloading ? 'Downloading...' : 'Download PDF'}
          </button>
        </div>
      </div>

      {searched && (
        <>
          <div className="grid grid-cols-3 gap-4">
            {[
              { label: 'Total Students', value: summary.length, color: 'text-blue-500', bg: 'bg-blue-50' },
              { label: 'Class Avg Attendance', value: `${avgAtt}%`, color: 'text-green-500', bg: 'bg-green-50' },
              { label: 'Below 75%', value: summary.filter(s => parseFloat(s.percentage) < 75).length, color: 'text-red-500', bg: 'bg-red-50' },
            ].map((s, i) => (
              <div key={i} className="card flex items-center gap-3 py-4">
                <div className={`w-10 h-10 ${s.bg} rounded-xl flex items-center justify-center flex-shrink-0`}>
                  <span className={`text-base font-bold ${s.color}`}>{s.value}</span>
                </div>
                <span className="text-xs text-gray-400 font-medium">{s.label}</span>
              </div>
            ))}
          </div>

          <div className="card">
            <h2 className="font-semibold text-gray-700 mb-4 flex items-center gap-2">
              <Users size={16} className="text-primary" />
              {MONTHS[month - 1]} {year} — Attendance Details
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-xs text-gray-400 border-b border-gray-100">
                    <th className="pb-3 font-medium">Roll No</th>
                    <th className="pb-3 font-medium">Student Name</th>
                    <th className="pb-3 font-medium text-center">Present</th>
                    <th className="pb-3 font-medium text-center">Total</th>
                    <th className="pb-3 font-medium text-center">Percentage</th>
                    <th className="pb-3 font-medium text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {summary.map((s, i) => {
                    const pct = parseFloat(s.percentage);
                    return (
                      <tr key={i} className="hover:bg-gray-50 transition-colors">
                        <td className="py-3 text-xs text-gray-400">{s.student.rollNo || '-'}</td>
                        <td className="py-3 font-medium text-gray-700">{s.student.name}</td>
                        <td className="py-3 text-center text-green-600 font-medium">{s.present}</td>
                        <td className="py-3 text-center text-gray-400">{s.total}</td>
                        <td className="py-3 text-center">
                          <div className="flex items-center justify-center gap-2">
                            <div className="w-16 bg-gray-100 rounded-full h-1.5">
                              <div className={`h-1.5 rounded-full ${pct >= 75 ? 'bg-green-500' : 'bg-red-400'}`} style={{ width: `${Math.min(pct, 100)}%` }} />
                            </div>
                            <span className={`text-sm font-bold ${pct >= 75 ? 'text-green-600' : 'text-red-500'}`}>{s.percentage}%</span>
                          </div>
                        </td>
                        <td className="py-3 text-center">
                          <span className={`text-xs px-2 py-1 rounded-full font-medium ${pct >= 75 ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-600'}`}>
                            {pct >= 75 ? '✓ Regular' : '⚠ Low'}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                  {summary.length === 0 && <tr><td colSpan={6} className="text-center py-8 text-gray-400">No attendance data found</td></tr>}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
