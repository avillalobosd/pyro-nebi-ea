const express = require('express');
const router = express.Router();
const crmController = require('../controllers/crm.controller');
const { verifyToken } = require('../middleware/auth.middleware');

router.get('/', verifyToken, crmController.getInteractions);
router.post('/', verifyToken, crmController.createInteraction);
router.patch('/:id/status', verifyToken, crmController.updateStatus);

module.exports = router;
