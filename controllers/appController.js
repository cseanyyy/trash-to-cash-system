const crypto = require('crypto');
const Receptacle = require('../models/Receptacle');
const User = require('../models/User');

let isConnected = false;

function hashPassword(password) {
  return crypto.createHash('sha256').update(password).digest('hex');
}

// Pre-seeded SM MOA Facility Operator account for instant testing
let localUsers = [
  {
    fullName: 'SM MOA Operations Lead',
    email: 'admin@smmoa.ph',
    role: 'Facility Admin',
    password: hashPassword('moa2026')
  }
];

// Initial SM MOA Dataset
let localReceptacles = [
  {
    binId: 'BIN-04-MOA',
    location: 'Main Atrium Food Hall (Zone 3)',
    fillLevel: 92,
    ultrasonicDepth: 91.5,
    irBlockedMinutes: 5,
    fusionStatus: 'Alert Triggered',
    dispatchStatus: 'Pending Pickup',
    lastUpdated: new Date().toISOString()
  },
  {
    binId: 'BIN-01-MOA',
    location: 'South Entertainment Mall Entrance (Zone 1)',
    fillLevel: 64,
    ultrasonicDepth: 61.0,
    irBlockedMinutes: 1,
    fusionStatus: 'Normal',
    dispatchStatus: 'Normal',
    lastUpdated: new Date().toISOString()
  },
  {
    binId: 'BIN-09-MOA',
    location: 'SM By The Bay Sunset Strip (Zone 4)',
    fillLevel: 48,
    ultrasonicDepth: 45.2,
    irBlockedMinutes: 0,
    fusionStatus: 'Normal',
    dispatchStatus: 'Normal',
    lastUpdated: new Date().toISOString()
  }
];

async function seedDatabase() {
  try {
    const userCount = await User.countDocuments();
    if (userCount === 0) {
      await User.insertMany(localUsers);
      console.log('Seeded default admin user into MongoDB');
    }

    const binCount = await Receptacle.countDocuments();
    if (binCount === 0) {
      await Receptacle.insertMany(localReceptacles);
      console.log('Seeded initial SM MOA receptacles into MongoDB');
    }
  } catch (err) {
    console.error('Error seeding MongoDB:', err.message);
  }
}

function setConnectionStatus(status) {
  isConnected = status;
  if (status) {
    seedDatabase();
  }
}

// ================= AUTHENTICATION & ACCOUNT CRUD CONTROLLERS =================

