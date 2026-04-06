import { useState, useEffect } from 'react';
import axios from 'axios';
import toast from 'react-hot-toast';
import { Users, GraduationCap, BookOpen, Plus, ToggleLeft, ToggleRight, Shield } from 'lucide-react';

const BRANCHES = ['Computer Science', 'Information Technology', 'Electronics', 'Mechanical', 'Civil', 'Electrical', 'Chemical', 'Other'];
const YEARS = ['First Year', 'Second Year', 'Third Year', 'Fourth Year'];

export default function AdminDashboard() {
  const [stats, setStats] = useState({ totalStudents: 0, totalTeachers: 0, totalSubjects: 0 });
  const [users, setUsers] = useState([]);
  const [tab, setTab] = useState('teachers');
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', password: '', rollNo: '', year: '', branch: '', division: '' });
  const [loading, setLoading] = useState(false);
  const [filterYear, setFilterYear] = useState('');
  const [filterBranch, setFilterBranch] = useState('');

  useEffect(() => { fetchStats(); fetchUsers(); }, [tab]);

  const fetchStats = async () => { const res = await axios.get('/admin/stats'); setStats(res.data.stats); };
  const fetchUsers = async () => {
    const role = tab === 'teachers' ? 'teacher' : 'student';
    const res = await axios.get('/admin/users?role=' + role);
    setUsers(res.data.users);
  };

  const createUser = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const role = tab === 'teachers' ? 'teacher' : 'student';
      const classStr = tab === 'students' ? (form.year + (form.branch ? ' - ' + form.branch : '') + (form.division ? ' (' + form.division + ')' : '')) : '';
      await axios.post('/admin/users', { ...form, role, class: classStr });
      toast.success((role === 'teacher' ? 'Teacher' : 'Student') + ' created!');
      setShowForm(false);
      setForm({ name: '', email: '', password: '', rollNo: '', year: '', branch: '', division: '' });
      fetchUsers(); fetchStats();
    } catch (err) { toast.error(err.response?.data?.message || 'Failed'); }
    finally { setLoading(false); }
  };

  const toggleUser = async (id) => { await axios.put('/admin/users/' + id + '/toggle'); fetchUsers(); toast.success('Status updated'); };

  const filteredUsers = users.filter(u => {
    if (filterYear && u.year !== filterYear) return false;
    if (filterBranch && u.branch !== filterBranch) return false;
    return true;
  });

  return (
    <div className="space-y-6">
      <div className="card bg-gradient-to-r from-purple-600 to-purple-400 text-white">
        <div className="flex items-center justify-between">
          <div><h1 className="text-2xl font-bold">Admin Panel 🛡️</h1><p className="text-purple-100 mt-1 text-sm">Manage teachers, students and subjects</p></div>
          <Shield size={48} className="text-purple-200 hidden sm:block" />
        </div>
      </div>

      <div className="grid grid-cols-3 gap-4">
        {[
          { label: 'Total Students', value: stats.totalStudents, icon: GraduationCap, color: 'text-green-500', bg: 'bg-green-50' },
          { label: 'Total Teachers', value: stats.totalTeachers, icon: Users, color: 'text-blue-500', bg: 'bg-blue-50' },
          { label: 'Total Subjects', value: stats.totalSubjects, icon: BookOpen, color: 'text-purple-500', bg: 'bg-purple-50' },
        ].map((s, i) => (
          <div key={i} className="card flex items-center gap-4">
            <div className={'w-12 h-12 ' + s.bg + ' rounded-xl flex items-center justify-center'}><s.icon size={22} className={s.color} /></div>
            <div><p className="text-2xl font-bold text-gray-800">{s.value}</p><p className="text-xs text-gray-400">{s.label}</p></div>
          </div>
        ))}
      </div>

      <div className="card">
        <div className="flex items-center justify-between mb-4 flex-wrap gap-3">
          <div className="flex gap-2">
            {['teachers', 'students'].map(t => (
              <button key={t} onClick={() => { setTab(t); setShowForm(false); setFilterYear(''); setFilterBranch(''); }}
                className={'px-4 py-2 rounded-lg text-sm font-medium capitalize transition-all ' + (tab === t ? 'bg-primary text-white' : 'bg-secondary text-primary')}>
                {t}
              </button>
            ))}
          </div>
          <button onClick={() => setShowForm(!showForm)} className="btn-primary flex items-center gap-2 text-sm">
            <Plus size={16} />Add {tab === 'teachers' ? 'Teacher' : 'Student'}
          </button>
        </div>

        {tab === 'students' && (
          <div className="flex gap-3 mb-4">
            <select className="input text-sm py-1.5 flex-1" value={filterYear} onChange={e => setFilterYear(e.target.value)}>
              <option value="">All Years</option>
              {YEARS.map(y => <option key={y} value={y}>{y}</option>)}
            </select>
            <select className="input text-sm py-1.5 flex-1" value={filterBranch} onChange={e => setFilterBranch(e.target.value)}>
              <option value="">All Branches</option>
              {BRANCHES.map(b => <option key={b} value={b}>{b}</option>)}
            </select>
          </div>
        )}

        {showForm && (
          <form onSubmit={createUser} className="bg-secondary rounded-xl p-4 mb-4 grid grid-cols-2 gap-3">
            <input className="input" placeholder="Full Name *" value={form.name} onChange={e => setForm({...form, name: e.target.value})} required />
            <input className="input" type="email" placeholder="Email *" value={form.email} onChange={e => setForm({...form, email: e.target.value})} required />
            <input className="input" type="password" placeholder="Password *" value={form.password} onChange={e => setForm({...form, password: e.target.value})} required />
            {tab === 'students' && <>
              <input className="input" placeholder="Roll Number" value={form.rollNo} onChange={e => setForm({...form, rollNo: e.target.value})} />
              <select className="input" value={form.year} onChange={e => setForm({...form, year: e.target.value})}>
                <option value="">-- Select Year --</option>
                {YEARS.map(y => <option key={y} value={y}>{y}</option>)}
              </select>
              <select className="input" value={form.branch} onChange={e => setForm({...form, branch: e.target.value})}>
                <option value="">-- Select Branch --</option>
                {BRANCHES.map(b => <option key={b} value={b}>{b}</option>)}
              </select>
              <input className="input col-span-2" placeholder="Division / Section (e.g. A, B)" value={form.division} onChange={e => setForm({...form, division: e.target.value})} />
            </>}
            <div className="col-span-2 flex gap-2">
              <button type="submit" disabled={loading} className="btn-primary flex-1">{loading ? 'Creating...' : 'Create'}</button>
              <button type="button" onClick={() => setShowForm(false)} className="btn-secondary flex-1">Cancel</button>
            </div>
          </form>
        )}

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-gray-400 border-b border-gray-100">
                <th className="pb-3 font-medium">Name</th>
                <th className="pb-3 font-medium">Email</th>
                {tab === 'students' && <><th className="pb-3 font-medium">Roll No</th><th className="pb-3 font-medium">Year</th><th className="pb-3 font-medium">Branch</th><th className="pb-3 font-medium">Div</th></>}
                <th className="pb-3 font-medium">Status</th>
                <th className="pb-3 font-medium">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {filteredUsers.map(u => (
                <tr key={u._id} className="hover:bg-gray-50">
                  <td className="py-3 font-medium text-gray-700">{u.name}</td>
                  <td className="py-3 text-gray-400 text-xs">{u.email}</td>
                  {tab === 'students' && <><td className="py-3 text-gray-400 text-xs">{u.rollNo||'-'}</td><td className="py-3 text-gray-400 text-xs">{u.year||'-'}</td><td className="py-3 text-gray-400 text-xs">{u.branch||'-'}</td><td className="py-3 text-gray-400 text-xs">{u.division||'-'}</td></>}
                  <td className="py-3"><span className={'text-xs px-2 py-1 rounded-full font-medium ' + (u.isActive ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-500')}>{u.isActive ? 'Active' : 'Inactive'}</span></td>
                  <td className="py-3"><button onClick={() => toggleUser(u._id)}>{u.isActive ? <ToggleRight size={22} className="text-primary" /> : <ToggleLeft size={22} className="text-gray-300" />}</button></td>
                </tr>
              ))}
              {filteredUsers.length === 0 && <tr><td colSpan={8} className="text-center py-8 text-gray-400">No {tab} found</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
