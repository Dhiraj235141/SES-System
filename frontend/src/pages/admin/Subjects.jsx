import { useState, useEffect } from 'react';
import axios from 'axios';
import toast from 'react-hot-toast';
import { BookOpen, Plus, Users, UserCheck, X, ChevronDown, ChevronUp, CheckSquare, Square } from 'lucide-react';

const BRANCHES = ['Computer Science', 'Information Technology', 'Electronics', 'Mechanical', 'Civil', 'Electrical', 'Chemical', 'Other'];
const YEARS = ['First Year', 'Second Year', 'Third Year', 'Fourth Year'];

export default function AdminSubjects() {
  const [subjects, setSubjects] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [students, setStudents] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [expandedId, setExpandedId] = useState(null);
  const [form, setForm] = useState({ name: '', code: '', class: '', teacherId: '' });
  const [loading, setLoading] = useState(false);
  const [enrollLoading, setEnrollLoading] = useState(false);
  // Bulk enroll state per subject
  const [selectedStudents, setSelectedStudents] = useState({});
  const [filterYear, setFilterYear] = useState('');
  const [filterBranch, setFilterBranch] = useState('');

  useEffect(() => { fetchAll(); }, []);

  const fetchAll = async () => {
    const [subRes, teachRes, stuRes] = await Promise.all([
      axios.get('/admin/subjects'),
      axios.get('/admin/users?role=teacher'),
      axios.get('/admin/users?role=student')
    ]);
    setSubjects(subRes.data.subjects);
    setTeachers(teachRes.data.users);
    setStudents(stuRes.data.users);
  };

  const createSubject = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await axios.post('/admin/subjects', form);
      toast.success('Subject created!');
      setShowForm(false);
      setForm({ name: '', code: '', class: '', teacherId: '' });
      fetchAll();
    } catch (err) { toast.error(err.response?.data?.message || 'Failed'); }
    finally { setLoading(false); }
  };

  const getEnrolled = (subjectId) => students.filter(s => s.enrolledSubjects?.some(es => (es._id || es) === subjectId));

  const getUnenrolled = (subjectId) => {
    let unenrolled = students.filter(s => !s.enrolledSubjects?.some(es => (es._id || es) === subjectId));
    if (filterYear) unenrolled = unenrolled.filter(s => s.year === filterYear);
    if (filterBranch) unenrolled = unenrolled.filter(s => s.branch === filterBranch);
    return unenrolled;
  };

  const toggleStudent = (subjectId, studentId) => {
    setSelectedStudents(prev => {
      const current = prev[subjectId] || [];
      return { ...prev, [subjectId]: current.includes(studentId) ? current.filter(id => id !== studentId) : [...current, studentId] };
    });
  };

  const selectAll = (subjectId) => {
    const unenrolled = getUnenrolled(subjectId);
    setSelectedStudents(prev => ({ ...prev, [subjectId]: unenrolled.map(s => s._id) }));
  };

  const clearAll = (subjectId) => setSelectedStudents(prev => ({ ...prev, [subjectId]: [] }));

  const enrollSelected = async (subjectId) => {
    const ids = selectedStudents[subjectId] || [];
    if (ids.length === 0) { toast.error('Select at least one student'); return; }
    setEnrollLoading(true);
    try {
      await Promise.all(ids.map(studentId => axios.post('/admin/enroll', { studentId, subjectId })));
      toast.success(ids.length + ' student(s) enrolled!');
      setSelectedStudents(prev => ({ ...prev, [subjectId]: [] }));
      fetchAll();
    } catch (err) { toast.error('Enroll failed'); }
    finally { setEnrollLoading(false); }
  };

  return (
    <div className="space-y-6">
      <div className="card">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-primary rounded-xl flex items-center justify-center"><BookOpen size={20} className="text-white" /></div>
            <div><h1 className="font-bold text-gray-800 text-lg">Manage Subjects</h1><p className="text-xs text-gray-400">Create subjects, assign teachers & bulk enroll students</p></div>
          </div>
          <button onClick={() => setShowForm(!showForm)} className="btn-primary flex items-center gap-2 text-sm"><Plus size={16} />New Subject</button>
        </div>
      </div>

      {showForm && (
        <div className="card border-2 border-primary/20">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-gray-800">Create New Subject</h2>
            <button onClick={() => setShowForm(false)} className="text-gray-400"><X size={18} /></button>
          </div>
          <form onSubmit={createSubject} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div><label className="text-sm font-medium text-gray-700 mb-1 block">Subject Name *</label><input className="input" placeholder="e.g. Mathematics" value={form.name} onChange={e => setForm({...form, name: e.target.value})} required /></div>
            <div><label className="text-sm font-medium text-gray-700 mb-1 block">Subject Code *</label><input className="input" placeholder="e.g. MATH101" value={form.code} onChange={e => setForm({...form, code: e.target.value.toUpperCase()})} required /></div>
            <div><label className="text-sm font-medium text-gray-700 mb-1 block">Class / Group *</label><input className="input" placeholder="e.g. SE-A, FY-CS-B" value={form.class} onChange={e => setForm({...form, class: e.target.value})} required /></div>
            <div>
              <label className="text-sm font-medium text-gray-700 mb-1 block">Assign Teacher</label>
              <select className="input" value={form.teacherId} onChange={e => setForm({...form, teacherId: e.target.value})}>
                <option value="">-- Select Teacher --</option>
                {teachers.map(t => <option key={t._id} value={t._id}>{t.name}</option>)}
              </select>
            </div>
            <div className="sm:col-span-2 flex gap-3">
              <button type="submit" disabled={loading} className="btn-primary flex-1">{loading ? 'Creating...' : 'Create Subject'}</button>
              <button type="button" onClick={() => setShowForm(false)} className="btn-secondary flex-1">Cancel</button>
            </div>
          </form>
        </div>
      )}

      {subjects.length === 0 ? (
        <div className="card text-center py-16"><BookOpen size={40} className="text-gray-200 mx-auto mb-3" /><p className="text-gray-400">No subjects yet. Create one above!</p></div>
      ) : subjects.map(sub => {
        const enrolled = getEnrolled(sub._id);
        const unenrolled = getUnenrolled(sub._id);
        const selected = selectedStudents[sub._id] || [];
        const isOpen = expandedId === sub._id;
        return (
          <div key={sub._id} className="card">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3 flex-1 min-w-0">
                <div className="w-10 h-10 bg-secondary rounded-xl flex items-center justify-center flex-shrink-0"><BookOpen size={18} className="text-primary" /></div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="font-semibold text-gray-800">{sub.name}</h3>
                    <span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full font-mono">{sub.code}</span>
                    <span className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full">{sub.class}</span>
                  </div>
                  <div className="flex items-center gap-3 mt-1 text-xs text-gray-400">
                    <span><UserCheck size={11} className="inline mr-1" />{sub.teacher ? sub.teacher.name : <span className="text-orange-500">No teacher</span>}</span>
                    <span><Users size={11} className="inline mr-1" />{enrolled.length} enrolled</span>
                  </div>
                </div>
              </div>
              <button onClick={() => setExpandedId(isOpen ? null : sub._id)} className="btn-secondary text-xs px-3 py-1.5 flex items-center gap-1 flex-shrink-0">
                <Users size={12} />Enroll {isOpen ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
              </button>
            </div>

            {isOpen && (
              <div className="mt-4 pt-4 border-t border-gray-100 space-y-4">
                {/* Filters */}
                <div className="flex gap-3 flex-wrap">
                  <select className="input text-sm py-1.5 flex-1 min-w-32" value={filterYear} onChange={e => { setFilterYear(e.target.value); clearAll(sub._id); }}>
                    <option value="">All Years</option>
                    {YEARS.map(y => <option key={y} value={y}>{y}</option>)}
                  </select>
                  <select className="input text-sm py-1.5 flex-1 min-w-32" value={filterBranch} onChange={e => { setFilterBranch(e.target.value); clearAll(sub._id); }}>
                    <option value="">All Branches</option>
                    {BRANCHES.map(b => <option key={b} value={b}>{b}</option>)}
                  </select>
                </div>

                {/* Bulk select controls */}
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
                    Select Students to Enroll ({unenrolled.length} available)
                  </p>
                  <div className="flex gap-2">
                    <button onClick={() => selectAll(sub._id)} className="text-xs text-primary hover:underline font-medium">Select All</button>
                    <span className="text-gray-300">|</span>
                    <button onClick={() => clearAll(sub._id)} className="text-xs text-gray-400 hover:underline">Clear</button>
                  </div>
                </div>

                {/* Student checklist */}
                {unenrolled.length > 0 ? (
                  <div className="max-h-48 overflow-y-auto space-y-2 border border-gray-100 rounded-xl p-3">
                    {unenrolled.map(s => (
                      <label key={s._id} className={`flex items-center gap-3 p-2 rounded-lg cursor-pointer transition-all ${selected.includes(s._id) ? 'bg-blue-50 border border-primary/20' : 'hover:bg-gray-50'}`}>
                        <div onClick={() => toggleStudent(sub._id, s._id)} className="flex-shrink-0">
                          {selected.includes(s._id)
                            ? <CheckSquare size={18} className="text-primary" />
                            : <Square size={18} className="text-gray-300" />}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-gray-700">{s.name}</p>
                          <p className="text-xs text-gray-400">{s.rollNo || 'No Roll No'} • {s.year || ''} {s.branch || ''} {s.division ? '(' + s.division + ')' : ''}</p>
                        </div>
                      </label>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-gray-400 text-center py-3 bg-gray-50 rounded-xl">All students already enrolled</p>
                )}

                {/* Enroll button */}
                <button onClick={() => enrollSelected(sub._id)} disabled={enrollLoading || selected.length === 0}
                  className="w-full btn-primary py-2.5 flex items-center justify-center gap-2">
                  <UserCheck size={16} />
                  {enrollLoading ? 'Enrolling...' : `Enroll ${selected.length > 0 ? selected.length + ' Selected' : ''} Students`}
                </button>

                {/* Already enrolled */}
                {enrolled.length > 0 && (
                  <>
                    <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide">Already Enrolled ({enrolled.length})</p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {enrolled.map((s, i) => (
                        <div key={i} className="flex items-center gap-2 bg-green-50 rounded-lg px-3 py-2">
                          <div className="w-7 h-7 bg-green-200 rounded-lg flex items-center justify-center text-green-700 font-bold text-xs flex-shrink-0">{s.name.charAt(0)}</div>
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-gray-700 truncate">{s.name}</p>
                            <p className="text-xs text-gray-400">{s.rollNo || '-'} • {s.year || ''} {s.branch || ''}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
