const User = require('../models/User');
const Subject = require('../models/Subject');

// @desc    Create user (teacher or student)
// @route   POST /api/admin/users
exports.createUser = async (req, res) => {
  try {
    const { name, email, password, role, rollNo, class: cls } = req.body;
    const existing = await User.findOne({ email });
    if (existing) return res.status(400).json({ success: false, message: 'Email already exists' });
    const user = await User.create({ name, email, password, role, rollNo, class: cls });
    res.status(201).json({ success: true, message: `${role} created successfully`, user: { id: user._id, name, email, role } });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Get all users
// @route   GET /api/admin/users
exports.getAllUsers = async (req, res) => {
  try {
    const { role } = req.query;
    const filter = role ? { role } : {};
    const users = await User.find(filter).select('-password').populate('subjects', 'name code').populate('enrolledSubjects', 'name code');
    res.json({ success: true, count: users.length, users });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Update user
// @route   PUT /api/admin/users/:id
exports.updateUser = async (req, res) => {
  try {
    const user = await User.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true }).select('-password');
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });
    res.json({ success: true, user });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Toggle user active status
// @route   PUT /api/admin/users/:id/toggle
exports.toggleUserStatus = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });
    user.isActive = !user.isActive;
    await user.save();
    res.json({ success: true, message: `User ${user.isActive ? 'activated' : 'deactivated'}` });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Create subject
// @route   POST /api/admin/subjects
exports.createSubject = async (req, res) => {
  try {
    const { name, code, class: cls, teacherId } = req.body;
    const subject = await Subject.create({ name, code, class: cls, teacher: teacherId });
    if (teacherId) {
      await User.findByIdAndUpdate(teacherId, { $addToSet: { subjects: subject._id } });
    }
    res.status(201).json({ success: true, message: 'Subject created', subject });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Enroll student in subject
// @route   POST /api/admin/enroll
exports.enrollStudent = async (req, res) => {
  try {
    const { studentId, subjectId } = req.body;
    await User.findByIdAndUpdate(studentId, { $addToSet: { enrolledSubjects: subjectId } });
    res.json({ success: true, message: 'Student enrolled in subject' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Get all subjects
// @route   GET /api/admin/subjects
exports.getAllSubjects = async (req, res) => {
  try {
    const subjects = await Subject.find().populate('teacher', 'name email');
    res.json({ success: true, subjects });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Get dashboard stats
// @route   GET /api/admin/stats
exports.getDashboardStats = async (req, res) => {
  try {
    const totalStudents = await User.countDocuments({ role: 'student', isActive: true });
    const totalTeachers = await User.countDocuments({ role: 'teacher', isActive: true });
    const totalSubjects = await Subject.countDocuments({ isActive: true });
    res.json({ success: true, stats: { totalStudents, totalTeachers, totalSubjects } });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
