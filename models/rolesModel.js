const pool = require('../config/database');

const RolesModel = {
    // Obtener todos los roles
    findAll: async () => {
        const result = await pool.query('SELECT * FROM roles');
        return result.rows;
    },

    // Buscar un solo registro por ID
    findById: async (id) => {
        const result = await pool.query('SELECT * FROM roles WHERE id = $1', [id]);
        return result.rows[0];
    },

    // Crear un nuevo rol
    create: async (data) => {
        const { name, description } = data;
        const result = await pool.query(
            'INSERT INTO roles (name, description) VALUES ($1, $2) RETURNING *',
            [name, description]
        );
        return result.rows[0];
    },

    // Actualización completa (PUT)
    update: async (id, data) => {
        const { name, description} = data;
        const result = await pool.query(
            'UPDATE roles SET name = $1, description = $2 WHERE id = $3 RETURNING *',
            [name, description, id]
        );
        return result;
    },

    // Eliminar role por ID
    delete: async (id) => {
        const result = await pool.query('DELETE FROM roles WHERE id = $1', [id]);
        return result;
    }
};

module.exports = RolesModel;