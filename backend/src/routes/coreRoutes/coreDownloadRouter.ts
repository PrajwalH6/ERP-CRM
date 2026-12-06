const express = require('express');
const downloadPdf = require('@/handlers/downloadHandler/downloadPdf');
const router = express.Router();

router.get('/:directory/:file', downloadPdf);

module.exports = router;

export {};
