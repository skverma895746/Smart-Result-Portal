const jwt = require('jsonwebtoken');

const protectAdmin = (req, res, next) => {
  // Cookie se token extract kar rahe hain
  const token = req.cookies?.token;

  if (!token) {
    return res.status(401).json({ message: 'Unauthorized! Token nahi mila. Pehle login karein.' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.admin = decoded;
    next(); // Verification successfully cleared
  } catch (error) {
    return res.status(401).json({ message: 'Unauthorized! Token invalid ya expire ho gaya hai.' });
  }
};

module.exports = { protectAdmin };