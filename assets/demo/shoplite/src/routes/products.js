const router = require('express').Router();
router.get('/', (req, res) => res.json(require('../db').listProducts()));
module.exports = router;
