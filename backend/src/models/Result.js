const mongoose = require('mongoose');

const resultSchema = new mongoose.Schema(
  {
    rollNumber: {
      type: String,
      required: true,
      trim: true
    },
    studentName: {
      type: String,
      required: true,
      trim: true
    },
    examName: {
      type: String,
      required: true, // e.g., 'CT-1', 'CT-2'
      trim: true
    },
    semester: {
      type: Number,
      required: true
    },
    branch: {
      type: String,
      required: true
    },
    subjects: [
      {
        subjectCode: { type: String, required: true, trim: true }, // Add ho gaya! (e.g. CS401)
        subjectName: { type: String, required: true },
        marksObtained: { type: Number, required: true },
        maxMarks: { type: Number, required: true, default: 30 }
      }
    ],
    totalMarks: {
      type: Number,
      required: true
    },
    outOf: {
      type: Number,
      required: true
    }
  },
  { timestamps: true }
);

// Har student ka ek exam (e.g. CT-1) ke liye sirf ek result ho sakta hai
resultSchema.index({ rollNumber: 1, examName: 1 }, { unique: true });

module.exports = mongoose.model('Result', resultSchema);