const mongoose = require("mongoose");
const Athlete = require("../models/athleteModel");
const {
  validateAthleteRegistration,
  validateLogin,
  validateProfileUpdate,
  validatePasswordChange,
} = require("../validators/athleteValidator");
const { hashPassword, verifyPassword } = require("../utils/password");
const { signToken } = require("../utils/token");

const registerAthlete = async (req, res) => {
  try {
    const { name, email, password, sport, location, age } = req.body || {};

    const validation = validateAthleteRegistration({
      name,
      email,
      password,
      sport,
      location,
      age,
    });

    if (!validation.valid) {
      return res.status(400).json({
        success: false,
        message: validation.errors[0],
        errors: validation.errors,
      });
    }

    const athlete = await Athlete.create({
      name,
      email,
      passwordHash: await hashPassword(password),
      sport,
      location: location || "",
      age: age === undefined || age === null || age === "" ? undefined : Number(age),
    });

    // toJSON() in the model removes passwordHash from the response
    return res.status(201).json({
      success: true,
      message: "Athlete registered successfully",
      athlete,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "An athlete with this email already exists",
      });
    }

    if (error.name === "ValidationError" || error.name === "CastError") {
      return res.status(400).json({
        success: false,
        message: "Invalid athlete data",
      });
    }

    console.error("Register athlete error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Failed to register athlete",
    });
  }
};

const loginAthlete = async (req, res) => {
  try {
    const { email, password } = req.body || {};

    const validation = validateLogin({ email, password });

    if (!validation.valid) {
      return res.status(400).json({
        success: false,
        message: validation.errors[0],
        errors: validation.errors,
      });
    }

    const athlete = await Athlete.findOne({
      email: email.trim().toLowerCase(),
    }).select("+passwordHash");

    // Same message for "no such email" and "wrong password" so the API
    // does not reveal which emails are registered.
    const passwordOk =
      athlete && (await verifyPassword(password, athlete.passwordHash));

    if (!passwordOk) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
    }

    athlete.lastLoginAt = new Date();
    await athlete.save();

    const token = signToken({ sub: athlete._id.toString() });

    return res.status(200).json({
      success: true,
      message: "Login successful",
      token,
      athlete,
    });
  } catch (error) {
    console.error("Login athlete error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Failed to login",
    });
  }
};

const getAthleteById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid athlete ID",
      });
    }

    const athlete = await Athlete.findById(id);

    if (!athlete) {
      return res.status(404).json({
        success: false,
        message: "Athlete not found",
      });
    }

    return res.status(200).json({
      success: true,
      athlete,
    });
  } catch (error) {
    console.error("Get athlete error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch athlete",
    });
  }
};

// Public leaderboard-style list: no email addresses are exposed.
const getAthletes = async (req, res) => {
  try {
    const athletes = await Athlete.find()
      .select("name sport location performanceScore assessmentsCompleted")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: athletes.length,
      athletes,
    });
  } catch (error) {
    console.error("Get athletes error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch athletes",
    });
  }
};

// PATCH /api/athletes/:id  (own account only, see requireSelf in the routes)
const updateAthlete = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid athlete ID",
      });
    }

    const validation = validateProfileUpdate(req.body);

    if (!validation.valid) {
      return res.status(400).json({
        success: false,
        message: validation.errors[0],
        errors: validation.errors,
      });
    }

    const set = {};
    const unset = {};

    Object.keys(validation.updates).forEach((field) => {
      if (validation.updates[field] === null) {
        unset[field] = 1;
      } else {
        set[field] = validation.updates[field];
      }
    });

    const update = {};
    if (Object.keys(set).length > 0) update.$set = set;
    if (Object.keys(unset).length > 0) update.$unset = unset;

    const athlete = await Athlete.findByIdAndUpdate(id, update, {
      new: true,
      runValidators: true,
    });

    if (!athlete) {
      return res.status(404).json({
        success: false,
        message: "Athlete not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Profile updated successfully",
      athlete,
    });
  } catch (error) {
    if (error.name === "ValidationError" || error.name === "CastError") {
      return res.status(400).json({
        success: false,
        message: "Invalid profile data",
      });
    }

    console.error("Update athlete error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Failed to update profile",
    });
  }
};

// POST /api/athletes/:id/password  (own account only)
const changePassword = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid athlete ID",
      });
    }

    const validation = validatePasswordChange(req.body);

    if (!validation.valid) {
      return res.status(400).json({
        success: false,
        message: validation.errors[0],
        errors: validation.errors,
      });
    }

    const athlete = await Athlete.findById(id).select("+passwordHash");

    if (!athlete) {
      return res.status(404).json({
        success: false,
        message: "Athlete not found",
      });
    }

    const currentOk = await verifyPassword(
      req.body.currentPassword,
      athlete.passwordHash
    );

    if (!currentOk) {
      return res.status(400).json({
        success: false,
        message: "Current password is incorrect",
      });
    }

    athlete.passwordHash = await hashPassword(req.body.newPassword);
    await athlete.save();

    return res.status(200).json({
      success: true,
      message: "Password changed successfully",
    });
  } catch (error) {
    console.error("Change password error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Failed to change password",
    });
  }
};

module.exports = {
  registerAthlete,
  loginAthlete,
  getAthleteById,
  getAthletes,
  updateAthlete,
  changePassword,
};