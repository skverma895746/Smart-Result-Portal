const jwt = require('jsonwebtoken');

const protectAdmin = (req, res, next) => {
  let token;

  // 1. Check if token exists in cookies
  if (req.cookies && req.cookies.token) {
    token = req.cookies.token;
  } 
  // 2. Fallback: Check if token exists in Authorization header (For mobile/cross-site support)
  else if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    token = req.headers.authorization.split(' ')[1];
  }

  // If no token is found in cookies or headers
  if (!token) {
    return res.status(401).json({ message: 'Unauthorized! Token not found. Please log in first.' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.admin = decoded;
    next(); // Verification successfully cleared
  } catch (error) {
    return res.status(401).json({ message: 'Unauthorized! Token is invalid or has expired.' });
  }
};

module.exports = { protectAdmin };