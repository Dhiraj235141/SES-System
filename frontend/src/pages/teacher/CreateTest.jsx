import { useState, useEffect } from 'react';
import axios from 'axios';
import toast from 'react-hot-toast';
import { Brain, Copy, Clock, CheckCircle, ChevronDown, ChevronUp, Loader } from 'lucide-react';

export default function CreateTest() {
  const [subjects, setSubjects] = useState([]);
  const [selectedSubject, setSelectedSubject] = useState('');
  const [syllabus, setSyllabus] = useState([]);
  const [selectedTopics, setSelectedTopics] = useState([]);
  const [questions, setQuestions] = useState([]);
  const [secretCode, setSecretCode] = useState('');
  const [expiresAt, setExpiresAt] = useState(null);
  const [step, setStep] = useState(1); // 1: select subject/topic, 2: review questions, 3: code generated
  const [loading, setLoading] = useState(false);
  const [expandedQ, setExpandedQ] = useState(null);
  const [timeLeft, setTimeLeft] = useState(600);

  useEffect(() => {
    axios.get('/teacher/subjects').then(r => setSubjects(r.data.subjects));
  }, []);

  useEffect(() => {
    if (selectedSubject) {
      const sub = subjects.find(s => s._id === selectedSubject);
      setSyllabus(sub?.syllabus || []);
    }
  }, [selectedSubject, subjects]);

  // Countdown timer
  useEffect(() => {
    if (!expiresAt) return;
    const interval = setInterval(() => {
      const left = Math.max(0, Math.floor((new Date(expiresAt) - Date.now()) / 1000));
      setTimeLeft(left);
      if (left === 0) clearInterval(interval);
    }, 1000);
    return () => clearInterval(interval);
  }, [expiresAt]);

  const generateQuestions = async () => {
    if (!selectedSubject || selectedTopics.length === 0) {
      toast.error('Please select a subject and at least one topic');
      return;
    }
    setLoading(true);
    try {
      const subjectName = subjects.find(s => s._id === selectedSubject)?.name || '';
      const res = await axios.post('/ai/generate-questions', {
        topics: selectedTopics.join(', '),
        subjectName
      });
      setQuestions(res.data.questions);
      setStep(2);
      toast.success('10 questions generated! Review before creating test.');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to generate questions. Please try again.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const createTest = async () => {
    setLoading(true);
    try {
      const res = await axios.post('/teacher/tests', {
        subjectId: selectedSubject,
        topic: selectedTopics.join(', '),
        questions
      });
      setSecretCode(res.data.test.secretCode);
      setExpiresAt(res.data.test.codeExpiresAt);
      setStep(3);
      toast.success('Test created! Share the secret code with students.');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create test');
    } finally {
      setLoading(false);
    }
  };

  const copyCode = () => {
    navigator.clipboard.writeText(secretCode);
    toast.success('Code copied!');
  };

  const formatTime = (s) => `${Math.floor(s / 60).toString().padStart(2, '0')}:${(s % 60).toString().padStart(2, '0')}`;

  const difficultyCount = { easy: questions.filter(q => q.difficulty === 'easy').length, medium: questions.filter(q => q.difficulty === 'medium').length, hard: questions.filter(q => q.difficulty === 'hard').length };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="card">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 bg-primary rounded-xl flex items-center justify-center">
            <Brain size={20} className="text-white" />
          </div>
          <div>
            <h1 className="font-bold text-gray-800 text-lg">Create AI Test</h1>
            <p className="text-xs text-gray-400">AI generates 4 Easy + 4 Medium + 2 Hard MCQs</p>
          </div>
        </div>

        {/* Steps indicator */}
        <div className="flex items-center gap-2 mb-6">
          {['Select Topic', 'Review Questions', 'Share Code'].map((s, i) => (
            <div key={i} className="flex items-center gap-2 flex-1">
              <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0
                ${step > i + 1 ? 'bg-green-500 text-white' : step === i + 1 ? 'bg-primary text-white' : 'bg-gray-100 text-gray-400'}`}>
                {step > i + 1 ? <CheckCircle size={14} /> : i + 1}
              </div>
              <span className={`text-xs font-medium hidden sm:block ${step === i + 1 ? 'text-primary' : 'text-gray-400'}`}>{s}</span>
              {i < 2 && <div className={`flex-1 h-0.5 ${step > i + 1 ? 'bg-green-500' : 'bg-gray-100'}`} />}
            </div>
          ))}
        </div>

        {/* Step 1 */}
        {step === 1 && (
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium text-gray-700 mb-1 block">Select Subject</label>
              <select className="input" value={selectedSubject} onChange={e => setSelectedSubject(e.target.value)}>
                <option value="">-- Select Subject --</option>
                {subjects.map(s => <option key={s._id} value={s._id}>{s.name} ({s.code})</option>)}
              </select>
            </div>

            {syllabus.length > 0 && (
              <div>
                <label className="text-sm font-medium text-gray-700 mb-2 block">Select Topics Taught Today</label>
                <div className="space-y-2 max-h-48 overflow-y-auto border border-gray-100 rounded-xl p-3">
                  {syllabus.map((s, i) => (
                    <label key={i} className="flex items-center gap-3 cursor-pointer hover:bg-secondary p-2 rounded-lg">
                      <input type="checkbox" className="w-4 h-4 accent-primary" checked={selectedTopics.includes(s.topic)}
                        onChange={e => setSelectedTopics(prev => e.target.checked ? [...prev, s.topic] : prev.filter(t => t !== s.topic))} />
                      <span className="text-sm text-gray-700">{s.topic}</span>
                    </label>
                  ))}
                </div>
              </div>
            )}

            {syllabus.length === 0 && selectedSubject && (
              <p className="text-sm text-yellow-600 bg-yellow-50 p-3 rounded-lg">No syllabus found. Please upload syllabus first in My Subjects.</p>
            )}

            <button onClick={generateQuestions} disabled={loading || !selectedSubject || selectedTopics.length === 0}
              className="w-full btn-primary py-3 flex items-center justify-center gap-2">
              {loading ? <><Loader size={16} className="animate-spin" /> Generating questions...</> : <><Brain size={16} /> Generate 10 AI Questions</>}
            </button>
          </div>
        )}

        {/* Step 2 - Review Questions */}
        {step === 2 && (
          <div className="space-y-4">
            <div className="flex items-center justify-between bg-secondary rounded-xl p-4">
              <div className="flex gap-4 text-sm">
                <span className="badge-easy">✅ {difficultyCount.easy} Easy</span>
                <span className="badge-medium">⚡ {difficultyCount.medium} Medium</span>
                <span className="badge-hard">🔥 {difficultyCount.hard} Hard</span>
              </div>
              <span className="text-xs text-gray-400">10/10 Total</span>
            </div>

            <div className="space-y-3 max-h-80 overflow-y-auto">
              {questions.map((q, i) => (
                <div key={i} className="border border-gray-100 rounded-xl overflow-hidden">
                  <button className="w-full flex items-center justify-between p-4 text-left hover:bg-gray-50"
                    onClick={() => setExpandedQ(expandedQ === i ? null : i)}>
                    <div className="flex items-center gap-3 flex-1 min-w-0">
                      <span className="w-6 h-6 bg-primary text-white rounded-lg text-xs flex items-center justify-center flex-shrink-0">{i + 1}</span>
                      <span className={`badge-${q.difficulty} flex-shrink-0`}>{q.difficulty}</span>
                      <span className="text-sm text-gray-700 truncate">{q.question}</span>
                    </div>
                    {expandedQ === i ? <ChevronUp size={16} className="text-gray-400 flex-shrink-0" /> : <ChevronDown size={16} className="text-gray-400 flex-shrink-0" />}
                  </button>
                  {expandedQ === i && (
                    <div className="px-4 pb-4 space-y-2">
                      {q.options.map((opt, j) => (
                        <div key={j} className={`flex items-center gap-2 p-2 rounded-lg text-sm ${j === q.correctAnswer ? 'bg-green-50 text-green-700 font-medium' : 'text-gray-600'}`}>
                          <span className="w-5 h-5 border rounded text-xs flex items-center justify-center font-bold">{['A','B','C','D'][j]}</span>
                          {opt} {j === q.correctAnswer && '✓'}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>

            <div className="flex gap-3">
              <button onClick={() => setStep(1)} className="flex-1 btn-secondary">← Regenerate</button>
              <button onClick={createTest} disabled={loading} className="flex-1 btn-primary">
                {loading ? 'Creating...' : 'Create Test & Get Code →'}
              </button>
            </div>
          </div>
        )}

        {/* Step 3 - Secret Code */}
        {step === 3 && (
          <div className="text-center space-y-6">
            <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto">
              <CheckCircle size={32} className="text-green-500" />
            </div>
            <div>
              <h2 className="font-bold text-gray-800 text-lg">Test Created Successfully!</h2>
              <p className="text-sm text-gray-400 mt-1">Share this secret code with your students</p>
            </div>
            <div className="bg-secondary rounded-2xl p-6">
              <p className="text-xs text-gray-400 mb-2">SECRET CODE</p>
              <div className="flex items-center justify-center gap-3">
                <span className="text-4xl font-bold tracking-[0.3em] text-primary">{secretCode}</span>
                <button onClick={copyCode} className="p-2 hover:bg-blue-100 rounded-lg transition-colors">
                  <Copy size={18} className="text-primary" />
                </button>
              </div>
            </div>
            <div className={`flex items-center justify-center gap-2 text-sm font-mono font-bold ${timeLeft < 60 ? 'text-red-500' : 'text-gray-600'}`}>
              <Clock size={16} />
              Code expires in: {formatTime(timeLeft)}
            </div>
            {timeLeft === 0 && <p className="text-red-500 text-sm font-medium">⚠️ Code has expired!</p>}
            <button onClick={() => { setStep(1); setQuestions([]); setSelectedTopics([]); setSecretCode(''); setExpiresAt(null); }}
              className="btn-secondary w-full">Create Another Test</button>
          </div>
        )}
      </div>
    </div>
  );
}
