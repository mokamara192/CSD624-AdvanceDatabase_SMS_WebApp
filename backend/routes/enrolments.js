const express = require('express');
const router = express.Router();
const { sql, poolPromise } = require('../db');

// =========================================================
// POST /api/enrolments
// Enrol a student using the stored procedure
// =========================================================

router.post('/', async (req, res) => {
const {
studentNumber,
courseId,
academicYear,
semester
} = req.body;

try {
    const pool = await poolPromise;

    const result = await pool.request()
        .input('StudentNumber', sql.NVarChar, studentNumber)
        .input('CourseID', sql.Int, courseId)
        .input('AcademicYear', sql.Char, academicYear)
        .input('Semester', sql.TinyInt, semester)
        .query(`
            DECLARE @CourseCode VARCHAR(10);

            SELECT @CourseCode = CourseCode
            FROM Courses
            WHERE CourseID = @CourseID;

            EXEC usp_EnrolStudent
                @StudentNumber = @StudentNumber,
                @CourseCode = @CourseCode,
                @AcademicYear = @AcademicYear,
                @Semester = @Semester;
        `);

    res.status(201).json({
        message: 'Enrolled successfully',
        result: result.recordset[0]
    });

} catch (err) {
    console.error('Enrolment error:', err);

    res.status(400).json({
        error: err.message || 'Enrolment failed'
    });
}

});

// =========================================================
// GET /api/enrolments
// Recent enrolments for dashboard
// =========================================================

router.get('/', async (req, res) => {
try {
const limit = Math.min(
parseInt(req.query.limit) || 8,
50
);

    const order = req.query.order === 'asc' ? 'ASC' : 'DESC';

    const pool = await poolPromise;

    const result = await pool.request()
        .input('Limit', sql.Int, limit)
        .query(`
            SELECT TOP (@Limit)
                e.EnrolmentID,
                CONCAT(s.FirstName, ' ', s.LastName) AS StudentName,
                c.CourseCode,
                c.CourseName,
                e.EnrolmentDate,
                e.Status
            FROM Enrolments e
            JOIN Students s
                ON s.StudentID = e.StudentID
            JOIN Courses c
                ON c.CourseID = e.CourseID
            ORDER BY e.EnrolmentDate ${order}
        `);

    res.json(result.recordset);

} catch (err) {
    console.error('Get recent enrolments error:', err);

    res.status(500).json({
        error: 'Failed to retrieve enrolments',
        details: err.message
    });
}

});

// =========================================================
// GET /api/enrolments/by-department
// Dashboard enrolments by department
// =========================================================

router.get('/by-department', async (req, res) => {
try {
const pool = await poolPromise;

    const result = await pool.request().query(`
        SELECT
            d.DeptCode,
            COUNT(e.EnrolmentID) AS Count
        FROM Enrolments e
        JOIN Courses c
            ON c.CourseID = e.CourseID
        JOIN Departments d
            ON d.DepartmentID = c.DepartmentID
        WHERE e.Status = 'Active'
        GROUP BY d.DeptCode
        ORDER BY Count DESC
    `);

    res.json(result.recordset);

} catch (err) {
    console.error('Get enrolments by department error:', err);

    res.status(500).json({
        error: 'Failed to retrieve enrolments by department',
        details: err.message
    });
}

});

module.exports = router;
