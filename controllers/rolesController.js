const RolesModel = require('../models/rolesModel');


// Utilidad simple para logs formateados según estándares
const logAction = (type, message) => {
    const timestamp = new Date().toISOString();
    console.log(`[${timestamp}] [${type}] ${message}`);
};
const getRoles = async (req, res) => {
    try {
        const clients = await RolesModel.findAll();
        logAction('INFO', `Consulta realizada: ${clients.length} roles recuperados.`);
        res.json(clients);
    } catch (error) {
        logAction('ERROR', `Error al consultar todos los roles: ${error.message}`);
        res.status(500).json({ error: 'Error del servidor' });
    }
};

// Obtener rol por ID
const getRolesById = async (req, res) => {
    try {
        const { id } = req.params;
        const client = await RolesModel.findById(id);

        if (!client) {
            logAction('WARN', `Rol no encontrado con ID: ${id}`);
            return res.status(404).json({ error: 'Rol no encontrado' });
        }

        logAction('SUCCESS', `Rol recuperado con éxito (ID: ${id})`);
        res.status(200).json(client);
    } catch (error) {
        logAction('ERROR', `Error al obtener rol por ID ${req.params.id}:${error.message}`);
        res.status(500).json({ error: 'Error del servidor' });
    }
};

// Obtener rol por Username
const getRolesByUsername = async (req, res) => {
    try {
        const { username } = req.params;
        const client = await RolesModel.findByUsername(username);

        if (!client) {
            logAction('WARN', `Rol no encontrado con Username: ${username}`);
            return res.status(404).json({ error: 'Rol no encontrado' });
        }

        logAction('SUCCESS', `Rol recuperado con éxito (Username: ${username})`);
        res.status(200).json(client);
    } catch (error) {
        logAction('ERROR', `Error al obtener rol por Username ${req.params.username}:${error.message}`);
        res.status(500).json({ error: 'Error del servidor' });
    }
};

const createRoles = async (req, res) => {
    try {
        const newClient = await RolesModel.create(req.body);
        logAction('SUCCESS', `Nuevo rol registrado con ID: ${newClient.id}`);
        res.status(201).json(newClient);
    } catch (error) {
        logAction('ERROR', `Error al crear rol: ${error.message}`);
        res.status(500).json({ error: 'Error del servidor' });
    }
};

const updateRoles = async (req, res) => {
    try {
        const { id } = req.params;
        const result = await RolesModel.update(id, req.body);

        if (result.rowCount === 0) {
            logAction('WARN', `Intento de actualización PUT fallido (ID inexistente: ${id})`);
            return res.status(404).json({ error: 'Registro no encontrado' });
        }

        logAction('SUCCESS', `Rol actualizado completamente (PUT - ID: ${id})`);
        res.status(200).json(result.rows[0]);
    } catch (error) {
        logAction('ERROR', `Error al actualizar (PUT) rol ${req.params.id}:${error.message}`);
        res.status(500).json({ error: 'Error del servidor' });
    }
};

// Actualización parcial (PATCH)
const updateRolesPartial = async (req, res) => {
    try {
        const { id } = req.params;
        const result = await ClientModel.updatePartial(id, req.body);

        // Validación si no envió nada o envió campos no permitidos
        if (result.empty) {
            logAction('WARN', `Intento de PATCH en ID ${id} sin campos válidos en el body.`);
            return res.status(400).json({ error: 'No se enviaron campos válidos para actualizar' });
        }

        if (result.rowCount === 0) {
            logAction('WARN', `Intento de actualización PATCH fallido (ID inexistente: ${id})`);
            return res.status(404).json({ error: 'Registro no encontrado' });
        }

        logAction('SUCCESS', `Campos actualizados parcialmente (PATCH - ID: ${id})`);
        res.status(200).json(result.rows[0]);
    } catch (error) {
        logAction('ERROR', `Error al actualizar (PATCH) cliente ${req.params.id}:${error.message}`);
        res.status(500).json({ error: 'Error del servidor' });
    }
};

const deleteRoles = async (req, res) => {
    try {
        const { id } = req.params;
        const result = await RolesModel.delete(id);

        if (result.rowCount === 0) {
            logAction('WARN', `Intento de eliminación fallido (ID inexistente: ${id})`);
            return res.status(404).json({ error: 'Registro no encontrado' });
        }

        logAction('SUCCESS', `Rol eliminado correctamente de la BD (ID: ${id})`);
        res.status(204).send();
    } catch (error) {
        logAction('ERROR', `Error al eliminar rol ${req.params.id}:${error.message}`);
        res.status(500).json({ error: 'Error del servidor' });
    }
};

module.exports = {
    getRoles,
    getRolesById,
    getRolesByUsername,
    createRoles,
    updateRoles,
    updateRolesPartial,
    deleteRoles
};