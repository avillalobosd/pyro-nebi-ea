const { pool } = require('../config/db');

exports.getInteractions = async (req, res) => {
    const { status, user_id, date } = req.query;
    try {
        let query = `
            SELECT i.*, u.full_name as created_by_name 
            FROM crm_interactions i
            LEFT JOIN users u ON i.created_by = u.id
            WHERE 1=1
        `;
        const params = [];

        if (status) {
            query += ' AND i.status = ?';
            params.push(status);
        }
        if (date) {
            query += ' AND i.scheduled_date = ?';
            params.push(date);
        }

        query += ' ORDER BY i.created_at DESC';

        const [rows] = await pool.query(query, params);
        res.json(rows);
    } catch (err) {
        console.error(err);
        res.status(500).send('Server Error');
    }
};

exports.createInteraction = async (req, res) => {
    const { contract_id, client_name, phone_number, interaction_type, result, notes, scheduled_date, scheduled_time, status } = req.body;
    const created_by = req.user.id; // From auth middleware

    try {
        const [resultDb] = await pool.query(
            `INSERT INTO crm_interactions 
            (contract_id, client_name, phone_number, interaction_type, result, notes, scheduled_date, scheduled_time, status, created_by) 
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [contract_id, client_name, phone_number, interaction_type, result, notes, scheduled_date, scheduled_time, status || 'Completado', created_by]
        );
        res.json({ id: resultDb.insertId, message: 'Interaction logged' });
    } catch (err) {
        console.error(err);
        res.status(500).send('Server Error');
    }
};

exports.updateStatus = async (req, res) => {
    const { id } = req.params;
    const { status, result, notes } = req.body;
    try {
        await pool.query(
            'UPDATE crm_interactions SET status = ?, result = ?, notes = ? WHERE id = ?',
            [status, result, notes, id]
        );
        res.json({ message: 'Interaction updated' });
    } catch (err) {
        res.status(500).send('Server Error');
    }
};
