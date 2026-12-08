const pool = require('../config/database');
const { HttpError } = require('../middleware/errorHandler');

const resources = {
    suppliers: ['name', 'email', 'phone', 'address'],
    'menu-items': ['name', 'description', 'price', 'stock', 'available'],
    ingredients: ['name', 'unit', 'stock', 'minimum_stock', 'supplier_id']
};

const resourceTables = {
    suppliers: 'suppliers',
    'menu-items': 'menu_items',
    ingredients: 'ingredients'
};

const findAll = async (resource) => {
    const table = resourceTables[resource];
    if (!table) {
        throw new HttpError(404, 'Recurso no encontrado');
    }
    const result = await pool.query(`SELECT * FROM ${table} ORDER BY id`);
    return result.rows;
};

const findById = async (resource, id) => {
    const table = resourceTables[resource];
    if (!table) {
        throw new HttpError(404, 'Recurso no encontrado');
    }
    const result = await pool.query(`SELECT * FROM ${table} WHERE id = $1`, [id]);
    return result.rows[0];
};

const create = async (resource, data) => {
    const fields = resources[resource];
    const table = resourceTables[resource];
    const values = fields.filter((field) => data[field] !== undefined);
    if (!table || values.length === 0) {
        throw new HttpError(400, 'No se proporcionaron datos válidos');
    }
    const placeholders = values.map((field, index) => `$${index + 1}`);
    const result = await pool.query(
        `INSERT INTO ${table} (${values.join(', ')}) VALUES (${placeholders.join(', ')}) RETURNING *`,
        values.map((field) => data[field])
    );
    return result.rows[0];
};

const update = async (resource, id, data) => {
    const fields = resources[resource];
    const table = resourceTables[resource];
    const values = fields.filter((field) => data[field] !== undefined);
    if (!table || values.length === 0) {
        throw new HttpError(400, 'No se proporcionaron campos válidos para actualizar');
    }
    const setters = values.map((field, index) => `${field} = $${index + 1}`);
    const result = await pool.query(
        `UPDATE ${table} SET ${setters.join(', ')} WHERE id = $${values.length + 1} RETURNING *`,
        [...values.map((field) => data[field]), id]
    );
    return result.rows[0];
};

const remove = async (resource, id) => {
    const table = resourceTables[resource];
    if (!table) {
        throw new HttpError(404, 'Recurso no encontrado');
    }
    const result = await pool.query(`DELETE FROM ${table} WHERE id = $1 RETURNING id`, [id]);
    return result.rowCount > 0;
};

const adjustIngredientStock = async (id, change, reason, userId) => {
    const client = await pool.connect();
    try {
        await client.query('BEGIN');
        const updated = await client.query(
            'UPDATE ingredients SET stock = stock + $1 WHERE id = $2 AND stock + $1 >= 0 RETURNING *',
            [change, id]
        );
        if (updated.rowCount === 0) {
            const existing = await client.query('SELECT id FROM ingredients WHERE id = $1', [id]);
            if (existing.rowCount === 0) {
                throw new HttpError(404, 'Insumo no encontrado');
            }
            throw new HttpError(400, 'El ajuste no puede dejar el stock por debajo de cero');
        }
        await client.query(
            'INSERT INTO inventory_movements (ingredient_id, user_id, quantity_change, reason) VALUES ($1, $2, $3, $4)',
            [id, userId, change, reason]
        );
        await client.query('COMMIT');
        return updated.rows[0];
    } catch (error) {
        await client.query('ROLLBACK');
        throw error;
    } finally {
        client.release();
    }
};

