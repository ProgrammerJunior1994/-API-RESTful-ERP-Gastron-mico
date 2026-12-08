const express = require('express');
const router = express.Router();

const { getClients, updateClient, deleteClient, createClient } = require('../controllers/clientController');
const { authenticate, authorize } = require('../middleware/auth');

router.get('/clients', authenticate, authorize('admin'), getClients);
router.put('/clients/:id', authenticate, authorize('admin'), updateClient);
router.delete('/clients/:id', authenticate, authorize('admin'), deleteClient);
router.post('/clients', authenticate, authorize('admin'), createClient);

module.exports = router;