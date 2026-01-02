const { pool } = require('../config/db');

exports.getTypes = async (req, res) => {
    try {
        const [rows] = await pool.query('SELECT * FROM catalog_types');
        res.json(rows);
    } catch (err) {
        res.status(500).send('Server Error');
    }
};

exports.createType = async (req, res) => {
    const { name } = req.body;
    try {
        const [result] = await pool.query('INSERT INTO catalog_types (name) VALUES (?)', [name]);
        res.json({ id: result.insertId, name });
    } catch (err) {
        console.error(err);
        res.status(500).send('Server Error');
    }
};

exports.getSalesCatalog = async (req, res) => {
    try {
        const { all } = req.query;
        let query = 'SELECT * FROM sales_catalog';
        const params = [];

        if (all !== 'true') {
            query += ' WHERE active = TRUE';
        }

        query += ' ORDER BY active DESC, name ASC';

        const [rows] = await pool.query(query, params);
        res.json(rows);
    } catch (err) {
        res.status(500).send('Server Error');
    }
};

exports.createSaleItem = async (req, res) => {
    const { name, price } = req.body;
    try {
        const [result] = await pool.query(
            'INSERT INTO sales_catalog (name, price) VALUES (?, ?)',
            [name, price]
        );
        res.json({ id: result.insertId, name, price, active: 1 });
    } catch (err) {
        console.error(err);
        res.status(500).send('Server Error');
    }
};

exports.updateSaleItem = async (req, res) => {
    const { id } = req.params;
    const { name, price, active } = req.body;
    let query = 'UPDATE sales_catalog SET ';
    const params = [];

    if (name !== undefined) { query += 'name = ?, '; params.push(name); }
    if (price !== undefined) { query += 'price = ?, '; params.push(price); }
    if (active !== undefined) { query += 'active = ?, '; params.push(active); }

    query = query.slice(0, -2); // Remove trailing comma
    query += ' WHERE id = ?';
    params.push(id);

    try {
        await pool.query(query, params);
        res.json({ message: 'Item updated' });
    } catch (err) {
        console.error(err);
        res.status(500).send('Server Error');
    }
};

exports.deleteSaleItem = async (req, res) => {
    const { id } = req.params;
    try {
        await pool.query('DELETE FROM sales_catalog WHERE id = ?', [id]);
        res.json({ message: 'Item deleted' });
    } catch (err) {
        console.error(err);
        res.status(500).send('Server Error');
    }
};

exports.getAll = async (req, res) => {
    const { type } = req.query;
    try {
        let query = 'SELECT * FROM catalogs';
        const params = [];
        if (type) {
            query += ' WHERE catalog_type_id = ?';
            params.push(type);
        }
        const [rows] = await pool.query(query, params);
        res.json(rows);
    } catch (err) {
        res.status(500).send('Server Error');
    }
};

exports.create = async (req, res) => {
    const { catalog_type_id, name, description } = req.body;
    try {
        const [result] = await pool.query(
            'INSERT INTO catalogs (catalog_type_id, name, description) VALUES (?, ?, ?)',
            [catalog_type_id, name, description]
        );
        res.json({ id: result.insertId, catalog_type_id, name, description });
    } catch (err) {
        res.status(500).send('Server Error');
    }
};

exports.update = async (req, res) => {
    const { id } = req.params;
    const updates = req.body;
    const allowed = ['name', 'description', 'active', 'catalog_type_id'];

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

    values.push(id);

    try {
        await pool.query(
            `UPDATE catalogs SET ${fieldsToUpdate.join(', ')} WHERE id = ?`,
            values
        );
        res.json({ message: 'Catalog updated' });
    } catch (err) {
        console.error(err);
        res.status(500).send('Server Error');
    }
};

exports.delete = async (req, res) => {
    const { id } = req.params;
    try {
        await pool.query('DELETE FROM catalogs WHERE id = ?', [id]);
        res.json({ message: 'Catalog deleted' });
    } catch (err) {
        res.status(500).send('Server Error');
    }
};
