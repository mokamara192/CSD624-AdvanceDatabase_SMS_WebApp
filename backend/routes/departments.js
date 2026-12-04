const express = require('express');
const router = express.Router();
const { poolPromise } = require('../db');


// GET /api/departments
router.get('/', async (req, res) => {

    try {
        const pool = await poolPromise;

        const result = await pool.request().query(`
            SELECT
                DepartmentID,
                DeptCode,
                DeptName
            FROM Departments
            ORDER BY DeptName
        `);

        res.json(result.recordset);

    } catch (err) {

        console.error('Get departments error:', err);

        res.status(500).json({
            error: 'Failed to retrieve departments',
            details: err.message
        });
    }
});


module.exports = router;