const express = require('express');
const { body, param, query } = require('express-validator');
const RestaurantController = require('../controllers/restaurantController');
const { authenticate, authorize } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');
const validate = require('../middleware/validate');

const router = express.Router();
const roles = ['admin', 'mesero', 'cocinero', 'cajero'];
const idParam = param('id').isInt({ min: 1 });
const resourceParam = param('resource').isIn(['suppliers', 'menu-items', 'ingredients']);

const supplierValidators = [
    body('name').trim().isLength({ min: 1, max: 120 }),
    body('email').optional({ values: 'null' }).isEmail().normalizeEmail(),
    body('phone').optional({ values: 'null' }).isString().isLength({ max: 40 }),
    body('address').optional({ values: 'null' }).isString().isLength({ max: 250 })
];
const supplierPatchValidators = [
    body('name').optional().trim().isLength({ min: 1, max: 120 }),
    body('email').optional({ values: 'null' }).isEmail().normalizeEmail(),
    body('phone').optional({ values: 'null' }).isString().isLength({ max: 40 }),
    body('address').optional({ values: 'null' }).isString().isLength({ max: 250 })
];
const menuValidators = [
    body('name').trim().isLength({ min: 1, max: 120 }),
    body('description').optional({ values: 'null' }).isString().isLength({ max: 1000 }),
    body('price').isFloat({ min: 0 }).toFloat(),
    body('stock').optional().isInt({ min: 0 }).toInt(),
    body('available').optional().isBoolean().toBoolean()
];
const menuPatchValidators = [
    body('name').optional().trim().isLength({ min: 1, max: 120 }),
    body('description').optional({ values: 'null' }).isString().isLength({ max: 1000 }),
    body('price').optional().isFloat({ min: 0 }).toFloat(),
    body('stock').optional().isInt({ min: 0 }).toInt(),
    body('available').optional().isBoolean().toBoolean()
];
const ingredientValidators = [
    body('name').trim().isLength({ min: 1, max: 120 }),
    body('unit').trim().isLength({ min: 1, max: 30 }),
    body('stock').isFloat({ min: 0 }).toFloat(),
    body('minimum_stock').optional().isFloat({ min: 0 }).toFloat(),
    body('supplier_id').optional({ values: 'null' }).isInt({ min: 1 }).toInt()
];
const ingredientPatchValidators = [
    body('name').optional().trim().isLength({ min: 1, max: 120 }),
    body('unit').optional().trim().isLength({ min: 1, max: 30 }),
    body('minimum_stock').optional().isFloat({ min: 0 }).toFloat(),
    body('supplier_id').optional({ values: 'null' }).isInt({ min: 1 }).toInt()
];
const ingredientUpdateValidators = [
    body('name').trim().isLength({ min: 1, max: 120 }),
    body('unit').trim().isLength({ min: 1, max: 30 }),
    body('minimum_stock').optional().isFloat({ min: 0 }).toFloat(),
    body('supplier_id').optional({ values: 'null' }).isInt({ min: 1 }).toInt()
];
const validatorsByResource = {
    suppliers: supplierValidators,
    'menu-items': menuValidators,
    ingredients: ingredientUpdateValidators
};
const createValidatorsByResource = {
    suppliers: supplierValidators,
    'menu-items': menuValidators,
    ingredients: ingredientValidators
};
const patchValidatorsByResource = {
    suppliers: supplierPatchValidators,
    'menu-items': menuPatchValidators,
    ingredients: ingredientPatchValidators
};
const allowedFieldsByResource = {
    suppliers: ['name', 'email', 'phone', 'address'],
    'menu-items': ['name', 'description', 'price', 'stock', 'available'],
    ingredients: ['name', 'unit', 'stock', 'minimum_stock', 'supplier_id']
};
const allowedUpdateFieldsByResource = {
    suppliers: ['name', 'email', 'phone', 'address'],
    'menu-items': ['name', 'description', 'price', 'stock', 'available'],
    ingredients: ['name', 'unit', 'minimum_stock', 'supplier_id']
};
const rejectUnknownFields = (fieldsByResource) => (req, res, next) => {
    const allowedFields = fieldsByResource[req.params.resource];
    const unknownFields = Object.keys(req.body || {}).filter((field) => !allowedFields.includes(field));
    if (unknownFields.length > 0) {
        return res.status(400).json({ error: `Campos no permitidos: ${unknownFields.join(', ')}` });
    }
    return next();
};
const validateResource = (fieldsByResource) => async (req, res, next) => {
    await Promise.all(fieldsByResource[req.params.resource].map((validator) => validator.run(req)));
    return next();
};
const ensureResource = (req, res, next) => {
    if (!allowedFieldsByResource[req.params.resource]) {
        return next('route');
    }
    return next();
};
const authorizeResourceRead = (req, res, next) => {
    const permissions = {
        suppliers: ['admin', 'cajero'],
        'menu-items': roles,
        ingredients: ['admin', 'cocinero', 'cajero']
    };
    return authorize(...permissions[req.params.resource])(req, res, next);
};

