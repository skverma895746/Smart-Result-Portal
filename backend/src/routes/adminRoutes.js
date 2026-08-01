const express = require('express');
const router = express.Router();
const {
  registerAdmin,
  loginAdmin,
  logoutAdmin,
  createResult,
  getAllResults,
  updateResult,
  deleteResult,
  deleteAllResults
} = require('../controllers/adminControllers');
const { protectAdmin } = require('../middleware/Auth');

// Auth Routes
router.post('/register', registerAdmin);
router.post('/login', loginAdmin);
router.post('/logout', logoutAdmin);

// CRUD Routes for Results (All Protected by Middleware)
router.post('/results', protectAdmin, createResult);       // Create
router.get('/results', protectAdmin, getAllResults);       // Read All
router.put('/results/:id', protectAdmin, updateResult);    // Update
router.delete('/results/:id', protectAdmin, deleteResult); // Delete
router.delete('/deleteAllResults', protectAdmin, deleteAllResults); // Delete 

module.exports = router;
