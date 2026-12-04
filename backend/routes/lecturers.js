
const express = require('express');
const router = express.Router();
const { poolPromise } = require('../db');

console.log('LECTURERS ROUTER LOADED ✓');

// GET /api/lecturers
router.get('/', async (req, res) => {
    try {
        const pool = await poolPromise;

        const result = await pool.request().query(`
            SELECT
                LecturerID,
                Title,
                FirstName,
                LastName
            FROM dbo.Lecturers
            ORDER BY FirstName, LastName
        `);

        res.json({
            success: true,
            lecturers: result.recordset
        });

    } catch (error) {
        console.error('Get lecturers error:', error);

        res.status(500).json({
            success: false,
            message: 'Failed to retrieve lecturers',
            error: error.message
        });
    }
});

module.exports = router;
