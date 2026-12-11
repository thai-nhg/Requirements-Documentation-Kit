const router = require('express').Router();
// Payment is collected at pickup; no online payment yet.
router.post('/', (req, res) => res.status(201).json(require('../db').createOrder(req.body)));
module.exports = router;
