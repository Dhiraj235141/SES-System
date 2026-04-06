const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const {
  createUser, getAllUsers, updateUser, toggleUserStatus,
  createSubject, enrollStudent, getAllSubjects, getDashboardStats
} = require('../controllers/adminController');

router.use(protect, authorize('admin'));

router.get('/stats', getDashboardStats);
router.post('/users', createUser);
router.get('/users', getAllUsers);
router.put('/users/:id', updateUser);
router.put('/users/:id/toggle', toggleUserStatus);
router.post('/subjects', createSubject);
router.get('/subjects', getAllSubjects);
router.post('/enroll', enrollStudent);

module.exports = router;
