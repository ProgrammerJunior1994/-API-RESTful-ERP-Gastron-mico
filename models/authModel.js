const pool = require('../config/database');

const findUserByUsername = async (username) => {
    const result = await pool.query(
        'SELECT id, full_name, username, password_hash, role FROM users WHERE username = $1',
        [username]
    );
    return result.rows[0];
};

const createUser = async ({ full_name, username, password_hash, role = 'mesero' }) => {
    const result = await pool.query(
        'INSERT INTO users (full_name, username, password_hash, role) VALUES ($1, $2, $3, $4) RETURNING id, full_name, username, role, created_at',
        [full_name, username, password_hash, role]
    );
    return result.rows[0];
};

const findAllUsers = async () => {
    const result = await pool.query(
        'SELECT id, full_name, username, role, created_at FROM users ORDER BY id'
    );
    return result.rows;
};

const updateUserRole = async (id, role) => {
    const result = await pool.query(
        'UPDATE users SET role = $1 WHERE id = $2 RETURNING id, full_name, username, role, created_at',
        [role, id]
    );
    return result.rows[0];
};

module.exports = { findUserByUsername, createUser, findAllUsers, updateUserRole };
