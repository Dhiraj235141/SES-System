import { useState, useEffect } from 'react';
import axios from 'axios';
import toast from 'react-hot-toast';
import { BookOpen, Plus, Trash2, CheckCircle, Upload, Edit2, Save, X } from 'lucide-react';

export default function TeacherSubjects() {
  const [subjects, setSubjects] = useState([]);
  const [expandedId, setExpandedId] = useState(null);
  const [newTopic, setNewTopic] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [editingTopic, setEditingTopic] = useState(null);
  const [saving, setSaving] = useState(false);
  const [pasteMode, setPasteMode] = useState({}); // subjectId -> bool
  const [pasteText, setPasteText] = useState('');

  useEffect(() => {
    axios.get('/teacher/subjects').then(r => setSubjects(r.data.subjects));
  }, []);

  const saveSyllabus = async (subject) => {
    setSaving(true);
    try {
      await axios.put(`/teacher/subjects/${subject._id}/syllabus`, { syllabus: subject.syllabus });
      toast.success('Syllabus saved!');
    } catch (err) {
      toast.error('Failed to save syllabus');
    } finally {
      setSaving(false);
    }
  };

  const addTopic = (subjectId) => {
    if (!newTopic.trim()) { toast.error('Enter topic name'); return; }
    setSubjects(prev => prev.map(s => s._id === subjectId ? {
      ...s,
      syllabus: [...(s.syllabus || []), { topic: newTopic.trim(), description: newDesc.trim(), isCompleted: false }]
    } : s));
    setNewTopic('');
    setNewDesc('');
  };

  const removeTopic = (subjectId, index) => {
    setSubjects(prev => prev.map(s => s._id === subjectId ? {
      ...s, syllabus: s.syllabus.filter((_, i) => i !== index)
    } : s));
  };

  const toggleCompleted = (subjectId, index) => {
    setSubjects(prev => prev.map(s => s._id === subjectId ? {
      ...s,
      syllabus: s.syllabus.map((t, i) => i === index ? { ...t, isCompleted: !t.isCompleted } : t)
    } : s));
  };

  const updateTopic = (subjectId, index, field, value) => {
    setSubjects(prev => prev.map(s => s._id === subjectId ? {
      ...s,
      syllabus: s.syllabus.map((t, i) => i === index ? { ...t, [field]: value } : t)
    } : s));
  };

  // Paste multiple topics at once (one per line)
  const addFromPaste = (subjectId) => {
    const lines = pasteText.split('\n').map(l => l.trim()).filter(l => l.length > 0);
    if (lines.length === 0) { toast.error('No topics found'); return; }
    const newTopics = lines.map(line => ({ topic: line, description: '', isCompleted: false }));
    setSubjects(prev => prev.map(s => s._id === subjectId ? {
      ...s, syllabus: [...(s.syllabus || []), ...newTopics]
    } : s));
    setPasteText('');
    setPasteMode(prev => ({ ...prev, [subjectId]: false }));
    toast.success(`${newTopics.length} topics added!`);
  };

  return (
    <div className="space-y-6">
      <div className="card">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-primary rounded-xl flex items-center justify-center">
            <BookOpen size={20} className="text-white" />
          </div>
          <div>
            <h1 className="font-bold text-gray-800 text-lg">My Subjects & Syllabus</h1>
            <p className="text-xs text-gray-400">Upload and manage syllabus topics for your subjects</p>
          </div>
        </div>
      </div>

      {subjects.length === 0 ? (
        <div className="card text-center py-16">
          <BookOpen size={40} className="text-gray-200 mx-auto mb-3" />
          <p className="text-gray-400">No subjects assigned yet. Contact admin to assign subjects.</p>
        </div>
      ) : subjects.map(sub => {
        const syllabus = sub.syllabus || [];
        const completed = syllabus.filter(t => t.isCompleted).length;
        const isOpen = expandedId === sub._id;

        return (
          <div key={sub._id} className="card">
            {/* Subject header */}
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-3 flex-1 min-w-0">
                <div className="w-10 h-10 bg-secondary rounded-xl flex items-center justify-center flex-shrink-0">
                  <BookOpen size={18} className="text-primary" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="font-semibold text-gray-800">{sub.name}</h3>
                    <span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full font-mono">{sub.code}</span>
                    <span className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full">{sub.class}</span>
                  </div>
                  <div className="flex items-center gap-3 mt-1">
                    <span className="text-xs text-gray-400">{syllabus.length} topics</span>
                    {syllabus.length > 0 && (
                      <>
                        <div className="w-24 bg-gray-100 rounded-full h-1.5">
                          <div className="bg-green-500 h-1.5 rounded-full" style={{ width: `${(completed / syllabus.length) * 100}%` }} />
                        </div>
                        <span className="text-xs text-green-600 font-medium">{completed}/{syllabus.length} covered</span>
                      </>
                    )}
                  </div>
                </div>
              </div>
              <button onClick={() => setExpandedId(isOpen ? null : sub._id)}
                className="btn-primary text-sm px-4 py-2 flex items-center gap-2 flex-shrink-0">
                <Upload size={14} />{isOpen ? 'Close' : 'Manage Syllabus'}
              </button>
            </div>

            {/* Syllabus manager */}
            {isOpen && (
              <div className="mt-5 pt-5 border-t border-gray-100 space-y-4">

                {/* Add topic options */}
                <div className="flex gap-2">
                  <button onClick={() => setPasteMode(prev => ({ ...prev, [sub._id]: false }))}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${!pasteMode[sub._id] ? 'bg-primary text-white' : 'bg-secondary text-primary'}`}>
                    ➕ Add One by One
                  </button>
                  <button onClick={() => setPasteMode(prev => ({ ...prev, [sub._id]: true }))}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${pasteMode[sub._id] ? 'bg-primary text-white' : 'bg-secondary text-primary'}`}>
                    📋 Paste Multiple Topics
                  </button>
                </div>

                {/* Single topic add */}
                {!pasteMode[sub._id] && (
                  <div className="bg-secondary rounded-xl p-4 space-y-3">
                    <div className="flex gap-3">
                      <input className="input flex-1" placeholder="Topic name e.g. Introduction to Arrays *"
                        value={newTopic} onChange={e => setNewTopic(e.target.value)}
                        onKeyDown={e => e.key === 'Enter' && addTopic(sub._id)} />
                      <button onClick={() => addTopic(sub._id)} className="btn-primary px-4 flex items-center gap-2 flex-shrink-0">
                        <Plus size={16} />Add
                      </button>
                    </div>
                    <input className="input text-sm" placeholder="Description (optional)"
                      value={newDesc} onChange={e => setNewDesc(e.target.value)} />
                  </div>
                )}

                {/* Paste mode */}
                {pasteMode[sub._id] && (
                  <div className="bg-secondary rounded-xl p-4 space-y-3">
                    <p className="text-sm font-medium text-gray-700">Paste topics — one per line:</p>
                    <textarea className="input resize-none text-sm font-mono" rows={6}
                      placeholder={"Chapter 1: Introduction\nChapter 2: Arrays\nChapter 3: Linked Lists\nChapter 4: Stacks & Queues"}
                      value={pasteText} onChange={e => setPasteText(e.target.value)} />
                    <div className="flex gap-3">
                      <button onClick={() => addFromPaste(sub._id)} className="btn-primary flex-1">
                        Add All Topics
                      </button>
                      <button onClick={() => setPasteMode(prev => ({ ...prev, [sub._id]: false }))} className="btn-secondary flex-1">
                        Cancel
                      </button>
                    </div>
                  </div>
                )}

                {/* Topics list */}
                {syllabus.length > 0 ? (
                  <div className="space-y-2">
                    <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide">Syllabus Topics</p>
                    {syllabus.map((topic, i) => (
                      <div key={i} className={`flex items-start gap-3 p-3 rounded-xl border transition-all ${topic.isCompleted ? 'bg-green-50 border-green-100' : 'bg-white border-gray-100'}`}>
                        <button onClick={() => toggleCompleted(sub._id, i)} className="mt-0.5 flex-shrink-0">
                          <CheckCircle size={18} className={topic.isCompleted ? 'text-green-500' : 'text-gray-200'} />
                        </button>
                        <div className="flex-1 min-w-0">
                          {editingTopic === `${sub._id}-${i}` ? (
                            <div className="space-y-2">
                              <input className="input text-sm" value={topic.topic}
                                onChange={e => updateTopic(sub._id, i, 'topic', e.target.value)} />
                              <input className="input text-sm" placeholder="Description" value={topic.description}
                                onChange={e => updateTopic(sub._id, i, 'description', e.target.value)} />
                              <button onClick={() => setEditingTopic(null)} className="text-xs btn-primary px-3 py-1">Done</button>
                            </div>
                          ) : (
                            <>
                              <p className={`text-sm font-medium ${topic.isCompleted ? 'text-green-700 line-through' : 'text-gray-700'}`}>
                                {i + 1}. {topic.topic}
                              </p>
                              {topic.description && <p className="text-xs text-gray-400 mt-0.5">{topic.description}</p>}
                            </>
                          )}
                        </div>
                        <div className="flex items-center gap-1 flex-shrink-0">
                          <button onClick={() => setEditingTopic(editingTopic === `${sub._id}-${i}` ? null : `${sub._id}-${i}`)}
                            className="p-1.5 hover:bg-blue-50 rounded-lg text-gray-300 hover:text-blue-500 transition-colors">
                            <Edit2 size={13} />
                          </button>
                          <button onClick={() => removeTopic(sub._id, i)}
                            className="p-1.5 hover:bg-red-50 rounded-lg text-gray-300 hover:text-red-400 transition-colors">
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-6 text-gray-400 text-sm bg-gray-50 rounded-xl">
                    No topics yet. Add your first topic above!
                  </div>
                )}

                {/* Save button */}
                <button onClick={() => saveSyllabus(sub)} disabled={saving}
                  className="w-full btn-primary py-3 flex items-center justify-center gap-2">
                  <Save size={16} />{saving ? 'Saving...' : 'Save Syllabus'}
                </button>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
