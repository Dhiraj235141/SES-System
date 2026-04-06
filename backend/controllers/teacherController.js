const Test = require('../models/Test');
const TestResult = require('../models/TestResult');
const Attendance = require('../models/Attendance');
const Subject = require('../models/Subject');
const Assignment = require('../models/Assignment');
const User = require('../models/User');
const crypto = require('crypto');

// Generate 6-digit secret code
const generateSecretCode = () => Math.random().toString(36).substring(2, 8).toUpperCase();

// Calculate grade from score
const getGrade = (score) => {
  if (score >= 9) return 'Excellent';
  if (score >= 7) return 'Good';
  if (score >= 5) return 'Average';
  if (score >= 3) return 'Below Average';
  return 'Poor';
};

// @desc    Create test with AI-generated questions
// @route   POST /api/teacher/tests
exports.createTest = async (req, res) => {
  try {
    const { subjectId, topic, questions } = req.body;
    // questions: array of 10 MCQs from AI (4 easy, 4 medium, 2 hard)
    const secretCode = generateSecretCode();
    const codeExpiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

    const test = await Test.create({
      subject: subjectId,
      teacher: req.user.id,
      topic,
      questions,
      secretCode,
      codeExpiresAt
    });

    res.status(201).json({ success: true, test: { id: test._id, secretCode, codeExpiresAt, topic } });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Get teacher's subjects
// @route   GET /api/teacher/subjects
exports.getSubjects = async (req, res) => {
  try {
    const subjects = await Subject.find({ teacher: req.user.id });
    res.json({ success: true, subjects });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Upload/update syllabus for subject
// @route   PUT /api/teacher/subjects/:id/syllabus
exports.updateSyllabus = async (req, res) => {
  try {
    const { syllabus } = req.body;
    const subject = await Subject.findOneAndUpdate(
      { _id: req.params.id, teacher: req.user.id },
      { syllabus },
      { new: true }
    );
    if (!subject) return res.status(404).json({ success: false, message: 'Subject not found' });
    res.json({ success: true, subject });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Get all test results for teacher's subjects
// @route   GET /api/teacher/results
exports.getResults = async (req, res) => {
  try {
    const { subjectId } = req.query;
    const filter = subjectId ? { subject: subjectId } : { subject: { $in: req.user.subjects } };
    const results = await TestResult.find(filter)
      .populate('student', 'name rollNo class')
      .populate('subject', 'name code')
      .populate('test', 'topic date')
      .sort({ createdAt: -1 });
    res.json({ success: true, results });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Get attendance report
// @route   GET /api/teacher/attendance
exports.getAttendance = async (req, res) => {
  try {
    const { subjectId, month, year } = req.query;
    const filter = { subject: subjectId };
    if (month) filter.month = parseInt(month);
    if (year) filter.year = parseInt(year);

    const attendance = await Attendance.find(filter)
      .populate('student', 'name rollNo class')
      .sort({ date: -1 });

    // Calculate percentage per student
    const studentMap = {};
    attendance.forEach(a => {
      const sid = a.student._id.toString();
      if (!studentMap[sid]) {
        studentMap[sid] = { student: a.student, total: 0, present: 0 };
      }
      studentMap[sid].total++;
      if (a.status === 'present') studentMap[sid].present++;
    });

    const summary = Object.values(studentMap).map(s => ({
      ...s,
      percentage: ((s.present / s.total) * 100).toFixed(1)
    }));

    res.json({ success: true, attendance, summary });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Create assignment
// @route   POST /api/teacher/assignments
exports.createAssignment = async (req, res) => {
  try {
    const { title, description, subjectId, questions, deadline } = req.body;
    const assignment = await Assignment.create({
      title, description,
      subject: subjectId,
      teacher: req.user.id,
      questions,
      deadline: new Date(deadline),
      isPublished: false
    });
    res.status(201).json({ success: true, assignment });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Publish assignment
// @route   PUT /api/teacher/assignments/:id/publish
exports.publishAssignment = async (req, res) => {
  try {
    const assignment = await Assignment.findOneAndUpdate(
      { _id: req.params.id, teacher: req.user.id },
      { isPublished: true },
      { new: true }
    );
    if (!assignment) return res.status(404).json({ success: false, message: 'Assignment not found' });
    res.json({ success: true, message: 'Assignment published to students!', assignment });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Edit assignment
// @route   PUT /api/teacher/assignments/:id
exports.updateAssignment = async (req, res) => {
  try {
    const assignment = await Assignment.findOneAndUpdate(
      { _id: req.params.id, teacher: req.user.id, isPublished: false },
      req.body,
      { new: true }
    );
    if (!assignment) return res.status(404).json({ success: false, message: 'Cannot edit published assignment' });
    res.json({ success: true, assignment });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Get assignment submissions
// @route   GET /api/teacher/assignments/:id/submissions
exports.getSubmissions = async (req, res) => {
  try {
    const assignment = await Assignment.findById(req.params.id)
      .populate('submissions.student', 'name rollNo');
    if (!assignment) return res.status(404).json({ success: false, message: 'Assignment not found' });

    // Get all enrolled students to track pending submissions
    const subject = await Subject.findById(assignment.subject);
    const enrolledStudents = await User.find({ enrolledSubjects: assignment.subject, role: 'student' }, 'name rollNo');
    const submittedIds = assignment.submissions.map(s => s.student._id.toString());

    const submissionStatus = enrolledStudents.map(student => {
      const sub = assignment.submissions.find(s => s.student._id.toString() === student._id.toString());
      return {
        student: { id: student._id, name: student.name, rollNo: student.rollNo },
        status: sub ? (sub.isLate ? 'late' : 'submitted') : 'pending',
        submittedAt: sub?.submittedAt,
        score: sub?.score
      };
    });

    res.json({ success: true, submissionStatus });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Get monthly report
// @route   GET /api/teacher/monthly-report
exports.getMonthlyReport = async (req, res) => {
  try {
    const { subjectId, month, year } = req.query;
    const students = await User.find({ enrolledSubjects: subjectId, role: 'student' }, 'name rollNo class');

    const report = await Promise.all(students.map(async (student) => {
      const results = await TestResult.find({
        student: student._id,
        subject: subjectId,
        createdAt: {
          $gte: new Date(year, month - 1, 1),
          $lt: new Date(year, month, 1)
        }
      });

      const attendance = await Attendance.find({ student: student._id, subject: subjectId, month: parseInt(month), year: parseInt(year) });
      const present = attendance.filter(a => a.status === 'present').length;
      const avgScore = results.length ? (results.reduce((s, r) => s + r.score, 0) / results.length).toFixed(1) : 0;

      return {
        student: { name: student.name, rollNo: student.rollNo, class: student.class },
        testsGiven: results.length,
        averageScore: avgScore,
        attendancePercentage: attendance.length ? ((present / attendance.length) * 100).toFixed(1) : 0,
        grade: getGrade(parseFloat(avgScore))
      };
    }));

    res.json({ success: true, report, month, year, subject: subjectId });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
