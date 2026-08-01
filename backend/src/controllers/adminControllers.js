const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const Admin = require('../models/Admin');
const Result = require('../models/Result');

const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
  maxAge: 24 * 60 * 60 * 1000
};

// Helper function to calculate totals
const calculateTotals = (subjects) => {
  let totalMarks = 0;
  let outOf = 0;
  subjects.forEach((sub) => {
    totalMarks += Number(sub.marksObtained);
    outOf += Number(sub.maxMarks || 30);
  });
  return { totalMarks, outOf };
};

// ================= AUTH CONTROLLERS =================

// @desc    Register Admin
// @route   POST /api/admin/register
const registerAdmin = async (req, res) => {
  const { username, password } = req.body;
  try {

    // 🔒 Restriction: चेक करें कि क्या डेटाबेस में पहले से कोई भी Admin मौजूद है
    const adminCount = await Admin.countDocuments();
    if (adminCount >= 1) {
      return res.status(403).json({ 
        message: 'Registration blocked! System already has an Admin. Only 1 Admin is allowed.' 
      });
    }
    const adminExists = await Admin.findOne({ username });
    if (adminExists) return res.status(400).json({ message: 'Admin already exist!' });

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const admin = await Admin.create({ username, password: hashedPassword });
    res.status(201).json({ message: 'Admin registration successful!', username: admin.username });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// @desc    Admin Login
// @route   POST /api/admin/login
const loginAdmin = async (req, res) => {
  const { username, password } = req.body;
  try {
    const admin = await Admin.findOne({ username });
    if (!admin) return res.status(400).json({ message: 'Invalid Username or Password' });

    const isMatch = await bcrypt.compare(password, admin.password);
    if (!isMatch) return res.status(400).json({ message: 'Invalid Username or Password' });

    const token = jwt.sign(
      { id: admin._id, username: admin.username },
      process.env.JWT_SECRET,
      { expiresIn: '1d' }
    );

    // Cookie set kar rahe hain (Desktop/Same-origin ke liye)
    res.cookie('token', token, cookieOptions);

    // 🔴 UPDATE: Token ko Response body mein bhi bhej rahe hain (Mobile/Cross-domain ke liye)
    res.json({ 
      message: 'Login successful!', 
      username: admin.username,
      token: token 
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// @desc    Admin Logout
// @route   POST /api/admin/logout
const logoutAdmin = (req, res) => {
  res.clearCookie('token', {
    httpOnly: cookieOptions.httpOnly,
    secure: cookieOptions.secure,
    sameSite: cookieOptions.sameSite
  });
  res.json({ message: 'Successfully logged out!' });
};


// ================= CRUD CONTROLLERS (RESULTS) =================

// 1. CREATE: Naya Result Add Karo
// @route   POST /api/admin/results
const createResult = async (req, res) => {
  const { rollNumber, studentName, examName, semester, branch, subjects } = req.body;

  try {
    const existing = await Result.findOne({ rollNumber, examName });
    if (existing) {
      return res.status(400).json({ message: 'Is Roll Number aur Exam ka result pehle se added hai.' });
    }

    const { totalMarks, outOf } = calculateTotals(subjects);

    const newResult = await Result.create({
      rollNumber,
      studentName,
      examName,
      semester,
      branch,
      subjects,
      totalMarks,
      outOf
    });

    res.status(201).json({ message: 'Result successfully add ho gaya!', result: newResult });
  } catch (error) {
    res.status(500).json({ message: 'Create operation failed', error: error.message });
  }
};

// 2. READ: Sabhi Results ki list dekho (Admin Dashboard ke liye)
// @route   GET /api/admin/results
const getAllResults = async (req, res) => {
  try {
    const results = await Result.find().sort({ createdAt: -1 });
    res.json(results);
  } catch (error) {
    res.status(500).json({ message: 'Read operation failed', error: error.message });
  }
};

// 3. UPDATE: Purana Result Edit/Update Karo
// @route   PUT /api/admin/results/:id
const updateResult = async (req, res) => {
  const { id } = req.params;
  const { rollNumber, studentName, examName, semester, branch, subjects } = req.body;

  try {
    const { totalMarks, outOf } = calculateTotals(subjects);

    const updatedResult = await Result.findByIdAndUpdate(
      id,
      {
        rollNumber,
        studentName,
        examName,
        semester,
        branch,
        subjects,
        totalMarks,
        outOf
      },
      { new: true, runValidators: true }
    );

    if (!updatedResult) {
      return res.status(404).json({ message: 'Result nahi mila!' });
    }

    res.json({ message: 'Result update ho gaya!', result: updatedResult });
  } catch (error) {
    res.status(500).json({ message: 'Update operation failed', error: error.message });
  }
};

// 4. DELETE: Result Delete Karo
// @route   DELETE /api/admin/results/:id
const deleteResult = async (req, res) => {
  const { id } = req.params;

  try {
    const deletedResult = await Result.findByIdAndDelete(id);

    if (!deletedResult) {
      return res.status(404).json({ message: 'Result nahi mila!' });
    }

    res.json({ message: 'Result delete ho gaya successfully!' });
  } catch (error) {
    res.status(500).json({ message: 'Delete operation failed', error: error.message });
  }
};
// DELETE: Delete All Results
const deleteAllResults = async (req, res) => {
  try {
    // Result Model ko yahan import karna mat bhoolna agar upar nahi kiya hai
    await Result.deleteMany({}); 

    res.status(200).json({
      success: true,
      message: 'All results deleted successfully.'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to delete all results.',
      error: error.message
    });
  }
};

module.exports = {
  registerAdmin,
  loginAdmin,
  logoutAdmin,
  createResult,
  getAllResults,
  updateResult,
  deleteResult,
  deleteAllResults
};