const express = require('express');
const router = express.Router();
const statsController = require('../controllers/stats.controller');
const { verifyToken, isAdmin } = require('../middleware/auth.middleware');

router.get('/dashboard', verifyToken, statsController.getDashboardStats);
router.get('/vendedor', verifyToken, statsController.getVendedorStats);

module.exports = router;
