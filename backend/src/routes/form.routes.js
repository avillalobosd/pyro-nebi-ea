const express = require('express');
const router = express.Router();
const formController = require('../controllers/form.controller');
const { verifyToken, isAdmin } = require('../middleware/auth.middleware');

// Public read, Admin write
router.get('/structure', formController.getStructure);

router.post('/sections', verifyToken, isAdmin, formController.createSection);
router.patch('/sections/:id', verifyToken, isAdmin, formController.updateSection);

router.post('/fields', verifyToken, isAdmin, formController.createField);
router.patch('/fields/:id', verifyToken, isAdmin, formController.updateField);
router.delete('/fields/:id', verifyToken, isAdmin, formController.deleteField);

module.exports = router;