exports.signup = async (req, res) => {
  try {
    const { fullName, email, role, password } = req.body;
    if (!fullName || !email || !password) {
      return res.status(400).json({ error: 'Full name, email, and password are required.' });
    }
    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters.' });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const hashed = hashPassword(password);

    if (isConnected) {
      const existing = await User.findOne({ email: normalizedEmail });
      if (existing) {
        return res.status(409).json({ error: 'An account with this email already exists.' });
      }
      const created = await User.create({
        fullName: fullName.trim(),
        email: normalizedEmail,
        role: role || 'Facility Admin',
        password: hashed
      });
      return res.status(201).json({
        message: 'Account created successfully',
        user: { fullName: created.fullName, email: created.email, role: created.role }
      });
    } else {
      if (localUsers.some(u => u.email === normalizedEmail)) {
        return res.status(409).json({ error: 'An account with this email already exists.' });
      }
      const newUser = {
        fullName: fullName.trim(),
        email: normalizedEmail,
        role: role || 'Facility Admin',
        password: hashed
      };
      localUsers.push(newUser);
      return res.status(201).json({
        message: 'Account created successfully',
        user: { fullName: newUser.fullName, email: newUser.email, role: newUser.role }
      });
    }
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const hashed = hashPassword(password);

    if (isConnected) {
      const user = await User.findOne({ email: normalizedEmail });
      if (!user || user.password !== hashed) {
        return res.status(401).json({ error: 'Invalid email or password.' });
      }
      return res.json({
        message: 'Login successful',
        user: { fullName: user.fullName, email: user.email, role: user.role }
      });
    } else {
      const user = localUsers.find(u => u.email === normalizedEmail && u.password === hashed);
      if (!user) {
        return res.status(401).json({ error: 'Invalid email or password.' });
      }
      return res.json({
        message: 'Login successful',
        user: { fullName: user.fullName, email: user.email, role: user.role }
      });
    }
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.changePassword = async (req, res) => {
  try {
    const { email, currentPassword, newPassword } = req.body;
    if (!email || !currentPassword || !newPassword) {
      return res.status(400).json({ error: 'Email, current password, and new password are required.' });
    }
    if (newPassword.length < 6) {
      return res.status(400).json({ error: 'New password must be at least 6 characters.' });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const currentHashed = hashPassword(currentPassword);
    const newHashed = hashPassword(newPassword);

    if (isConnected) {
      const user = await User.findOne({ email: normalizedEmail });
      if (!user || user.password !== currentHashed) {
        return res.status(401).json({ error: 'Current password is incorrect.' });
      }
      user.password = newHashed;
      await user.save();
      return res.json({ message: 'Password updated successfully.' });
    } else {
      const user = localUsers.find(u => u.email === normalizedEmail && u.password === currentHashed);
      if (!user) {
        return res.status(401).json({ error: 'Current password is incorrect.' });
      }
      user.password = newHashed;
      return res.json({ message: 'Password updated successfully.' });
    }
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.deleteAccount = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password confirmation are required.' });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const hashed = hashPassword(password);

    if (isConnected) {
      const user = await User.findOne({ email: normalizedEmail });
      if (!user || user.password !== hashed) {
        return res.status(401).json({ error: 'Invalid password. Account deletion cancelled.' });
      }
      await User.deleteOne({ email: normalizedEmail });
      return res.json({ message: 'Account deleted permanently.' });
    } else {
      const idx = localUsers.findIndex(u => u.email === normalizedEmail && u.password === hashed);
      if (idx === -1) {
        return res.status(401).json({ error: 'Invalid password. Account deletion cancelled.' });
      }
      localUsers.splice(idx, 1);
      return res.json({ message: 'Account deleted permanently.' });
    }
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// ================= RECEPTACLE CRUD CONTROLLERS =================

exports.createReceptacle = async (req, res) => {
  try {
    const payload = {
      binId: req.body.binId.trim().toUpperCase(),
      location: req.body.location.trim(),
      fillLevel: Number(req.body.fillLevel) || 0,
      ultrasonicDepth: Number(req.body.ultrasonicDepth) || 0,
      irBlockedMinutes: Number(req.body.irBlockedMinutes) || 0,
      fusionStatus: Number(req.body.fillLevel) >= 85 ? 'Alert Triggered' : 'Normal',
      dispatchStatus: Number(req.body.fillLevel) >= 85 ? 'Pending Pickup' : 'Normal',
      lastUpdated: new Date().toISOString()
    };

    if (isConnected) {
      const newBin = new Receptacle(payload);
      const saved = await newBin.save();
      return res.status(201).json(saved);
    } else {
      if (localReceptacles.some(b => b.binId === payload.binId)) {
        return res.status(400).json({ error: 'Bin ID already exists.' });
      }
      localReceptacles.unshift(payload);
      return res.status(201).json(payload);
    }
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};

exports.getAllReceptacles = async (req, res) => {
  try {
    if (isConnected) {
      const bins = await Receptacle.find().sort({ lastUpdated: -1 });
      return res.json(bins);
    } else {
      return res.json(localReceptacles);
    }
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.updateReceptacle = async (req, res) => {
  try {
    const updates = { ...req.body, lastUpdated: new Date().toISOString() };
    if (updates.fillLevel !== undefined) {
      updates.fillLevel = Number(updates.fillLevel);
      updates.fusionStatus = updates.fillLevel >= 85 ? 'Alert Triggered' : 'Normal';
      if (!updates.dispatchStatus) {
        updates.dispatchStatus = updates.fillLevel >= 85 ? 'Pending Pickup' : 'Normal';
      }
    }

    if (isConnected) {
      const updated = await Receptacle.findOneAndUpdate(
        { binId: req.params.id },
        updates,
        { new: true }
      );
      if (!updated) return res.status(404).json({ error: 'Receptacle not found' });
      return res.json(updated);
    } else {
      const idx = localReceptacles.findIndex(b => b.binId === req.params.id);
      if (idx === -1) return res.status(404).json({ error: 'Receptacle not found' });
      localReceptacles[idx] = { ...localReceptacles[idx], ...updates };
      return res.json(localReceptacles[idx]);
    }
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};

exports.deleteReceptacle = async (req, res) => {
  try {
    if (isConnected) {
      await Receptacle.findOneAndDelete({ binId: req.params.id });
    } else {
      localReceptacles = localReceptacles.filter(b => b.binId !== req.params.id);
    }
    res.json({ message: 'Receptacle removed successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.setConnectionStatus = setConnectionStatus;