import { useState, useEffect } from 'react';
import axios from 'axios';
import toast from 'react-hot-toast';
import { Download, BarChart2, Calendar, FileText, Search } from 'lucide-react';

const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const currentYear = new Date().getFullYear();
const currentMonth = new Date().getMonth() + 1;

export default function MonthlyReport() {
  const [subjects, setSubjects] = useState([]);
  const [selectedSubject, setSelectedSubject] = useState('');
  const [month, setMonth] = useState(currentMonth);
  const [year, setYear] = useState(currentYear);
  const [report, setReport] = useState([]);
  const [loading, setLoading] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [searched, setSearched] = useState(false);

  useEffect(() => {
    axios.get('/teacher/subjects').then(r => setSubjects(r.data.subjects));
  }, []);

  const fetchReport = async () => {
    if (!selectedSubject) { toast.error('Please select a subject'); return; }
    setLoading(true);
    try {
      const res = await axios.get(`/teacher/monthly-report?subjectId=${selectedSubject}&month=${month}&year=${year}`);
      setReport(res.data.report);
      setSearched(true);
    } catch (err) {
      toast.error('Failed to load report');
    } finally {
      setLoading(false);
    }
  };

  const downloadPDF = async () => {
    if (!selectedSubject) { toast.error('Please select a subject first'); return; }
    setDownloading(true);
    try {
      const res = await axios.get(`/reports/monthly/pdf?subjectId=${selectedSubject}&month=${month}&year=${year}`, { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement('a');
      a.href = url;
      a.download = `Monthly_Report_${MONTHS[month-1]}_${year}.pdf`;
      a.click();
      window.URL.revokeObjectURL(url);
      toast.success('PDF downloaded!');
    } catch (err) {
      toast.error('Failed to download PDF');
    } finally {
      setDownloading(false);
    }
  };

  const downloadStudentPDF = async (studentId, studentName) => {
    try {
      const res = await axios.get(`/reports/student/${studentId}/pdf?month=${month}&year=${year}`, { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement('a');
      a.href = url;
      a.download = `Report_${studentName.replace(/\s+/g, '_')}.pdf`;
      a.click();
      window.URL.revokeObjectURL(url);
      toast.success(`Downloaded ${studentName}'s report!`);
    } catch (err) {
      toast.error('Failed to download');
    }
  };

  const gradeColor = (g) => {
    if (g === 'Excellent') return 'bg-green-100 text-green-700';
    if (g === 'Good') return 'bg-blue-100 text-blue-700';
    if (g === 'Average') return 'bg-yellow-100 text-yellow-700';
    return 'bg-red-100 text-red-600';
  };

  const avgScore = report.length ? (report.reduce((a, b) => a + parseFloat(b.averageScore), 0) / report.length).toFixed(1) : 0;

  return (
    <div className="space-y-6">
      <div className="card">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 bg-primary rounded-xl flex items-center justify-center">
            <BarChart2 size={20} className="text-white" />
          </div>
          <div>
            <h1 className="font-bold text-gray-800 text-lg">Monthly Report</h1>
            <p className="text-xs text-gray-400">View and download monthly performance reports</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <select className="input sm:col-span-2" value={selectedSubject} onChange={e => setSelectedSubject(e.target.value)}>
            <option value="">-- Select Subject --</option>
            {subjects.map(s => <option key={s._id} value={s._id}>{s.name}</option>)}
          </select>
          <select className="input" value={month} onChange={e => setMonth(parseInt(e.target.value))}>
            {MONTHS.map((m, i) => <option key={i} value={i + 1}>{m}</option>)}
          </select>
          <select className="input" value={year} onChange={e => setYear(parseInt(e.target.value))}>
            {[currentYear, currentYear - 1, currentYear - 2].map(y => <option key={y} value={y}>{y}</option>)}
          </select>
        </div>

        <div className="flex gap-3 mt-4">
          <button onClick={fetchReport} disabled={loading}
            className="btn-primary flex items-center gap-2 flex-1">
            <Search size={16} />{loading ? 'Loading...' : 'Generate Report'}
          </button>
          <button onClick={downloadPDF} disabled={downloading || !searched}
            className="btn-secondary flex items-center gap-2 px-6">
            <Download size={16} />{downloading ? 'Downloading...' : 'Download PDF'}
          </button>
        </div>
      </div>

      {searched && (
        <>
          {/* Summary stats */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: 'Total Students', value: report.length, color: 'text-blue-500', bg: 'bg-blue-50' },
              { label: 'Class Average', value: `${avgScore}/10`, color: 'text-purple-500', bg: 'bg-purple-50' },
              { label: 'Scoring Well', value: report.filter(r => parseFloat(r.averageScore) >= 7).length, color: 'text-green-500', bg: 'bg-green-50' },
              { label: 'Need Attention', value: report.filter(r => parseFloat(r.averageScore) < 5).length, color: 'text-red-500', bg: 'bg-red-50' },
            ].map((s, i) => (
              <div key={i} className="card flex items-center gap-3 py-4">
                <div className={`w-10 h-10 ${s.bg} rounded-xl flex items-center justify-center`}>
                  <span className={`text-lg font-bold ${s.color}`}>{s.value}</span>
                </div>
                <span className="text-xs text-gray-400 font-medium">{s.label}</span>
              </div>
            ))}
          </div>

          {/* Report table */}
          <div className="card">
            <h2 className="font-semibold text-gray-700 mb-4">
              {MONTHS[month - 1]} {year} — Student Performance
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-xs text-gray-400 border-b border-gray-100">
                    <th className="pb-3 font-medium">Roll No</th>
                    <th className="pb-3 font-medium">Student Name</th>
                    <th className="pb-3 font-medium text-center">Tests Given</th>
                    <th className="pb-3 font-medium text-center">Avg Score</th>
                    <th className="pb-3 font-medium text-center">Attendance</th>
                    <th className="pb-3 font-medium text-center">Grade</th>
                    <th className="pb-3 font-medium text-center">Report</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {report.map((r, i) => (
                    <tr key={i} className="hover:bg-gray-50 transition-colors">
                      <td className="py-3 text-gray-400 text-xs">{r.student.rollNo || '-'}</td>
                      <td className="py-3 font-medium text-gray-700">{r.student.name}</td>
                      <td className="py-3 text-center text-gray-600">{r.testsGiven}</td>
                      <td className="py-3 text-center">
                        <span className={`font-bold ${parseFloat(r.averageScore) >= 7 ? 'text-green-600' : parseFloat(r.averageScore) >= 5 ? 'text-yellow-600' : 'text-red-500'}`}>
                          {r.averageScore}/10
                        </span>
                      </td>
                      <td className="py-3 text-center">
                        <span className={`text-sm font-medium ${parseFloat(r.attendancePercentage) >= 75 ? 'text-green-600' : 'text-red-500'}`}>
                          {r.attendancePercentage}%
                        </span>
                      </td>
                      <td className="py-3 text-center">
                        <span className={`text-xs px-2 py-1 rounded-full font-medium ${gradeColor(r.grade)}`}>{r.grade}</span>
                      </td>
                      <td className="py-3 text-center">
                        <button onClick={() => downloadStudentPDF(r.student._id || r.student.id, r.student.name)}
                          className="p-1.5 hover:bg-secondary rounded-lg transition-colors text-primary">
                          <Download size={14} />
                        </button>
                      </td>
                    </tr>
                  ))}
                  {report.length === 0 && (
                    <tr><td colSpan={7} className="text-center py-8 text-gray-400">No data found for this period</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
