const { pool } = require('../config/db');

exports.getStructure = async (req, res) => {
    try {
        // Fetch Sections
        // Fetch Sections (All for builder, active only for user? Let's keep simpler logic for now)
        // Ideally we pass a query param ?all=true
        const showAll = req.query.all === 'true';

        let sectionsQuery = 'SELECT * FROM form_sections ORDER BY ordering ASC';
        let fieldsQuery = 'SELECT * FROM form_fields ORDER BY ordering ASC';

        if (!showAll) {
            sectionsQuery = 'SELECT * FROM form_sections WHERE is_active = TRUE ORDER BY ordering ASC';
            fieldsQuery = 'SELECT * FROM form_fields WHERE is_active = TRUE ORDER BY ordering ASC';
        }

        const [sections] = await pool.query(sectionsQuery);
        const [fields] = await pool.query(fieldsQuery);

        const structure = sections.map(section => {
            return {
                ...section,
                fields: fields.filter(f => f.section_id === section.id)
            };
        });

        res.json(structure);
    } catch (err) {
        console.error(err);
        res.status(500).send('Server Error');
    }
};

exports.createSection = async (req, res) => {
    const { name, ordering } = req.body;
    try {
        const [result] = await pool.query('INSERT INTO form_sections (name, ordering) VALUES (?, ?)', [name, ordering]);
        res.status(201).json({ id: result.insertId, name, ordering });
    } catch (err) {
        res.status(500).send(err.message);
    }
};

exports.updateSection = async (req, res) => {
    const { id } = req.params;
    const { name, ordering, is_active } = req.body;
    try {
        await pool.query('UPDATE form_sections SET name = ?, ordering = ?, is_active = ? WHERE id = ?', [name, ordering, is_active, id]);
        res.json({ message: 'Section updated' });
    } catch (err) {
        res.status(500).send(err.message);
    }
};

exports.createField = async (req, res) => {
    const { section_id, label, name, type, required, ordering, catalog_type_id, is_system } = req.body;
    try {
        const [result] = await pool.query(
            'INSERT INTO form_fields (section_id, label, name, type, required, ordering, catalog_type_id, is_system, show_in_call) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
            [section_id, label, name, type, required, ordering, catalog_type_id, is_system || false, req.body.show_in_call || false]
        );
        res.status(201).json({ id: result.insertId, ...req.body });
    } catch (err) {
        res.status(500).send(err.message);
    }
};

exports.updateField = async (req, res) => {
    const { id } = req.params;
    const updates = req.body;
    const allowed = ['label', 'type', 'required', 'is_active', 'ordering', 'catalog_type_id', 'show_in_call'];

    const fieldsToUpdate = [];
    const values = [];

    for (const key of allowed) {
        if (updates[key] !== undefined) {
            fieldsToUpdate.push(`${key} = ?`);
            values.push(updates[key]);
        }
    }

    if (fieldsToUpdate.length === 0) {
        return res.json({ message: 'No changes detected' });
    }

    // Add ID for WHERE clause
    values.push(id);

    try {
        await pool.query(
            `UPDATE form_fields SET ${fieldsToUpdate.join(', ')} WHERE id = ?`,
            values
        );
        res.json({ message: 'Field updated' });
    } catch (err) {
        res.status(500).send(err.message);
    }
};
exports.deleteField = async (req, res) => {
    const { id } = req.params;
    try {
        // 1. Check if field exists and get its name
        const [fields] = await pool.query('SELECT * FROM form_fields WHERE id = ?', [id]);
        if (fields.length === 0) return res.status(404).json({ message: 'Field not found' });

        const field = fields[0];

        // 2. Prevent deleting system fields
        if (field.is_system) {
            return res.status(400).json({ message: 'Cannot delete system fields' });
        }

        // 3. Check if any contract uses this field in extra_data
        // We look for the field.name as a key in the JSON object
        const [contracts] = await pool.query(
            "SELECT id FROM contracts WHERE extra_data IS NOT NULL AND JSON_CONTAINS_PATH(extra_data, 'one', ?)",
            [`$.${field.name}`]
        );

        if (contracts.length > 0) {
            return res.status(400).json({
                message: `Cannot delete field. It is used in ${contracts.length} contracts. Deactivate it instead.`
            });
        }

        // 4. Safe to delete
        await pool.query('DELETE FROM form_fields WHERE id = ?', [id]);
        res.json({ message: 'Field deleted successfully' });

    } catch (err) {
        console.error(err);
        res.status(500).send('Server Error');
    }
};
