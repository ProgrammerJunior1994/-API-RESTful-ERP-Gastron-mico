const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const AuthModel = require('../models/authModel');
const { HttpError } = require('../middleware/errorHandler');

const publicUser = ({ id, full_name, username, role }) => ({ id, full_name, username, role });

const register = async (req, res) => {
    const password_hash = await bcrypt.hash(req.body.password, 12);
    const user = await AuthModel.createUser({
        full_name: req.body.full_name,
        username: req.body.username,
        password_hash
    });
    return res.status(201).json({ user });
};

const login = async (req, res) => {
    if (!process.env.JWT_SECRET) {
        throw new HttpError(500, 'JWT_SECRET no está configurado');
    }
    const user = await AuthModel.findUserByUsername(req.body.username);
    if (!user || !(await bcrypt.compare(req.body.password, user.password_hash))) {
        throw new HttpError(401, 'Usuario o contraseña incorrectos');
    }
    const token = jwt.sign(
        { id: user.id, username: user.username, role: user.role },
        process.env.JWT_SECRET,
        { algorithm: 'HS256', expiresIn: process.env.JWT_EXPIRES_IN || '8h' }
    );
    return res.status(200).json({ token, user: publicUser(user) });
};

const listUsers = async (req, res) => {
    return res.status(200).json(await AuthModel.findAllUsers());
};

const updateUserRole = async (req, res) => {
    const user = await AuthModel.updateUserRole(req.params.id, req.body.role);
    if (!user) {
        throw new HttpError(404, 'Usuario no encontrado');
    }
    return res.status(200).json({ user });
};

module.exports = { register, login, listUsers, updateUserRole };
