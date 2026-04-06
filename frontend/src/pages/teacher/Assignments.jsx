import { useState, useEffect } from 'react';
import axios from 'axios';
import toast from 'react-hot-toast';
import {
  FileText, Plus, Brain, Send, Edit2, Eye, Clock, Users,
  CheckCircle, AlertTriangle, Loader, ChevronDown, ChevronUp, X
} from 'lucide-react';

export default function TeacherAssignments() {
  const [subjects, setSubjects] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [showCreate, setShowCreate] = useState(false);
  const [selectedSubject, setSelectedSubject] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [deadline, setDeadline] = useState('');
  const [questions, setQuestions] = useState([]);
  const [generating, setGenerating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [expandedId, setExpandedId] = useState(null);
  const [submissions, setSubmissions] = useState({});
  const [activeTab, setActiveTab] = useState('list'); // list | create
  const [editingQ, setEditingQ] = useState(null);

  useEffect(() => {
    axios.get('/teacher/subjects').then(r => setSubjects(r.data.subjects));
    fetchAssignments();
  }, []);

  const fetchAssignments = async () => {
    // We'll fetch all assignments by subject
    try {
      const subRes = await axios.get('/teacher/subjects');
      const allAssignments = [];
      for (const sub of subRes.data.subjects) {
        // assignments are fetched per subject via results endpoint workaround
      }
      // For now load from local state after creation
    } catch (err) {}
  };

  const generateAIQuestions = async () => {
    if (!title || !selectedSubject) { toast.error('Enter title and select subject first'); return; }
    setGenerating(true);
    try {
      const subjectName = subjects.find(s => s._id === selectedSubject)?.name || '';
      const res = await axios.post('/ai/generate-assignment', { title, subjectName });
      setQuestions(res.data.questions);
      toast.success('5 questions generated! Review and edit before publishing.');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to generate questions. Try again.');
    } finally {
      setGenerating(false);
    }
  };

  const saveAssignment = async (publish = false) => {
    if (!title || !selectedSubject || !deadline) { toast.error('Fill all required fields'); return; }
    setSaving(true);
    try {
      const res = await axios.post('/teacher/assignments', {
        title, description, subjectId: selectedSubject, questions, deadline
      });
      const newAss = res.data.assignment;

      if (publish) {
        await axios.put(`/teacher/assignments/${newAss._id}/publish`);
        toast.success('Assignment published to students! 🎉');
      } else {
        toast.success('Assignment saved as draft');
      }

      setAssignments(prev => [{ ...newAss, isPublished: publish }, ...prev]);
      setShowCreate(false);
      setTitle(''); setDescription(''); setDeadline(''); setQuestions([]); setSelectedSubject('');
      setActiveTab('list');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save');
    } finally {
      setSaving(false);
    }
  };

  const publishAssignment = async (id) => {
    try {
      await axios.put(`/teacher/assignments/${id}/publish`);
      setAssignments(prev => prev.map(a => a._id === id ? { ...a, isPublished: true } : a));
      toast.success('Assignment published!');
    } catch (err) {
      toast.error('Failed to publish');
    }
  };

  const loadSubmissions = async (id) => {
    if (expandedId === id) { setExpandedId(null); return; }
    setExpandedId(id);
    if (submissions[id]) return;
    try {
      const res = await axios.get(`/teacher/assignments/${id}/submissions`);
      setSubmissions(prev => ({ ...prev, [id]: res.data.submissionStatus }));
    } catch (err) {}
  };

  const updateQuestion = (index, field, value) => {
    setQuestions(prev => prev.map((q, i) => i === index ? { ...q, [field]: value } : q));
  };

  const removeQuestion = (index) => {
    setQuestions(prev => prev.filter((_, i) => i !== index));
  };

  const statusColor = (status) => {
    if (status === 'submitted') return 'bg-green-100 text-green-700';
    if (status === 'late') return 'bg-orange-100 text-orange-700';
    return 'bg-gray-100 text-gray-500';
  };

  const minDeadline = new Date(Date.now() + 60 * 60 * 1000).toISOString().slice(0, 16);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="card">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-primary rounded-xl flex items-center justify-center">
              <FileText size={20} className="text-white" />
            </div>
            <div>
              <h1 className="font-bold text-gray-800 text-lg">Assignments</h1>
              <p className="text-xs text-gray-400">Create AI-generated assignments and track submissions</p>
            </div>
          </div>
          <button onClick={() => setActiveTab(activeTab === 'create' ? 'list' : 'create')}
            className="btn-primary flex items-center gap-2 text-sm">
            <Plus size={16} />New Assignment
          </button>
        </div>
      </div>

      {/* Create form */}
      {activeTab === 'create' && (
        <div className="card space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold text-gray-800 flex items-center gap-2">
              <Brain size={18} className="text-primary" />Create Assignment with AI
            </h2>
            <button onClick={() => setActiveTab('list')} className="text-gray-400 hover:text-gray-600">
              <X size={18} />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium text-gray-700 mb-1 block">Assignment Title *</label>
              <input className="input" placeholder="e.g. Chapter 3 - Arrays & Loops" value={title} onChange={e => setTitle(e.target.value)} />
            </div>
            <div>
              <label className="text-sm font-medium text-gray-700 mb-1 block">Subject *</label>
              <select className="input" value={selectedSubject} onChange={e => setSelectedSubject(e.target.value)}>
                <option value="">-- Select Subject --</option>
                {subjects.map(s => <option key={s._id} value={s._id}>{s.name}</option>)}
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="text-sm font-medium text-gray-700 mb-1 block">Description</label>
              <textarea className="input resize-none" rows={2} placeholder="Instructions for students..."
                value={description} onChange={e => setDescription(e.target.value)} />
            </div>
            <div>
              <label className="text-sm font-medium text-gray-700 mb-1 block">Deadline *</label>
              <input type="datetime-local" className="input" min={minDeadline} value={deadline} onChange={e => setDeadline(e.target.value)} />
            </div>
          </div>

          {/* AI Generate button */}
          <button onClick={generateAIQuestions} disabled={generating || !title || !selectedSubject}
            className="w-full flex items-center justify-center gap-2 py-3 border-2 border-dashed border-primary/30 rounded-xl text-primary hover:bg-secondary transition-all text-sm font-medium disabled:opacity-50">
            {generating ? <><Loader size={16} className="animate-spin" />Generating questions...</> : <><Brain size={16} />Generate 5 AI Questions</>}
          </button>

          {/* Questions list */}
          {questions.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-sm font-semibold text-gray-700">Questions ({questions.length}) — Review & Edit</p>
                <span className="text-xs text-gray-400 bg-secondary px-2 py-1 rounded-full">Click to edit</span>
              </div>
              {questions.map((q, i) => (
                <div key={i} className="border border-gray-100 rounded-xl overflow-hidden">
                  <div className="flex items-start gap-3 p-4">
                    <span className="w-6 h-6 bg-primary text-white rounded-lg text-xs font-bold flex items-center justify-center flex-shrink-0 mt-0.5">{i + 1}</span>
                    <div className="flex-1 space-y-2">
                      {editingQ === i ? (
                        <textarea className="input text-sm resize-none" rows={2} value={q.question}
                          onChange={e => updateQuestion(i, 'question', e.target.value)}
                          onBlur={() => setEditingQ(null)} autoFocus />
                      ) : (
                        <p className="text-sm text-gray-700 cursor-pointer hover:text-primary" onClick={() => setEditingQ(i)}>{q.question}</p>
                      )}
                      <span className={`text-xs px-2 py-0.5 rounded-full ${q.type === 'mcq' ? 'bg-blue-100 text-blue-700' : 'bg-purple-100 text-purple-700'}`}>
                        {q.type === 'mcq' ? 'MCQ' : 'Short Answer'}
                      </span>
                      {q.type === 'mcq' && q.options?.length > 0 && (
                        <div className="grid grid-cols-2 gap-1 mt-2">
                          {q.options.map((opt, j) => (
                            <div key={j} className={`text-xs px-2 py-1 rounded-lg ${j === q.correctAnswer ? 'bg-green-50 text-green-700 font-medium' : 'bg-gray-50 text-gray-500'}`}>
                              {['A','B','C','D'][j]}. {opt}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                    <button onClick={() => removeQuestion(i)} className="text-gray-300 hover:text-red-400 transition-colors flex-shrink-0">
                      <X size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Action buttons */}
          <div className="flex gap-3 pt-2">
            <button onClick={() => saveAssignment(false)} disabled={saving || !title || !selectedSubject || !deadline}
              className="flex-1 btn-secondary">
              {saving ? 'Saving...' : 'Save as Draft'}
            </button>
            <button onClick={() => saveAssignment(true)} disabled={saving || !title || !selectedSubject || !deadline || questions.length === 0}
              className="flex-1 btn-primary flex items-center justify-center gap-2">
              <Send size={16} />{saving ? 'Publishing...' : 'Review & Publish'}
            </button>
          </div>
        </div>
      )}

      {/* Assignments list */}
      {activeTab === 'list' && (
        <div className="space-y-4">
          {assignments.length === 0 ? (
            <div className="card text-center py-16">
              <FileText size={40} className="text-gray-200 mx-auto mb-3" />
              <p className="text-gray-400 font-medium">No assignments yet</p>
              <p className="text-gray-300 text-sm mt-1">Create your first assignment above</p>
            </div>
          ) : (
            assignments.map(a => (
              <div key={a._id} className="card">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap mb-1">
                      <h3 className="font-semibold text-gray-800">{a.title}</h3>
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${a.isPublished ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
                        {a.isPublished ? '✓ Published' : 'Draft'}
                      </span>
                    </div>
                    {a.description && <p className="text-sm text-gray-400 mb-2">{a.description}</p>}
                    <div className="flex items-center gap-4 text-xs text-gray-400">
                      <span className="flex items-center gap-1"><Clock size={11} />Due: {new Date(a.deadline).toLocaleString()}</span>
                      <span className="flex items-center gap-1"><FileText size={11} />{a.questions?.length || 0} questions</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    {!a.isPublished && (
                      <button onClick={() => publishAssignment(a._id)}
                        className="btn-primary text-xs px-3 py-1.5 flex items-center gap-1">
                        <Send size={12} />Publish
                      </button>
                    )}
                    <button onClick={() => loadSubmissions(a._id)}
                      className="btn-secondary text-xs px-3 py-1.5 flex items-center gap-1">
                      <Users size={12} />Submissions
                      {expandedId === a._id ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
                    </button>
                  </div>
                </div>

                {/* Submissions table */}
                {expandedId === a._id && (
                  <div className="mt-4 pt-4 border-t border-gray-100">
                    <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">Submission Status</p>
                    {submissions[a._id] ? (
                      <div className="space-y-2">
                        {submissions[a._id].map((s, i) => (
                          <div key={i} className="flex items-center justify-between py-2 border-b border-gray-50 last:border-0">
                            <div>
                              <p className="text-sm font-medium text-gray-700">{s.student.name}</p>
                              <p className="text-xs text-gray-400">Roll: {s.student.rollNo || 'N/A'}</p>
                            </div>
                            <div className="flex items-center gap-3">
                              {s.submittedAt && <p className="text-xs text-gray-400">{new Date(s.submittedAt).toLocaleDateString()}</p>}
                              <span className={`text-xs px-2 py-1 rounded-full font-medium capitalize ${statusColor(s.status)}`}>{s.status}</span>
                            </div>
                          </div>
                        ))}
                        {submissions[a._id].length === 0 && <p className="text-sm text-gray-400 text-center py-4">No students enrolled</p>}
                      </div>
                    ) : (
                      <div className="flex justify-center py-4"><Loader size={18} className="animate-spin text-primary" /></div>
                    )}
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
