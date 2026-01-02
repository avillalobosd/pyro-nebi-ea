const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const { pool } = require('../config/db');

// Configure Multer
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, 'uploads/')
    },
    filename: function (req, file, cb) {
        cb(null, Date.now() + '-' + Math.round(Math.random() * 1E9) + path.extname(file.originalname))
    }
});

const upload = multer({ storage: storage });

// POST /evidence/upload
// Body: contract_id, type (completion/reschedule), comment, estatus_id (optional), 
//       new_date (optional), new_time (optional)
// Files: images
router.post('/upload', upload.array('images', 10), async (req, res) => {
    const connection = await pool.getConnection();
    try {
        await connection.beginTransaction();

        const { contract_id, type, comment, estatus_id, new_date, new_time, created_by } = req.body; // created_by = user_id
        const files = req.files || [];

        if (!contract_id || !type || !created_by) {
            throw new Error('Missing required fields');
        }

        // 1. Insert Evidence (Multiple files)
        // If files exist, insert one row per file
        if (files.length > 0) {
            for (const file of files) {
                const fileUrl = `/uploads/${file.filename}`;
                await connection.query(
                    'INSERT INTO contract_evidence (contract_id, user_id, type, file_url, comment) VALUES (?, ?, ?, ?, ?)',
                    [contract_id, created_by, type, fileUrl, comment]
                );
            }
        } else {
            // If no files (just comment), insert one row with null file_url?
            // Or requires at least one file? User requirement: "que el instalador pueda agregar más de un archivo".
            // Usually evidence requires at least one photo. But let's allow comment only if that was allowed before?
            // Previous code: `const fileUrl = file ? ... : null`. So it allowed no file.
            await connection.query(
                'INSERT INTO contract_evidence (contract_id, user_id, type, file_url, comment) VALUES (?, ?, ?, ?, ?)',
                [contract_id, created_by, type, null, comment]
            );
        }

        // 2. Update Contract Status
        if (estatus_id) {
            await connection.query(
                'UPDATE contracts SET estatus_id = ? WHERE id = ?',
                [estatus_id, contract_id]
            );
        }

        // 3. Reschedule logic
        if (new_date && type === 'reschedule') {
            await connection.query(
                'UPDATE contracts SET fecha_programacion = ?, hora_programacion = ? WHERE id = ?',
                [new_date, new_time, contract_id]
            );
        }

        // 4. Payment & Sales (Only on completion usually, but flexible)
        if (req.body.payment) {
            try {
                const payment = JSON.parse(req.body.payment); // { amount, method, notes }
                if (payment.amount > 0) {
                    await connection.query(
                        'INSERT INTO contract_payments (contract_id, amount, payment_method, notes) VALUES (?, ?, ?, ?)',
                        [contract_id, payment.amount, payment.method || 'Efectivo', payment.notes || '']
                    );
                }
            } catch (e) {
                console.error("Error parsing payment JSON", e);
            }
        }

        if (req.body.sales) {
            try {
                const sales = JSON.parse(req.body.sales); // Array of { id, quantity, price }
                if (Array.isArray(sales) && sales.length > 0) {
                    for (const item of sales) {
                        if (item.quantity > 0) {
                            await connection.query(
                                'INSERT INTO contract_sales (contract_id, catalog_item_id, quantity, unit_price) VALUES (?, ?, ?, ?)',
                                [contract_id, item.id, item.quantity, item.price]
                            );
                        }
                    }
                }
            } catch (e) {
                console.error("Error parsing sales JSON", e);
            }
        }

        await connection.commit();
        res.json({ message: 'Evidence uploaded and status updated' });

    } catch (error) {
        await connection.rollback();
        console.error(error);
        res.status(500).json({ message: 'Error uploading evidence' });
    } finally {
        connection.release();
    }
});

// GET /evidence/contract/:id
router.get('/contract/:id', async (req, res) => {
    try {
        const [rows] = await pool.query(
            `SELECT ce.*, u.full_name as user_name 
             FROM contract_evidence ce 
             JOIN users u ON ce.user_id = u.id 
             WHERE ce.contract_id = ? 
             ORDER BY ce.created_at DESC`,
            [req.params.id]
        );
        res.json(rows);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Error fetching evidence' });
    }
});

module.exports = router;
