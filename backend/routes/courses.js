
const express = require('express');
const router = express.Router();
const { sql, poolPromise } = require('../db');

// =========================================================
// GET /api/courses
// =========================================================

router.get('/', async (req, res) => {
    try {
        const pool = await poolPromise;

        const result = await pool.request().query(`
            SELECT
                c.CourseID,
                c.CourseCode,
                c.CourseName,
                c.DepartmentID,
                c.LecturerID,
                c.Level,
                c.Semester,
                c.Credits,
                c.MaxStudents,
                c.Description,
                l.Title AS LecturerTitle,
                CONCAT(l.FirstName, ' ', l.LastName) AS LecturerName,
                COUNT(e.EnrolmentID) AS EnrolledCount
            FROM dbo.Courses c
            LEFT JOIN dbo.Lecturers l
                ON c.LecturerID = l.LecturerID
            LEFT JOIN dbo.Enrolments e
                ON c.CourseID = e.CourseID
                AND e.Status = 'Active'
            WHERE c.IsActive = 1
            GROUP BY
                c.CourseID,
                c.CourseCode,
                c.CourseName,
                c.DepartmentID,
                c.LecturerID,
                c.Level,
                c.Semester,
                c.Credits,
                c.MaxStudents,
                c.Description,
                l.Title,
                l.FirstName,
                l.LastName
            ORDER BY c.CourseID;
        `);

        res.json(result.recordset);

    } catch (error) {
        console.error('Get courses error:', error);

        res.status(500).json({
            success: false,
            error: 'Failed to retrieve courses',
            details: error.message
        });
    }
});

// =========================================================
// POST /api/courses
// =========================================================

router.post('/', async (req, res) => {
    const {
        courseCode,
        courseName,
        departmentId,
        lecturerId,
        credits,
        level,
        semester,
        maxStudents,
        description
    } = req.body;

    if (
        !courseCode ||
        !courseName ||
        !departmentId ||
        !lecturerId ||
        !credits ||
        !level ||
        !semester ||
        !maxStudents
    ) {
        return res.status(400).json({
            success: false,
            message: 'Please provide all required course fields.'
        });
    }

    try {
        const pool = await poolPromise;

        const duplicateCheck = await pool.request()
            .input('courseCode', sql.VarChar(50), courseCode.trim())
            .query(`
                SELECT CourseID
                FROM dbo.Courses
                WHERE CourseCode = @courseCode
            `);

        if (duplicateCheck.recordset.length > 0) {
            return res.status(409).json({
                success: false,
                message: 'A course with this course code already exists.'
            });
        }

        const departmentCheck = await pool.request()
            .input('departmentId', sql.Int, parseInt(departmentId))
            .query(`
                SELECT DepartmentID
                FROM dbo.Departments
                WHERE DepartmentID = @departmentId
            `);

        if (departmentCheck.recordset.length === 0) {
            return res.status(400).json({
                success: false,
                message: 'Selected department does not exist.'
            });
        }

        const lecturerCheck = await pool.request()
            .input('lecturerId', sql.Int, parseInt(lecturerId))
            .query(`
                SELECT LecturerID
                FROM dbo.Lecturers
                WHERE LecturerID = @lecturerId
            `);

        if (lecturerCheck.recordset.length === 0) {
            return res.status(400).json({
                success: false,
                message: 'Selected lecturer does not exist.'
            });
        }

        const creditsValue = parseInt(credits);
        const levelValue = parseInt(level);
        const semesterValue = parseInt(semester);
        const maxStudentsValue = parseInt(maxStudents);

        if (
            Number.isNaN(creditsValue) ||
            Number.isNaN(levelValue) ||
            Number.isNaN(semesterValue) ||
            Number.isNaN(maxStudentsValue)
        ) {
            return res.status(400).json({
                success: false,
                message: 'Credits, level, semester and maximum students must be numbers.'
            });
        }

        if (creditsValue < 1) {
            return res.status(400).json({
                success: false,
                message: 'Credits must be at least 1.'
            });
        }

        if (levelValue < 1) {
            return res.status(400).json({
                success: false,
                message: 'Level must be at least 1.'
            });
        }

        if (semesterValue !== 1 && semesterValue !== 2) {
            return res.status(400).json({
                success: false,
                message: 'Semester must be either 1 or 2.'
            });
        }

        if (maxStudentsValue < 1) {
            return res.status(400).json({
                success: false,
                message: 'Maximum students must be at least 1.'
            });
        }

        const result = await pool.request()
            .input('courseCode', sql.VarChar(50), courseCode.trim())
            .input('courseName', sql.NVarChar(200), courseName.trim())
            .input('departmentId', sql.Int, parseInt(departmentId))
            .input('lecturerId', sql.Int, parseInt(lecturerId))
            .input('credits', sql.TinyInt, creditsValue)
            .input('level', sql.TinyInt, levelValue)
            .input('semester', sql.TinyInt, semesterValue)
            .input('maxStudents', sql.Int, maxStudentsValue)
            .input(
                'description',
                sql.NVarChar(500),
                description ? description.trim() : null
            )
            .query(`
                INSERT INTO dbo.Courses
                (
                    CourseCode,
                    CourseName,
                    DepartmentID,
                    LecturerID,
                    Credits,
                    Level,
                    Semester,
                    MaxStudents,
                    Description,
                    IsActive
                )
                OUTPUT INSERTED.CourseID
                VALUES
                (
                    @courseCode,
                    @courseName,
                    @departmentId,
                    @lecturerId,
                    @credits,
                    @level,
                    @semester,
                    @maxStudents,
                    @description,
                    1
                )
            `);

        res.status(201).json({
            success: true,
            message: 'Course added successfully.',
            courseId: result.recordset[0].CourseID
        });

    } catch (error) {
        console.error('Add course error:', error);

        res.status(500).json({
            success: false,
            message: 'Failed to add course.',
            error: error.message
        });
    }
});

module.exports = router;
