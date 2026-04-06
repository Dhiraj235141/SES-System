const mongoose = require('mongoose');

const attendanceSchema = new mongoose.Schema({
  student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  subject: { type: mongoose.Schema.Types.ObjectId, ref: 'Subject', required: true },
  test: { type: mongoose.Schema.Types.ObjectId, ref: 'Test', required: true },
  date: { type: Date, default: Date.now },
  status: { type: String, enum: ['present', 'absent'], default: 'present' },
  month: { type: Number }, // 1-12
  year: { type: Number }
}, { timestamps: true });

module.exports = mongoose.model('Attendance', attendanceSchema);