router.get('/orders', authenticate, query('table_number').optional().isInt({ min: 1 }), query('waiter_id').optional().isInt({ min: 1 }), query('status').optional().isIn(['pendiente', 'en_preparacion', 'entregado', 'pagado']), validate, asyncHandler(RestaurantController.listOrders));
router.get('/orders/:id', authenticate, idParam, validate, asyncHandler(RestaurantController.getOrderById));
router.post(
    '/orders',
    authenticate,
    authorize('admin', 'mesero'),
    body('table_number').isInt({ min: 1 }).toInt(),
    body('items').isArray({ min: 1, max: 30 }),
    body('items.*.menu_item_id').isInt({ min: 1 }).toInt(),
    body('items.*.quantity').isInt({ min: 1, max: 100 }).toInt(),
    validate,
    asyncHandler(RestaurantController.createOrder)
);
router.patch(
    '/orders/:id/status',
    authenticate,
    authorize('admin', 'cocinero', 'cajero'),
    idParam,
    body('status').isIn(['en_preparacion', 'entregado', 'pagado']),
    validate,
    asyncHandler(RestaurantController.updateOrderStatus)
);

router.get(
    '/:resource',
    ensureResource,
    authenticate,
    resourceParam,
    authorizeResourceRead,
    validate,
    asyncHandler(RestaurantController.list)
);
router.get(
    '/:resource/:id',
    ensureResource,
    authenticate,
    resourceParam,
    idParam,
    authorizeResourceRead,
    validate,
    asyncHandler(RestaurantController.getById)
);
router.post(
    '/:resource',
    ensureResource,
    authenticate,
    resourceParam,
    authorize('admin'),
    rejectUnknownFields(allowedFieldsByResource),
    validateResource(createValidatorsByResource),
    validate,
    asyncHandler(RestaurantController.create)
);
router.put(
    '/:resource/:id',
    ensureResource,
    authenticate,
    resourceParam,
    idParam,
    authorize('admin'),
    rejectUnknownFields(allowedUpdateFieldsByResource),
    validateResource(validatorsByResource),
    validate,
    asyncHandler(RestaurantController.update)
);
router.patch(
    '/:resource/:id',
    ensureResource,
    authenticate,
    resourceParam,
    idParam,
    authorize('admin'),
    rejectUnknownFields(allowedUpdateFieldsByResource),
    validateResource(patchValidatorsByResource),
    validate,
    asyncHandler(RestaurantController.update)
);
router.delete(
    '/:resource/:id',
    ensureResource,
    authenticate,
    resourceParam,
    idParam,
    authorize('admin'),
    validate,
    asyncHandler(RestaurantController.remove)
);
router.post(
    '/ingredients/:id/adjust-stock',
    authenticate,
    idParam,
    authorize('admin', 'cocinero'),
    body('change').isFloat({ min: -1000000, max: 1000000 }).toFloat().custom((value) => value !== 0),
    body('reason').trim().isLength({ min: 3, max: 250 }),
    validate,
    asyncHandler(RestaurantController.adjustIngredientStock)
);

module.exports = router;
