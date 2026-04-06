const mongoose = require('mongoose');

const assignmentSchema = new mongoose.Schema({
  title: { type: String, required: true },
  description: { type: String, required: true },
  subject: { type: mongoose.Schema.Types.ObjectId, ref: 'Subject', required: true },
  teacher: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  questions: [{
    question: { type: String },
    type: { type: String, enum: ['mcq', 'short', 'long'], default: 'mcq' },
    options: [{ type: String }],
    correctAnswer: { type: Number }
  }],
  deadline: { type: Date, required: true },
  isPublished: { type: Boolean, default: false },
  submissions: [{
    student: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    answers: [{ type: String }],
    submittedAt: { type: Date },
    isLate: { type: Boolean, default: false },
    score: { type: Number }
  }]
}, { timestamps: true });

module.exports = mongoose.model('Assignment', assignmentSchema);
