import { useState, useEffect } from 'react';
import axios from 'axios';
import toast from 'react-hot-toast';
import { FileText, Clock, CheckCircle, AlertTriangle, Send, ChevronRight, X, Loader } from 'lucide-react';

export default function StudentAssignments() {
  const [assignments, setAssignments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeAssignment, setActiveAssignment] = useState(null);
  const [answers, setAnswers] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [filter, setFilter] = useState('all'); // all | pending | submitted

  useEffect(() => {
    fetchAssignments();
  }, []);

  const fetchAssignments = async () => {
    try {
      const res = await axios.get('/student/assignments');
      setAssignments(res.data.assignments);
    } catch (err) {
      toast.error('Failed to load assignments');
    } finally {
      setLoading(false);
    }
  };

  const openAssignment = async (assignmentId) => {
    try {
      // fetch full assignment with questions
      const res = await axios.get(`/student/assignments/${assignmentId}`);
      setActiveAssignment(res.data.assignment);
      setAnswers({});
    } catch (err) {
      toast.error('Failed to load assignment');
    }
  };

  const submitAssignment = async () => {
    if (!activeAssignment) return;
    setSubmitting(true);
    try {
      const answersArray = activeAssignment.questions.map((_, i) =>
        answers[i] !== undefined ? String(answers[i]) : ''
      );
      const res = await axios.post(`/student/assignments/${activeAssignment._id}/submit`, { answers: answersArray });
      toast.success(res.data.isLate ? 'Submitted! (Marked as late)' : 'Assignment submitted! 🎉');
      setActiveAssignment(null);
      fetchAssignments();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Submission failed');
    } finally {
      setSubmitting(false);
    }
  };

  const filteredAssignments = assignments.filter(a => {
    if (filter === 'pending') return !a.submitted;
    if (filter === 'submitted') return a.submitted;
    return true;
  });

  const now = new Date();
  const pendingCount = assignments.filter(a => !a.submitted).length;
  const submittedCount = assignments.filter(a => a.submitted).length;
  const overdueCount = assignments.filter(a => !a.submitted && now > new Date(a.deadline)).length;

  const getTimeLeft = (deadline) => {
    const diff = new Date(deadline) - now;
    if (diff <= 0) return { label: 'Overdue', urgent: true };
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    if (days > 0) return { label: `${days}d ${hours}h left`, urgent: days < 1 };
    if (hours > 0) return { label: `${hours}h left`, urgent: hours < 6 };
    const mins = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    return { label: `${mins}m left`, urgent: true };
  };

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <Loader size={24} className="animate-spin text-primary" />
    </div>
  );

  // Assignment detail view
  if (activeAssignment) {
    const isOverdue = now > new Date(activeAssignment.deadline);
    const answeredCount = Object.keys(answers).length;
    return (
      <div className="max-w-2xl mx-auto space-y-4">
        <div className="card">
          <div className="flex items-start justify-between gap-4 mb-4">
            <div>
              <h1 className="font-bold text-gray-800 text-lg">{activeAssignment.title}</h1>
              <p className="text-sm text-gray-400 mt-1">{activeAssignment.subject?.name}</p>
              {activeAssignment.description && <p className="text-sm text-gray-600 mt-2">{activeAssignment.description}</p>}
            </div>
            <button onClick={() => setActiveAssignment(null)} className="text-gray-400 hover:text-gray-600 flex-shrink-0">
              <X size={20} />
            </button>
          </div>
          <div className={`flex items-center gap-2 text-sm px-3 py-2 rounded-xl ${isOverdue ? 'bg-red-50 text-red-600' : 'bg-secondary text-primary'}`}>
            <Clock size={14} />
            <span>Deadline: {new Date(activeAssignment.deadline).toLocaleString()}</span>
            {isOverdue && <span className="font-bold ml-auto">⚠ Submitting late</span>}
          </div>
        </div>

        {activeAssignment.questions?.map((q, i) => (
          <div key={i} className={`card border-2 ${answers[i] !== undefined ? 'border-primary/20' : 'border-transparent'}`}>
            <div className="flex items-start gap-3 mb-4">
              <span className="w-7 h-7 bg-primary text-white rounded-lg text-xs font-bold flex items-center justify-center flex-shrink-0 mt-0.5">{i + 1}</span>
              <div className="flex-1">
                <span className={`text-xs px-2 py-0.5 rounded-full mr-2 ${q.type === 'mcq' ? 'bg-blue-100 text-blue-700' : 'bg-purple-100 text-purple-700'}`}>
                  {q.type === 'mcq' ? 'MCQ' : 'Short Answer'}
                </span>
                <p className="text-sm font-medium text-gray-800 mt-2">{q.question}</p>
              </div>
            </div>

            <div className="ml-10">
              {q.type === 'mcq' && q.options?.length > 0 ? (
                <div className="space-y-2">
                  {q.options.map((opt, j) => (
                    <label key={j} className={`flex items-center gap-3 p-3 rounded-xl cursor-pointer border-2 transition-all text-sm
                      ${answers[i] === j ? 'border-primary bg-secondary text-primary font-medium' : 'border-gray-100 hover:border-gray-200 text-gray-700'}`}>
                      <input type="radio" name={`q-${i}`} value={j} checked={answers[i] === j}
                        onChange={() => setAnswers(prev => ({ ...prev, [i]: j }))} className="hidden" />
                      <span className={`w-6 h-6 rounded-lg border-2 flex items-center justify-center text-xs font-bold flex-shrink-0
                        ${answers[i] === j ? 'border-primary bg-primary text-white' : 'border-gray-200'}`}>{['A','B','C','D'][j]}</span>
                      {opt}
                    </label>
                  ))}
                </div>
              ) : (
                <textarea className="input resize-none text-sm" rows={3}
                  placeholder="Write your answer here..."
                  value={answers[i] || ''}
                  onChange={e => setAnswers(prev => ({ ...prev, [i]: e.target.value }))} />
              )}
            </div>
          </div>
        ))}

        <button onClick={submitAssignment} disabled={submitting || answeredCount === 0}
          className="w-full btn-primary py-4 text-base font-bold sticky bottom-4 shadow-lg flex items-center justify-center gap-2">
          <Send size={18} />
          {submitting ? 'Submitting...' : `Submit Assignment (${answeredCount}/${activeAssignment.questions?.length || 0} answered)`}
          {isOverdue && <span className="text-yellow-300 text-sm ml-1">(Late)</span>}
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="card">
        <div className="flex items-center gap-3 mb-5">
          <div className="w-10 h-10 bg-primary rounded-xl flex items-center justify-center">
            <FileText size={20} className="text-white" />
          </div>
          <div>
            <h1 className="font-bold text-gray-800 text-lg">My Assignments</h1>
            <p className="text-xs text-gray-400">Complete and submit your assignments on time</p>
          </div>
        </div>

        {/* Quick stats */}
        <div className="grid grid-cols-3 gap-3 mb-5">
          {[
            { label: 'Pending', value: pendingCount, color: 'text-blue-500', bg: 'bg-blue-50' },
            { label: 'Submitted', value: submittedCount, color: 'text-green-500', bg: 'bg-green-50' },
            { label: 'Overdue', value: overdueCount, color: 'text-red-500', bg: 'bg-red-50' },
          ].map((s, i) => (
            <div key={i} className={`${s.bg} rounded-xl p-3 text-center`}>
              <p className={`text-xl font-bold ${s.color}`}>{s.value}</p>
              <p className="text-xs text-gray-400">{s.label}</p>
            </div>
          ))}
        </div>

        {/* Filter tabs */}
        <div className="flex gap-2">
          {['all', 'pending', 'submitted'].map(f => (
            <button key={f} onClick={() => setFilter(f)}
              className={`px-4 py-1.5 rounded-lg text-sm font-medium capitalize transition-all ${filter === f ? 'bg-primary text-white' : 'bg-secondary text-primary'}`}>
              {f}
            </button>
          ))}
        </div>
      </div>

      {/* Assignments list */}
      <div className="space-y-3">
        {filteredAssignments.length === 0 ? (
          <div className="card text-center py-16">
            <FileText size={40} className="text-gray-200 mx-auto mb-3" />
            <p className="text-gray-400">{filter === 'pending' ? 'No pending assignments! 🎉' : 'No assignments found'}</p>
          </div>
        ) : (
          filteredAssignments.map(a => {
            const timeLeft = getTimeLeft(a.deadline);
            return (
              <div key={a._id} className={`card border-l-4 ${a.submitted ? 'border-green-400' : timeLeft.urgent ? 'border-red-400' : 'border-primary'}`}>
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-semibold text-gray-800">{a.title}</h3>
                      {a.submitted && (
                        <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${a.isLate ? 'bg-orange-100 text-orange-700' : 'bg-green-100 text-green-700'}`}>
                          {a.isLate ? '⚠ Submitted Late' : '✓ Submitted'}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-gray-400 mt-1">{a.subject?.name}</p>
                    <div className="flex items-center gap-3 mt-2 text-xs">
                      <span className={`flex items-center gap-1 ${timeLeft.urgent && !a.submitted ? 'text-red-500 font-medium' : 'text-gray-400'}`}>
                        <Clock size={11} />{timeLeft.label}
                      </span>
                      <span className="text-gray-300">|</span>
                      <span className="text-gray-400">Due: {new Date(a.deadline).toLocaleDateString()}</span>
                    </div>
                  </div>

                  {!a.submitted ? (
                    <button onClick={() => openAssignment(a._id)}
                      className="btn-primary text-sm px-4 py-2 flex items-center gap-1 flex-shrink-0">
                      Start <ChevronRight size={14} />
                    </button>
                  ) : (
                    <CheckCircle size={24} className="text-green-400 flex-shrink-0 mt-1" />
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
