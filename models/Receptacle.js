const mongoose = require('mongoose');

const ReceptacleSchema = new mongoose.Schema({
  binId: { type: String, required: true, unique: true },
  location: { type: String, required: true }, // e.g., "Main Atrium Food Hall, SM MOA"
  fillLevel: { type: Number, required: true, min: 0, max: 100 },
  ultrasonicDepth: { type: Number, required: true }, // in cm
  irBlockedMinutes: { type: Number, default: 0 },
  fusionStatus: { type: String, default: 'Normal' },
  dispatchStatus: { type: String, enum: ['Normal', 'Pending Pickup', 'Dispatched'], default: 'Normal' },
  lastUpdated: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Receptacle', ReceptacleSchema);