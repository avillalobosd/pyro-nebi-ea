const express = require('express');
const router = express.Router();
const usersController = require('../controllers/users.controller');
const { verifyToken } = require('../middleware/auth.middleware');

// Add role check middleware here later if needed (e.g. only Admin)

router.get('/', verifyToken, usersController.getAll);
router.post('/', verifyToken, usersController.create);
router.patch('/:id/role', verifyToken, usersController.updateRole);
router.patch('/:id/status', verifyToken, usersController.toggleStatus);
router.patch('/:id', verifyToken, usersController.updateUser);

module.exports = router;
