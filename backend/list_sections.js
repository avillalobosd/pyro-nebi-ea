const { pool } = require('./src/config/db');

const list = async () => {
    try {
        const [sections] = await pool.query("SELECT * FROM form_sections");
        console.log('Sections:', sections);

        const [fields] = await pool.query("SELECT * FROM form_fields");
        // console.log('Fields:', fields);
    } catch (e) {
        console.error(e);
    } finally {
        pool.end();
    }
};
list();
