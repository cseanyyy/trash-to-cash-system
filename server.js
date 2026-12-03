require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const path = require('path');
const apiRoutes = require('./routes/apiRoutes');
const appController = require('./controllers/appController');

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/trashToCashDB';

mongoose.connect(MONGO_URI)
  .then(() => {
    appController.setConnectionStatus(true);
    console.log('MongoDB Connected Successfully');
  })
  .catch(() => {
    appController.setConnectionStatus(false);
    console.log('Running in Local Memory Storage Mode (MongoDB service offline)');
  });

// Mount API Router
app.use('/api', apiRoutes);

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));