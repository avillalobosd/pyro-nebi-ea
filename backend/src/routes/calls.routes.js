const express = require('express');
const router = express.Router();
const callsController = require('../controllers/calls.controller');
const { verifyToken } = require('../middleware/auth.middleware');

router.use(verifyToken);

router.get('/', callsController.getAll);
router.get('/:id', callsController.getById);
router.post('/', callsController.create);
router.put('/:id', callsController.update);
router.get('/:id/history', callsController.getHistory);

module.exports = router;
