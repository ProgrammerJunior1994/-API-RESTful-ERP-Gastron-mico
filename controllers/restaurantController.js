const RestaurantModel = require('../models/restaurantModel');
const { HttpError } = require('../middleware/errorHandler');

const list = async (req, res) => {
    return res.status(200).json(await RestaurantModel.findAll(req.params.resource));
};

const getById = async (req, res) => {
    const record = await RestaurantModel.findById(req.params.resource, req.params.id);
    if (!record) {
        throw new HttpError(404, 'Registro no encontrado');
    }
    return res.status(200).json(record);
};

const create = async (req, res) => {
    return res.status(201).json(await RestaurantModel.create(req.params.resource, req.body));
};

const update = async (req, res) => {
    const record = await RestaurantModel.update(req.params.resource, req.params.id, req.body);
    if (!record) {
        throw new HttpError(404, 'Registro no encontrado');
    }
    return res.status(200).json(record);
};

const remove = async (req, res) => {
    const removed = await RestaurantModel.remove(req.params.resource, req.params.id);
    if (!removed) {
        throw new HttpError(404, 'Registro no encontrado');
    }
    return res.status(204).send();
};

const adjustIngredientStock = async (req, res) => {
    const ingredient = await RestaurantModel.adjustIngredientStock(
        req.params.id,
        req.body.change,
        req.body.reason,
        req.user.id
    );
    return res.status(200).json(ingredient);
};

const listOrders = async (req, res) => {
    if (req.query.waiter_id && req.user.role !== 'admin') {
        throw new HttpError(403, 'Solo un administrador puede filtrar comandas por mesero');
    }
    return res.status(200).json(await RestaurantModel.listOrders({
        user: req.user,
        tableNumber: req.query.table_number,
        waiterId: req.query.waiter_id,
        status: req.query.status
    }));
};

const getOrderById = async (req, res) => {
    const order = await RestaurantModel.findOrderById(req.params.id);
    if (!order) {
        throw new HttpError(404, 'Comanda no encontrada');
    }
    if (req.user.role === 'mesero' && Number(order.waiter_id) !== Number(req.user.id)) {
        throw new HttpError(403, 'Solo puedes consultar tus propias comandas');
    }
    return res.status(200).json(order);
};

const createOrder = async (req, res) => {
    const order = await RestaurantModel.createOrder({
        tableNumber: req.body.table_number,
        waiterId: req.user.id,
        items: req.body.items
    });
    return res.status(201).json(order);
};

const updateOrderStatus = async (req, res) => {
    const { role } = req.user;
    const { status } = req.body;
    const allowedRolesByStatus = {
        en_preparacion: ['admin', 'cocinero'],
        entregado: ['admin', 'cocinero'],
        pagado: ['admin', 'cajero']
    };
    if (!allowedRolesByStatus[status].includes(role)) {
        throw new HttpError(403, 'Tu rol no puede asignar ese estado a una comanda');
    }
    return res.status(200).json(
        await RestaurantModel.updateOrderStatus(req.params.id, status)
    );
};

module.exports = {
    list,
    getById,
    create,
    update,
    remove,
    adjustIngredientStock,
    listOrders,
    getOrderById,
    createOrder,
    updateOrderStatus
};
