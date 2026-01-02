const { pool } = require('../config/db');

exports.getAll = async (req, res) => {
    const { instalador_id, type, estatus, vendido_por_id } = req.query;
    try {
        let query = `
            SELECT c.*, 
                   m.name as municipio_name, 
                   e.name as estatus_name,
                   cam.name as campana_name,
                   v.name as vendedor_name,
                   i.full_name as instalador_name
            FROM contracts c
            LEFT JOIN catalogs m ON c.municipio_id = m.id
            LEFT JOIN catalogs e ON c.estatus_id = e.id
            LEFT JOIN catalogs cam ON c.campana_id = cam.id
            LEFT JOIN catalogs v ON c.vendido_por_id = v.id
            LEFT JOIN users i ON c.instalador_prueba_id = i.id
            WHERE 1=1
        `;

        const params = [];
        if (instalador_id) {
            query += ' AND (c.instalador_prueba_id = ? OR c.instalador_cx_id = ?)';
            params.push(instalador_id, instalador_id);
        }

        if (vendido_por_id) {
            query += ' AND c.vendido_por_id = ?';
            params.push(vendido_por_id);
        }

        if (type) {
            query += ' AND c.type = ?';
            params.push(type);
        }

        // Handle estatus (allow multiple commaseparated or single?)
        // Simple distinct check for now, or match logic like 'Pendiente'
        // Ideally we pass filters like 'estatus=Pendiente' but we need ID or name join? 
        // We have c.estatus_id. If client sends name, we need join filter.
        // Let's assume we filter by Name via joins since we select e.name.
        if (estatus) {
            query += ' AND e.name LIKE ?';
            params.push(`%${estatus}%`);
        }

        query += ' ORDER BY c.created_at DESC';

        const [rows] = await pool.query(query, params);
        res.json(rows);
    } catch (err) {
        console.error(err);
        res.status(500).send('Server Error');
    }
};

exports.getById = async (req, res) => {
    const { id } = req.params;
    try {
        const [rows] = await pool.query(`
            SELECT c.*, 
                   m.name as municipio_name, 
                   e.name as estatus_name,
                   cam.name as campana_name,
                   v.name as vendedor_name,
                   i.full_name as instalador_name
            FROM contracts c
            LEFT JOIN catalogs m ON c.municipio_id = m.id
            LEFT JOIN catalogs e ON c.estatus_id = e.id
            LEFT JOIN catalogs cam ON c.campana_id = cam.id
            LEFT JOIN catalogs v ON c.vendido_por_id = v.id
            LEFT JOIN users i ON c.instalador_prueba_id = i.id
            WHERE c.id = ?
        `, [id]);
        if (rows.length === 0) return res.status(404).json({ message: 'Contract not found' });
        res.json(rows[0]);
    } catch (err) {
        res.status(500).send('Server Error');
    }
};

exports.create = async (req, res) => {
    const data = req.body;

    try {
        const [fields] = await pool.query('SELECT * FROM form_fields WHERE is_active = TRUE');
        const systemFields = fields.filter(f => f.is_system).map(f => f.name);

        const dbPayload = {};
        const extraData = {};

        // Explicitly handle special fields
        if (data.google_maps_link !== undefined) dbPayload.google_maps_link = data.google_maps_link;
        if (data.is_location_confirmed !== undefined) dbPayload.is_location_confirmed = data.is_location_confirmed;
        if (data.type !== undefined) dbPayload.type = data.type; // Allow type override

        // Default Status to 'Pendiente' (1) if not provided
        if (data.estatus_id === undefined && !dbPayload.estatus_id) {
            dbPayload.estatus_id = 1;
        } else if (data.estatus_id) {
            dbPayload.estatus_id = data.estatus_id;
        }

        for (const [key, value] of Object.entries(data)) {
            if (key === 'google_maps_link' || key === 'is_location_confirmed' || key === 'type') continue; // Handled above

            if (systemFields.includes(key)) {
                dbPayload[key] = value === '' ? null : value;
            } else {
                const fieldConfig = fields.find(f => f.name === key);
                if (fieldConfig && !fieldConfig.is_system) {
                    extraData[key] = value;
                }
            }
        }

        dbPayload.extra_data = JSON.stringify(extraData);

        const [result] = await pool.query('INSERT INTO contracts SET ?', dbPayload);
        const newContractId = result.insertId;

        // Link Call if applicable
        if (data.source_call_id) {
            // Update Call Status and Link
            await pool.query('UPDATE calls SET contract_id = ?, estatus_id = (SELECT id FROM catalogs WHERE name = \'Completado\' AND catalog_type_id = 1 LIMIT 1), call_resolution = ? WHERE id = ?',
                [newContractId, `Convertido a Contrato #${newContractId}`, data.source_call_id]
            );
            // Also log in call history?
            const userId = req.user?.id;
            await pool.query(`
                 INSERT INTO call_history (call_id, previous_status_id, new_status_id, changed_by_user_id, details)
                 VALUES (?, (SELECT estatus_id FROM calls WHERE id = ?), (SELECT id FROM catalogs WHERE name = 'Completado' LIMIT 1), ?, 'Convertido a Contrato')
             `, [data.source_call_id, data.source_call_id, userId]);
        }

        res.status(201).json({ id: newContractId, ...dbPayload, extra_data: extraData });
    } catch (err) {
        console.error(err);
        res.status(500).send(err.message);
    }
};

