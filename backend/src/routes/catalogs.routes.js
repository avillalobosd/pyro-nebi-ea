const express = require('express');
const router = express.Router();
const catalogsController = require('../controllers/catalogs.controller');
const { verifyToken } = require('../middleware/auth.middleware');

router.get('/', verifyToken, catalogsController.getAll); // e.g. /api/catalogs?type=1
router.get('/types', verifyToken, catalogsController.getTypes);
router.get('/sales', verifyToken, catalogsController.getSalesCatalog);
router.post('/sales', verifyToken, catalogsController.createSaleItem);
router.put('/sales/:id', verifyToken, catalogsController.updateSaleItem);
router.delete('/sales/:id', verifyToken, catalogsController.deleteSaleItem);
router.get('/types', verifyToken, catalogsController.getTypes);
router.post('/', verifyToken, catalogsController.create);
router.put('/:id', verifyToken, catalogsController.update);
router.delete('/:id', verifyToken, catalogsController.delete);

module.exports = router;
