const express = require('express');
const { body, param } = require('express-validator');
const AuthController = require('../controllers/authController');
const { authenticate, authorize } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');
const validate = require('../middleware/validate');

const router = express.Router();
const roles = ['admin', 'mesero', 'cocinero', 'cajero'];

router.post(
    '/register',
    body('full_name').trim().isLength({ min: 2, max: 120 }),
    body('username').trim().isLength({ min: 3, max: 50 }).matches(/^[a-zA-Z0-9_.-]+$/),
    body('password').isString().isLength({ min: 8, max: 72 }).isByteLength({ max: 72 }),
    validate,
    asyncHandler(AuthController.register)
);
router.post(
    '/login',
    body('username').trim().notEmpty(),
    body('password').isString().notEmpty(),
    validate,
    asyncHandler(AuthController.login)
);
router.get('/users', authenticate, authorize('admin'), asyncHandler(AuthController.listUsers));
router.patch(
    '/users/:id/role',
    authenticate,
    authorize('admin'),
    param('id').isInt({ min: 1 }),
    body('role').isIn(roles),
    validate,
    asyncHandler(AuthController.updateUserRole)
);

module.exports = router;