exports.delete = async (req, res) => {
    // ...
};

exports.getHistory = async (req, res) => {
    const { id } = req.params;
    try {
        // Fetch Status Changes
        const [statusChanges] = await pool.query(`
            SELECT 
                h.*,
                ps.name as previous_status_name,
                ns.name as new_status_name,
                u.full_name as changed_by_name
            FROM contract_history h
            LEFT JOIN catalogs ps ON h.previous_status_id = ps.id
            LEFT JOIN catalogs ns ON h.new_status_id = ns.id
            LEFT JOIN users u ON h.changed_by_user_id = u.id
            WHERE h.contract_id = ?
            ORDER BY h.created_at DESC
        `, [id]);

        // Fetch Evidence (Visits)
        const [evidence] = await pool.query(`
            SELECT 
                ce.*,
                u.full_name as uploader_name
            FROM contract_evidence ce
            LEFT JOIN users u ON ce.uploaded_by = u.id
            WHERE ce.contract_id = ?
            ORDER BY ce.created_at DESC
        `, [id]);

        // Merge and Sort
        const timeline = [
            ...statusChanges.map(i => ({ ...i, type: 'status_change', date: i.created_at })),
            ...evidence.map(i => ({ ...i, type: 'evidence', date: i.created_at }))
        ].sort((a, b) => new Date(b.date) - new Date(a.date));

        res.json(timeline);
    } catch (err) {
        console.error(err);
        res.status(500).send('Server Error');
    }
};

exports.update = async (req, res) => {
    const { id } = req.params;
    const data = req.body;
    const userId = req.user?.id; // Assuming auth middleware populates req.user

    // We need to know previous status to log change
    // Fetch current contract
    let currentContract = null;
    let previousStatusId = null;

    if (data.estatus_id) {
        try {
            const [rows] = await pool.query('SELECT estatus_id FROM contracts WHERE id = ?', [id]);
            if (rows.length > 0) {
                currentContract = rows[0];
                previousStatusId = currentContract.estatus_id;
            }
        } catch (e) { console.error("Error fetching current status", e); }
    }

    const cleanData = { ...data };
    // Remove fields that are not columns in the contracts table
    delete cleanData.history_details;

    Object.keys(cleanData).forEach(key => {
        if (cleanData[key] === '') cleanData[key] = null;
    });

    // Ensure extra_data is a string (JSON) if it's an object
    if (cleanData.extra_data && typeof cleanData.extra_data === 'object') {
        cleanData.extra_data = JSON.stringify(cleanData.extra_data);
    }

    try {
        await pool.query('UPDATE contracts SET ? WHERE id = ?', [cleanData, id]);

        // Log History if Status Changed
        if (data.estatus_id && previousStatusId !== data.estatus_id) {
            await pool.query(`
                INSERT INTO contract_history (contract_id, previous_status_id, new_status_id, changed_by_user_id, details)
                VALUES (?, ?, ?, ?, ?)
            `, [id, previousStatusId, data.estatus_id, userId || null, data.history_details || 'Status updated via app']);
        }

        res.json({ message: 'Contract updated' });
    } catch (err) {
        console.error(err);
        res.status(500).send('Server Error');
    }
};
