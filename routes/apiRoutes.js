const express = require('express');
const router = express.Router();
const appController = require('../controllers/appController');

// Authentication & Account CRUD Routes
router.post('/auth/signup', appController.signup);
router.post('/auth/login', appController.login);
router.put('/auth/password', appController.changePassword);
router.delete('/auth/account', appController.deleteAccount);

// Receptacle CRUD Routes
router.post('/receptacles', appController.createReceptacle);
router.get('/receptacles', appController.getAllReceptacles);
router.put('/receptacles/:id', appController.updateReceptacle);
router.delete('/receptacles/:id', appController.deleteReceptacle);

module.exports = router;