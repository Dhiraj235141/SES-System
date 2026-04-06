const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const {
  createTest, getSubjects, updateSyllabus, getResults,
  getAttendance, createAssignment, publishAssignment,
  updateAssignment, getSubmissions, getMonthlyReport
} = require('../controllers/teacherController');

router.use(protect, authorize('teacher'));

router.get('/subjects', getSubjects);
router.put('/subjects/:id/syllabus', updateSyllabus);
router.post('/tests', createTest);
router.get('/results', getResults);
router.get('/attendance', getAttendance);
router.get('/monthly-report', getMonthlyReport);
router.post('/assignments', createAssignment);
router.put('/assignments/:id', updateAssignment);
router.put('/assignments/:id/publish', publishAssignment);
router.get('/assignments/:id/submissions', getSubmissions);

module.exports = router;
