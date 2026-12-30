// backend\middlewares\authMiddleware.js


const jwt = require("jsonwebtoken");
const redisService = require("../services/redisService");

module.exports = async function (req, res, next) {
  // Get the "Authorization" header
  const authHeader = req.headers["authorization"];

  // Format: "Bearer token_here"
  const token = authHeader && authHeader.split(" ")[1];

  // No token found
  if (!token) {
    return res.status(401).json({ message: "No token provided" });
  }

  try {
    // Verify token using your secret key
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Validate session token against Redis
    const storedSession = await redisService.getUserSession(decoded.id.toString());

    if (!storedSession || storedSession !== decoded.sessionToken) {
      return res.status(401).json({ message: "Session expired - logged in elsewhere" });
    }

    // Store decoded data (id & role) in req.user
    req.user = decoded;

    // Allow request to continue to next handler
    next();

  } catch (err) {
    return res.status(401).json({ message: "Invalid or expired token" });
  }
};
