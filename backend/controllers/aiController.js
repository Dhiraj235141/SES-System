const axios = require('axios');

const callClaude = async (prompt) => {
  const response = await axios.post(
    'https://api.anthropic.com/v1/messages',
    {
      model: 'claude-sonnet-4-20250514',
      max_tokens: 1500,
      messages: [{ role: 'user', content: prompt }]
    },
    {
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': process.env.ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01'
      }
    }
  );
  const text = response.data.content[0].text;
  return JSON.parse(text.replace(/```json|```/g, '').trim());
};

// Generate 10 MCQ test questions: 4 easy, 4 medium, 2 hard
exports.generateTestQuestions = async (req, res) => {
  try {
    const { topics, subjectName } = req.body;
    if (!topics || topics.length === 0) {
      return res.status(400).json({ success: false, message: 'Topics are required' });
    }

    const prompt = `Generate exactly 10 MCQ questions for topic(s): "${topics}" in subject "${subjectName}".

Return ONLY a valid JSON array like this:
[
  {
    "question": "What is...?",
    "options": ["Option A", "Option B", "Option C", "Option D"],
    "correctAnswer": 0,
    "difficulty": "easy",
    "topic": "specific topic"
  }
]

Rules:
- Questions 1-4: difficulty "easy" (basic recall/definition level)
- Questions 5-8: difficulty "medium" (application/understanding level)  
- Questions 9-10: difficulty "hard" (analysis/problem solving level)
- Each question must have exactly 4 options
- correctAnswer is the index (0, 1, 2, or 3) of the correct option
- Return ONLY the JSON array, no extra text, no markdown`;

    const questions = await callClaude(prompt);
    res.json({ success: true, questions });
  } catch (err) {
    console.error('AI Test Generation Error:', err.response?.data || err.message);
    res.status(500).json({
      success: false,
      message: 'Failed to generate questions. Check your API key in .env file.'
    });
  }
};

// Generate assignment questions
exports.generateAssignmentQuestions = async (req, res) => {
  try {
    const { title, subjectName } = req.body;
    if (!title) return res.status(400).json({ success: false, message: 'Title is required' });

    const prompt = `Generate 5 assignment questions for topic: "${title}" in subject "${subjectName}".

Return ONLY a valid JSON array:
[
  {
    "question": "Question text?",
    "type": "mcq",
    "options": ["Option A", "Option B", "Option C", "Option D"],
    "correctAnswer": 0
  }
]

Rules:
- First 3 questions: type "mcq" with 4 options and correctAnswer index (0-3)
- Last 2 questions: type "short" with empty options [] and correctAnswer null
- Return ONLY valid JSON array, no extra text`;

    const questions = await callClaude(prompt);
    res.json({ success: true, questions });
  } catch (err) {
    console.error('AI Assignment Generation Error:', err.response?.data || err.message);
    res.status(500).json({
      success: false,
      message: 'Failed to generate assignment. Check your API key in .env file.'
    });
  }
};

// Generate weak topic study suggestions
exports.generateWeakTopicSuggestions = async (req, res) => {
  try {
    const { weakTopics, avgScore } = req.body;
    if (!weakTopics || weakTopics.length === 0) {
      return res.status(400).json({ success: false, message: 'Weak topics required' });
    }

    const topicList = weakTopics.slice(0, 5).map(t => t.topic).join(', ');
    const prompt = `A student struggles with: "${topicList}". Their average score is ${avgScore}/10.

Generate personalized study suggestions. Return ONLY a valid JSON array:
[
  {
    "topic": "topic name",
    "suggestion": "Specific actionable study tip (2-3 sentences)",
    "priority": "high",
    "studyTime": "2 hours"
  }
]

Rules:
- priority must be "high", "medium", or "low"
- studyTime should be realistic e.g. "1 hour", "3 hours"
- suggestion must be specific and actionable
- Return ONLY valid JSON array, no extra text`;

    const suggestions = await callClaude(prompt);
    res.json({ success: true, suggestions });
  } catch (err) {
    console.error('AI Suggestions Error:', err.response?.data || err.message);
    res.status(500).json({
      success: false,
      message: 'Failed to generate suggestions. Check your API key in .env file.'
    });
  }
};
