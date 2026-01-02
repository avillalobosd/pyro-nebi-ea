const express = require('express');
const router = express.Router();
const contractsController = require('../controllers/contracts.controller');
const { verifyToken } = require('../middleware/auth.middleware');

router.get('/', verifyToken, contractsController.getAll);
router.get('/:id', verifyToken, contractsController.getById);
router.post('/', verifyToken, contractsController.create);
router.patch('/:id', verifyToken, contractsController.update);
router.put('/:id', verifyToken, contractsController.update); // Alias for compatibility
router.get('/:id/history', verifyToken, contractsController.getHistory); // New History Endpoint

module.exports = router;
