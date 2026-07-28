const Result = require('../models/Result');

// PUBLIC: Student Result Search (No Auth Required)
const getResultByRoll = async (req, res) => {
  try {
    const { rollNumber, examName } = req.query;

    if (!rollNumber || !examName) {
      return res.status(400).json({ 
        success: false, 
        message: 'Roll Number and Exam Name are required.' 
      });
    }

    // Fixed: rollNumber used instead of rollNo
    const result = await Result.findOne({ 
      rollNumber: rollNumber.trim(), 
      examName: examName.trim() 
    });

    if (!result) {
      return res.status(404).json({ 
        success: false, 
        message: 'No result found for the given Roll Number and Exam Name.' 
      });
    }

    res.status(200).json({
      success: true,
      data: result
    });

  } catch (error) {
    res.status(500).json({ 
      success: false, 
      message: 'Server error', 
      error: error.message 
    });
  }
};

module.exports = { getResultByRoll };
