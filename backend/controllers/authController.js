// backend\controllers\authController.js

const User = require("../models/User");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const monitoringService = require("../services/monitoringService");
const logger = require("../utils/logger");

// REGISTER USER
exports.registerUser = async (req, res) => {
  try {
    const { username, password, role } = req.body;

    if (!username || !password || !role) {
      return res.status(400).json({ message: "All fields are required" });
    }

    const exists = await User.findOne({ username });
    if (exists) {
      return res.status(400).json({ message: "User already exists" });
    }

    const hashed = await bcrypt.hash(password, 10);

    const user = new User({
      username,
      password: hashed,
      role,
    });

    await user.save();

    // Log successful registration
    logger.info('Auth', `New user registered: ${username} (${role})`);

    res.json({ message: "Registration successful" });

  } catch (err) {
    console.log("the error is")
    console.log("Register Error is " + err);
    res.status(500).json({ message: "Server error" });
  }
};

// LOGIN USER
exports.loginUser = async (req, res) => {
  try {
    console.log("LOGIN BODY:", req.body);

    const { username, password } = req.body;

    const user = await User.findOne({ username });
    if (!user) {
      logger.warn('Auth', `Login failed: User not found - ${username}`);
      return res.status(400).json({ message: "User not found" });
    }

    const match = await bcrypt.compare(password, user.password);
    if (!match) {
      logger.warn('Auth', `Login failed: Invalid password for ${username}`);
      return res.status(400).json({ message: "Incorrect password" });
    }

    // Generate unique session token
    const crypto = require("crypto");
    const sessionToken = crypto.randomBytes(32).toString("hex");

    // Broadcast session:invalidated to any existing sessions for this user
    const { getIo } = require("../sockets");
    const io = getIo();
    if (io) {
      // Emit to user-specific room to invalidate old sessions immediately
      io.to(`user:${user._id}`).emit("session:invalidated", {
        userId: user._id.toString(),
        message: "Session expired - logged in elsewhere"
      });
      console.log(`Session invalidation broadcast to user:${user._id}`);
    }

    // Store session in Redis (invalidates any previous session)
    const redisService = require("../services/redisService");
    await redisService.setUserSession(user._id.toString(), sessionToken);

    const token = jwt.sign(
      { id: user._id, role: user.role, sessionToken },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    // Add monitoring event for login
    monitoringService.addSystemEvent('login', `${user.username} logged in`);

    // Log successful login
    logger.info('Auth', `User logged in: ${user.username} (${user.role})`);

    res.json({
      message: "Login success",
      token,
      user: {
        id: user._id,
        username: user.username,
        role: user.role,
      },
    });

  } catch (err) {
    console.log(err)
    res.status(500).json({ message: "Server error" });
  }
};


// LOGOUT USER
exports.logoutUser = async (req, res) => {
  try {
    const redisService = require("../services/redisService");
    await redisService.clearUserSession(req.user.id.toString());

    // Log logout
    logger.info('Auth', `User logged out: ${req.user.id}`);

    res.json({ message: "Logged out successfully" });
  } catch (err) {
    console.log(err);
    res.status(500).json({ message: "Server error" });
  }
};