const listOrders = async ({ user, tableNumber, waiterId, status }) => {
    const conditions = [];
    const values = [];
    const addCondition = (clause, value) => {
        values.push(value);
        conditions.push(clause.replace('?', `$${values.length}`));
    };

    if (user.role === 'mesero') {
        addCondition('o.waiter_id = ?', user.id);
    } else if (waiterId) {
        addCondition('o.waiter_id = ?', waiterId);
    }
    if (tableNumber) {
        addCondition('o.table_number = ?', tableNumber);
    }
    if (status) {
        addCondition('o.status = ?', status);
    }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const result = await pool.query(
        `SELECT o.id, o.table_number, o.waiter_id, o.status, o.created_at, o.updated_at,
                u.full_name AS waiter_name,
                COALESCE(json_agg(json_build_object(
                    'menu_item_id', oi.menu_item_id,
                    'name', oi.item_name,
                    'quantity', oi.quantity,
                    'unit_price', oi.unit_price
                )) FILTER (WHERE oi.id IS NOT NULL), '[]') AS items
         FROM orders o
         JOIN users u ON u.id = o.waiter_id
         LEFT JOIN order_items oi ON oi.order_id = o.id
         ${where}
         GROUP BY o.id, u.full_name
         ORDER BY o.created_at DESC
         LIMIT 100`,
        values
    );
    return result.rows;
};

const findOrderById = async (id) => {
    const result = await pool.query(
        `SELECT o.id, o.table_number, o.waiter_id, o.status, o.created_at, o.updated_at,
                u.full_name AS waiter_name,
                COALESCE(json_agg(json_build_object(
                    'menu_item_id', oi.menu_item_id,
                    'name', oi.item_name,
                    'quantity', oi.quantity,
                    'unit_price', oi.unit_price
                )) FILTER (WHERE oi.id IS NOT NULL), '[]') AS items
         FROM orders o
         JOIN users u ON u.id = o.waiter_id
         LEFT JOIN order_items oi ON oi.order_id = o.id
         WHERE o.id = $1
         GROUP BY o.id, u.full_name`,
        [id]
    );
    return result.rows[0];
};

const createOrder = async ({ tableNumber, waiterId, items }) => {
    const client = await pool.connect();
    try {
        await client.query('BEGIN');
        const order = await client.query(
            'INSERT INTO orders (table_number, waiter_id) VALUES ($1, $2) RETURNING id',
            [tableNumber, waiterId]
        );

        for (const item of items) {
            const menuItem = await client.query(
                'SELECT id, name, price, stock, available FROM menu_items WHERE id = $1 FOR UPDATE',
                [item.menu_item_id]
            );
            if (menuItem.rowCount === 0) {
                throw new HttpError(404, `Platillo ${item.menu_item_id} no encontrado`);
            }
            const dish = menuItem.rows[0];
            if (!dish.available) {
                throw new HttpError(400, `El platillo "${dish.name}" no está disponible`);
            }
            if (dish.stock < item.quantity) {
                throw new HttpError(409, `Stock insuficiente para "${dish.name}"`);
            }
            await client.query(
                'INSERT INTO order_items (order_id, menu_item_id, item_name, quantity, unit_price) VALUES ($1, $2, $3, $4, $5)',
                [order.rows[0].id, dish.id, dish.name, item.quantity, dish.price]
            );
            await client.query('UPDATE menu_items SET stock = stock - $1 WHERE id = $2', [
                item.quantity,
                dish.id
            ]);
        }
        await client.query('COMMIT');
        return findOrderById(order.rows[0].id);
    } catch (error) {
        await client.query('ROLLBACK');
        throw error;
    } finally {
        client.release();
    }
};

const updateOrderStatus = async (id, status) => {
    const current = await pool.query('SELECT status FROM orders WHERE id = $1', [id]);
    if (current.rowCount === 0) {
        throw new HttpError(404, 'Comanda no encontrada');
    }

    const allowedTransitions = {
        pendiente: ['en_preparacion'],
        en_preparacion: ['entregado'],
        entregado: ['pagado'],
        pagado: []
    };
    if (!allowedTransitions[current.rows[0].status].includes(status)) {
        throw new HttpError(409, 'La transición de estado solicitada no está permitida');
    }

    const updated = await pool.query(
        'UPDATE orders SET status = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2 AND status = $3 RETURNING id',
        [status, id, current.rows[0].status]
    );
    if (updated.rowCount === 0) {
        throw new HttpError(409, 'La comanda cambió de estado; vuelve a consultar e intenta de nuevo');
    }
    return findOrderById(id);
};

module.exports = {
    findAll,
    findById,
    create,
    update,
    remove,
    adjustIngredientStock,
    listOrders,
    findOrderById,
    createOrder,
    updateOrderStatus
};
