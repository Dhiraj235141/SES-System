import { useState, useEffect } from 'react';
import axios from 'axios';
import { Brain, TrendingDown, BookOpen, Target, Loader, Sparkles } from 'lucide-react';

export default function WeakTopics() {
  const [weakTopics, setWeakTopics] = useState([]);
  const [suggestions, setSuggestions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [aiLoading, setAiLoading] = useState(false);
  const [results, setResults] = useState([]);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [weakRes, resultsRes] = await Promise.all([
        axios.get('/student/weak-topics'),
        axios.get('/student/results')
      ]);
      setWeakTopics(weakRes.data.weakTopics);
      setResults(resultsRes.data.results);
      if (weakRes.data.weakTopics.length > 0) {
        generateAISuggestions(weakRes.data.weakTopics, resultsRes.data.results);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const generateAISuggestions = async (topics, testResults) => {
    if (topics.length === 0) return;
    setAiLoading(true);
    try {
      const avgScore = testResults.length
        ? (testResults.reduce((a, b) => a + b.score, 0) / testResults.length).toFixed(1)
        : 0;
      const res = await axios.post('/ai/weak-topic-suggestions', { weakTopics: topics, avgScore });
      setSuggestions(res.data.suggestions);
    } catch (err) {
      console.error('AI suggestions failed:', err);
    } finally {
      setAiLoading(false);
    }
  };

  const priorityConfig = {
    high: { color: 'text-red-600', bg: 'bg-red-50', border: 'border-red-200', badge: 'bg-red-100 text-red-700' },
    medium: { color: 'text-orange-600', bg: 'bg-orange-50', border: 'border-orange-200', badge: 'bg-orange-100 text-orange-700' },
    low: { color: 'text-blue-600', bg: 'bg-blue-50', border: 'border-blue-200', badge: 'bg-blue-100 text-blue-700' }
  };

  const maxFail = weakTopics.length > 0 ? Math.max(...weakTopics.map(t => t.failCount)) : 1;

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <Loader size={24} className="animate-spin text-primary" />
    </div>
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="card bg-gradient-to-r from-orange-500 to-amber-400 text-white">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2">
              <Brain size={28} />AI Weak Topic Analysis
            </h1>
            <p className="text-orange-100 mt-1 text-sm">Personalized study suggestions based on your test performance</p>
          </div>
          <Sparkles size={48} className="text-orange-200 hidden sm:block" />
        </div>
      </div>

      {weakTopics.length === 0 ? (
        <div className="card text-center py-16">
          <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <Target size={32} className="text-green-500" />
          </div>
          <h2 className="font-bold text-gray-700 text-lg">Great job! 🎉</h2>
          <p className="text-gray-400 mt-2 text-sm">No weak topics identified yet. Keep taking tests to get AI analysis.</p>
        </div>
      ) : (
        <>
          {/* Weak topics bar chart */}
          <div className="card">
            <h2 className="font-semibold text-gray-700 mb-4 flex items-center gap-2">
              <TrendingDown size={18} className="text-orange-500" />Topics to Improve
            </h2>
            <div className="space-y-3">
              {weakTopics.map((t, i) => (
                <div key={i} className="space-y-1">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium text-gray-700 truncate flex-1 mr-4">{t.topic}</span>
                    <span className="text-xs text-gray-400 flex-shrink-0">Failed {t.failCount}x</span>
                  </div>
                  <div className="w-full bg-gray-100 rounded-full h-2.5">
                    <div className="h-2.5 rounded-full transition-all duration-500"
                      style={{
                        width: `${(t.failCount / maxFail) * 100}%`,
                        background: t.failCount >= 3 ? '#EF4444' : t.failCount >= 2 ? '#F59E0B' : '#3B82F6'
                      }} />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* AI Suggestions */}
          <div className="card">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-semibold text-gray-700 flex items-center gap-2">
                <Sparkles size={18} className="text-primary" />AI Study Plan
              </h2>
              <button onClick={() => generateAISuggestions(weakTopics, results)} disabled={aiLoading}
                className="btn-secondary text-xs px-3 py-1.5 flex items-center gap-1">
                {aiLoading ? <Loader size={12} className="animate-spin" /> : <Brain size={12} />}
                {aiLoading ? 'Generating...' : 'Refresh'}
              </button>
            </div>

            {aiLoading ? (
              <div className="flex flex-col items-center justify-center py-10 gap-3">
                <div className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center">
                  <Brain size={20} className="text-primary animate-pulse" />
                </div>
                <p className="text-sm text-gray-400">AI is analyzing your performance...</p>
              </div>
            ) : suggestions.length > 0 ? (
              <div className="space-y-3">
                {suggestions.map((s, i) => {
                  const cfg = priorityConfig[s.priority] || priorityConfig.medium;
                  return (
                    <div key={i} className={`${cfg.bg} border ${cfg.border} rounded-xl p-4`}>
                      <div className="flex items-start justify-between gap-3 mb-2">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className={`font-semibold text-sm ${cfg.color}`}>{s.topic}</h3>
                          <span className={`text-xs px-2 py-0.5 rounded-full font-medium capitalize ${cfg.badge}`}>
                            {s.priority} priority
                          </span>
                        </div>
                        <span className="text-xs text-gray-400 flex items-center gap-1 flex-shrink-0">
                          <BookOpen size={11} />{s.studyTime}
                        </span>
                      </div>
                      <p className="text-sm text-gray-700 leading-relaxed">{s.suggestion}</p>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="text-center py-8 text-gray-400 text-sm">
                <Brain size={32} className="mx-auto mb-2 opacity-30" />
                Click refresh to get AI study suggestions
              </div>
            )}
          </div>

          {/* Summary card */}
          <div className="card bg-secondary">
            <h3 className="font-semibold text-primary mb-3 flex items-center gap-2">
              <Target size={16} />Quick Summary
            </h3>
            <div className="grid grid-cols-3 gap-3 text-center">
              <div>
                <p className="text-2xl font-bold text-red-500">{weakTopics.filter(t => t.failCount >= 3).length}</p>
                <p className="text-xs text-gray-400">Critical Topics</p>
              </div>
              <div>
                <p className="text-2xl font-bold text-orange-500">{weakTopics.filter(t => t.failCount === 2).length}</p>
                <p className="text-xs text-gray-400">Need Practice</p>
              </div>
              <div>
                <p className="text-2xl font-bold text-blue-500">{weakTopics.filter(t => t.failCount === 1).length}</p>
                <p className="text-xs text-gray-400">Watch Out</p>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
