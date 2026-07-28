const express = require('express');
const router = express.Router();
const { getResultByRoll } = require('../controllers/resultController');

// PUBLIC ROUTE: Normal students searching for subject results
// Endpoint: GET /api/public/search?rollNo=101&examName=CT-1&subjectCode=CS301
router.get('/search', getResultByRoll);

module.exports = router;