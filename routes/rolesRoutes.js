const express = require('express');
const router = express.Router();

const { getRoles, updateRoles, deleteRoles, createRoles } = require('../controllers/rolesController');
const { authenticate, authorize } = require('../middleware/auth');

router.get('/roles', authenticate, authorize('admin'), getRoles);
router.put('/roles/:id', authenticate, authorize('admin'), updateRoles);
router.delete('/roles/:id', authenticate, authorize('admin'), deleteRoles);
router.post('/roles', authenticate, authorize('admin'), createRoles);

module.exports = router;