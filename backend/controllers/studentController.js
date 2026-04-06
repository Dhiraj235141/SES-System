const Test = require('../models/Test');
const TestResult = require('../models/TestResult');
const Attendance = require('../models/Attendance');
const Assignment = require('../models/Assignment');
const User = require('../models/User');

const getGrade = (score) => {
  if (score >= 9) return 'Excellent';
  if (score >= 7) return 'Good';
  if (score >= 5) return 'Average';
  if (score >= 3) return 'Below Average';
  return 'Poor';
};

// @desc    Validate secret code and get test
// @route   POST /api/student/validate-code
exports.validateCode = async (req, res) => {
  try {
    const { secretCode, subjectId } = req.body;
    const test = await Test.findOne({
      secretCode: secretCode.toUpperCase(),
      subject: subjectId,
      isActive: true,
      codeExpiresAt: { $gt: new Date() }
    }).populate('subject', 'name code');

    if (!test) return res.status(400).json({ success: false, message: 'Invalid or expired code' });

    // Check if student already submitted this test
    const existing = await TestResult.findOne({ test: test._id, student: req.user.id });
    if (existing) return res.status(400).json({ success: false, message: 'You have already submitted this test' });

    // Return questions without correct answers
    const questions = test.questions.map(q => ({
      id: q._id,
      question: q.question,
      options: q.options,
      difficulty: q.difficulty,
      topic: q.topic
    }));

    res.json({ success: true, test: { id: test._id, topic: test.topic, subject: test.subject, questions, codeExpiresAt: test.codeExpiresAt } });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Submit test
// @route   POST /api/student/submit-test
exports.submitTest = async (req, res) => {
  try {
    const { testId, answers, tabSwitchCount, autoSubmitted } = req.body;
    const test = await Test.findById(testId);
    if (!test) return res.status(404).json({ success: false, message: 'Test not found' });

    // Check already submitted
    const existing = await TestResult.findOne({ test: testId, student: req.user.id });
    if (existing) return res.status(400).json({ success: false, message: 'Already submitted' });

    // Calculate score
    let score = 0, easyScore = 0, mediumScore = 0, hardScore = 0;
    const weakTopics = new Set();

    test.questions.forEach((q, i) => {
      const isCorrect = answers[i] === q.correctAnswer;
      if (isCorrect) {
        score++;
        if (q.difficulty === 'easy') easyScore++;
        else if (q.difficulty === 'medium') mediumScore++;
        else hardScore++;
      } else {
        if (q.topic) weakTopics.add(q.topic);
      }
    });

    const grade = getGrade(score);

    // Save result
    const result = await TestResult.create({
      test: testId,
      student: req.user.id,
      subject: test.subject,
      answers,
      score,
      easyScore,
      mediumScore,
      hardScore,
      weakTopics: [...weakTopics],
      tabSwitchCount: tabSwitchCount || 0,
      autoSubmitted: autoSubmitted || false,
      grade
    });

    // Mark attendance
    const now = new Date();
    await Attendance.create({
      student: req.user.id,
      subject: test.subject,
      test: testId,
      status: 'present',
      month: now.getMonth() + 1,
      year: now.getFullYear()
    });

    res.json({ success: true, result: { score, grade, easyScore, mediumScore, hardScore, weakTopics: [...weakTopics] } });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Get student's test history
// @route   GET /api/student/results
exports.getMyResults = async (req, res) => {
  try {
    const { subjectId } = req.query;
    const filter = { student: req.user.id };
    if (subjectId) filter.subject = subjectId;

    const results = await TestResult.find(filter)
      .populate('subject', 'name code')
      .populate('test', 'topic date')
      .sort({ createdAt: -1 });

    res.json({ success: true, results });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Get student's attendance
// @route   GET /api/student/attendance
exports.getMyAttendance = async (req, res) => {
  try {
    const { subjectId, month, year } = req.query;
    const filter = { student: req.user.id };
    if (subjectId) filter.subject = subjectId;
    if (month) filter.month = parseInt(month);
    if (year) filter.year = parseInt(year);

    const attendance = await Attendance.find(filter).populate('subject', 'name code').sort({ date: -1 });
    const total = attendance.length;
    const present = attendance.filter(a => a.status === 'present').length;

    res.json({ success: true, attendance, total, present, percentage: total ? ((present / total) * 100).toFixed(1) : 0 });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Get assignments for student
// @route   GET /api/student/assignments
exports.getAssignments = async (req, res) => {
  try {
    const student = await User.findById(req.user.id);
    const assignments = await Assignment.find({
      subject: { $in: student.enrolledSubjects },
      isPublished: true
    }).populate('subject', 'name code').sort({ deadline: 1 });

    const now = new Date();
    const assignmentsWithStatus = assignments.map(a => {
      const submission = a.submissions.find(s => s.student.toString() === req.user.id);
      return {
        id: a._id,
        title: a.title,
        description: a.description,
        subject: a.subject,
        deadline: a.deadline,
        isOverdue: now > a.deadline,
        submitted: !!submission,
        isLate: submission?.isLate,
        submittedAt: submission?.submittedAt,
        score: submission?.score
      };
    });

    res.json({ success: true, assignments: assignmentsWithStatus });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Submit assignment
// @route   POST /api/student/assignments/:id/submit
exports.submitAssignment = async (req, res) => {
  try {
    const { answers } = req.body;
    const assignment = await Assignment.findById(req.params.id);
    if (!assignment || !assignment.isPublished) return res.status(404).json({ success: false, message: 'Assignment not found' });

    const alreadySubmitted = assignment.submissions.find(s => s.student.toString() === req.user.id);
    if (alreadySubmitted) return res.status(400).json({ success: false, message: 'Already submitted' });

    const now = new Date();
    const isLate = now > assignment.deadline;

    assignment.submissions.push({ student: req.user.id, answers, submittedAt: now, isLate });
    await assignment.save();

    res.json({ success: true, message: isLate ? 'Submitted (late)' : 'Submitted successfully!', isLate });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Get student's weak topics
// @route   GET /api/student/weak-topics
exports.getWeakTopics = async (req, res) => {
  try {
    const results = await TestResult.find({ student: req.user.id }).populate('subject', 'name');
    const topicMap = {};

    results.forEach(r => {
      r.weakTopics.forEach(topic => {
        const key = `${r.subject?.name} - ${topic}`;
        topicMap[key] = (topicMap[key] || 0) + 1;
      });
    });

    const weakTopics = Object.entries(topicMap)
      .sort((a, b) => b[1] - a[1])
      .map(([topic, count]) => ({ topic, failCount: count }));

    res.json({ success: true, weakTopics });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Get monthly progress
// @route   GET /api/student/monthly-progress
exports.getMonthlyProgress = async (req, res) => {
  try {
    const results = await TestResult.find({ student: req.user.id })
      .populate('subject', 'name')
      .sort({ createdAt: 1 });

    // Group by month/year
    const monthlyMap = {};
    results.forEach(r => {
      const date = new Date(r.createdAt);
      const key = `${date.getFullYear()}-${date.getMonth() + 1}`;
      if (!monthlyMap[key]) monthlyMap[key] = { scores: [], month: date.getMonth() + 1, year: date.getFullYear() };
      monthlyMap[key].scores.push(r.score);
    });

    const progress = Object.values(monthlyMap).map(m => ({
      month: m.month,
      year: m.year,
      averageScore: (m.scores.reduce((a, b) => a + b, 0) / m.scores.length).toFixed(1),
      testsGiven: m.scores.length
    }));

    res.json({ success: true, progress });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
