const { pool } = require('../config/db');

exports.getAll = async (req, res) => {
    const { status, date, search } = req.query;
    try {
        let query = `
            SELECT c.*, 
                m.name as municipio_name,
                e.name as estatus_name,
                u.full_name as created_by_name,
                con.id as contract_id,
                CASE WHEN con.id IS NOT NULL THEN 'Convertido' ELSE '' END as conversion_status
            FROM calls c
            LEFT JOIN catalogs m ON c.municipio_id = m.id
            LEFT JOIN catalogs e ON c.estatus_id = e.id
            LEFT JOIN users u ON c.created_by = u.id
            LEFT JOIN contracts con ON c.contract_id = con.id
            WHERE 1=1
        `;
        const params = [];

        if (status) {
            if (status === 'pending') {
                query += " AND e.name NOT IN ('Completado', 'Cancelado')";
            } else if (status === 'closed') {
                query += " AND e.name IN ('Completado', 'Cancelado')";
            }
        }

        if (date) {
            const today = new Date().toISOString().split('T')[0];
            if (date === 'today') query += ` AND c.fecha_programacion = '${today}'`;
            if (date === 'overdue') query += ` AND c.fecha_programacion < '${today}' AND e.name NOT IN ('Completado', 'Cancelado')`;
            if (date === 'future') query += ` AND c.fecha_programacion > '${today}'`;
        }

        if (search) {
            query += ` AND (c.nombre_completo LIKE ? OR c.telefono LIKE ?)`;
            params.push(`%${search}%`, `%${search}%`);
        }

        query += ' ORDER BY c.fecha_programacion ASC, c.hora_programacion ASC';

        const [rows] = await pool.query(query, params);
        res.json(rows);
    } catch (err) {
        console.error(err);
        res.status(500).send('Server Error');
    }
};

exports.getById = async (req, res) => {
    try {
        const [rows] = await pool.query('SELECT * FROM calls WHERE id = ?', [req.params.id]);
        if (rows.length === 0) return res.status(404).json({ message: 'Call not found' });
        res.json(rows[0]);
    } catch (err) {
        res.status(500).send('Server Error');
    }
};

exports.create = async (req, res) => {
    const data = req.body;
    const userId = req.user?.id;

    try {
        // Default status: Pendiente (1)
        const estatus_id = data.estatus_id || 1;

        // Handle extra_data
        let extra_data = data.extra_data;
        if (extra_data && typeof extra_data === 'object') {
            extra_data = JSON.stringify(extra_data);
        }

        const [result] = await pool.query(`
            INSERT INTO calls 
            (nombre_completo, telefono, celular, municipio_id, direccion, fecha_programacion, hora_programacion, estatus_id, extra_data, call_resolution, created_by)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `, [
            data.nombre_completo, data.telefono, data.celular, data.municipio_id, data.direccion,
            data.fecha_programacion, data.hora_programacion, estatus_id, extra_data, data.call_resolution, userId
        ]);

        res.status(201).json({ id: result.insertId, message: 'Call registered' });
    } catch (err) {
        console.error(err);
        res.status(500).send('Server Error');
    }
};

exports.update = async (req, res) => {
    const { id } = req.params;
    const data = req.body;
    const userId = req.user?.id;

    try {
        // Get previous status
        const [rows] = await pool.query('SELECT estatus_id FROM calls WHERE id = ?', [id]);
        if (rows.length === 0) return res.status(404).send('Call not found');
        const previousStatusId = rows[0].estatus_id;

        // Prepare update
        const cleanData = { ...data };
        delete cleanData.history_details; // Remove non-column
        if (cleanData.extra_data && typeof cleanData.extra_data === 'object') {
            cleanData.extra_data = JSON.stringify(cleanData.extra_data);
        }

        Object.keys(cleanData).forEach(key => {
            if (cleanData[key] === '') cleanData[key] = null;
        });

        await pool.query('UPDATE calls SET ? WHERE id = ?', [cleanData, id]);

        // History Log
        // If status changed OR history_details was provided (e.g. reschedule note without status change?)
        // User asked for "registro de llamadas reagendadas con los comentarios".
        // Usually reschedule keeps status 'Pendiente' but changes Date.
        // We should log if Date changed OR Status changed OR explicit details provided.
        // Let's log whenever history_details is provided.

        if (data.history_details || (data.estatus_id && data.estatus_id !== previousStatusId)) {
            await pool.query(`
                 INSERT INTO call_history (call_id, previous_status_id, new_status_id, changed_by_user_id, details)
                 VALUES (?, ?, ?, ?, ?)
             `, [id, previousStatusId, data.estatus_id || previousStatusId, userId, data.history_details || 'Update']);
        }

        res.json({ message: 'Call updated' });
    } catch (err) {
        console.error(err);
        res.status(500).send('Server Error');
    }
};

exports.getHistory = async (req, res) => {
    const { id } = req.params;
    try {
        const [rows] = await pool.query(`
            SELECT h.*, 
                   u.full_name as changed_by_name,
                   ps.name as previous_status_name,
                   ns.name as new_status_name
            FROM call_history h
            LEFT JOIN users u ON h.changed_by_user_id = u.id
            LEFT JOIN catalogs ps ON h.previous_status_id = ps.id
            LEFT JOIN catalogs ns ON h.new_status_id = ns.id
            WHERE h.call_id = ?
            ORDER BY h.created_at DESC
        `, [id]);
        res.json(rows);
    } catch (err) {
        console.error(err);
        res.status(500).send('Server Error');
    }
};
