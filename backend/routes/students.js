const express = require('express');
const router = express.Router();
const { sql, poolPromise } = require('../db');


// ============================================================
// GET /api/students/stats — Dashboard KPI totals
// ============================================================
router.get('/stats', async (req, res) => {
    try {
        const pool = await poolPromise;

        const result = await pool.request().query(`
            SELECT
                (SELECT COUNT(*)
                 FROM Students
                 WHERE Status = 'Active') AS totalStudents,

                (SELECT COUNT(*)
                 FROM Courses
                 WHERE IsActive = 1) AS activeCourses,

                (SELECT COUNT(*)
                 FROM Enrolments
                 WHERE Status = 'Active') AS totalEnrolments,

                (
                    SELECT COUNT(*)
                    FROM (
                        SELECT e.StudentID
                        FROM Enrolments e
                        JOIN Grades g
                            ON g.EnrolmentID = e.EnrolmentID
                        JOIN Assessments a
                            ON a.AssessmentID = g.AssessmentID
                        WHERE e.Status = 'Active'
                        GROUP BY e.StudentID
                        HAVING
                            SUM(g.MarksObtained * a.Weighting / 100.0)
                            / NULLIF(SUM(a.Weighting / 100.0), 0) < 50
                    ) AS AtRiskStudents
                ) AS atRiskCount
        `);

        res.json(result.recordset[0]);

    } catch (err) {
        res.status(500).json({
            error: err.message
        });
    }
});


// ============================================================
// GET /api/students — paginated, filtered student list
// ============================================================
router.get('/', async (req, res) => {

    const {
        page = 1,
        limit = 15,
        search = '',
        departmentId,
        level,
        status
    } = req.query;

    const pageNumber = parseInt(page);
    const limitNumber = parseInt(limit);
    const offset = (pageNumber - 1) * limitNumber;

    try {
        const pool = await poolPromise;
        const request = pool.request();

        request.input('offset', sql.Int, offset);
        request.input('limit', sql.Int, limitNumber);
        request.input('search', sql.NVarChar, `%${search}%`);

        let where = `WHERE 1=1
            AND (
                s.FirstName LIKE @search
                OR s.LastName LIKE @search
                OR s.StudentNumber LIKE @search
                OR s.Email LIKE @search
            )`;

        // Department filter
        if (departmentId) {
            request.input(
                'deptId',
                sql.Int,
                parseInt(departmentId)
            );

            where += ' AND s.DepartmentID = @deptId';
        }

        // Programme level filter
        if (level) {
            request.input(
                'level',
                sql.NVarChar,
                level
            );

            where += ' AND s.ProgrammeLevel = @level';
        }

        // Status filter
        if (status) {
            request.input(
                'status',
                sql.NVarChar,
                status
            );

            where += ' AND s.Status = @status';
        }

        const result = await request.query(`
            SELECT
                s.StudentID,
                s.StudentNumber,
                s.FirstName,
                s.LastName,
                s.Email,
                s.ProgrammeLevel,
                s.Status,
                d.DeptCode
            FROM Students s
            JOIN Departments d
                ON d.DepartmentID = s.DepartmentID
            ${where}
            ORDER BY s.LastName, s.FirstName
            OFFSET @offset ROWS
            FETCH NEXT @limit ROWS ONLY;

            SELECT COUNT(*) AS total
            FROM Students s
            ${where};
        `);

        const total = result.recordsets[1][0].total;

        res.json({
            students: result.recordsets[0],
            total: total,
            page: pageNumber,
            pages: Math.ceil(total / limitNumber)
        });

    } catch (err) {
        res.status(500).json({
            error: err.message
        });
    }
});


// ============================================================
// GET /api/students/:id — get single student
// ============================================================
router.get('/:id', async (req, res) => {

    try {
        const pool = await poolPromise;

        const result = await pool.request()
            .input(
                'id',
                sql.Int,
                parseInt(req.params.id)
            )
            .query(`
                SELECT *
                FROM Students
                WHERE StudentID = @id
            `);

        if (!result.recordset.length) {
            return res.status(404).json({
                error: 'Student not found'
            });
        }

        res.json(result.recordset[0]);

    } catch (err) {
        res.status(500).json({
            error: err.message
        });
    }
});


// ============================================================
// POST /api/students — create new student
// ============================================================
router.post('/', async (req, res) => {

    try {

        const {
            StudentNumber,
            FirstName,
            LastName,
            DateOfBirth,
            Gender,
            Email,
            Phone,
            DepartmentID,
            EnrolmentYear,
            ProgrammeLevel,
            Address
        } = req.body;

        const pool = await poolPromise;

        const r = await pool.request()
            .input(
                'sn',
                sql.VarChar,
                StudentNumber
            )
            .input(
                'fn',
                sql.NVarChar,
                FirstName
            )
            .input(
                'ln',
                sql.NVarChar,
                LastName
            )
            .input(
                'dob',
                sql.Date,
                DateOfBirth
            )
            .input(
                'g',
                sql.Char,
                Gender
            )
            .input(
                'em',
                sql.NVarChar,
                Email
            )
            .input(
                'ph',
                sql.VarChar,
                Phone
            )
            .input(
                'did',
                sql.Int,
                DepartmentID
            )
            .input(
                'ey',
                sql.Int,
                EnrolmentYear
            )
            .input(
                'pl',
                sql.NVarChar,
                ProgrammeLevel
            )
            .input(
                'address',
                sql.NVarChar,
                Address
            )
            .query(`
                INSERT INTO Students
                (
                    StudentNumber,
                    FirstName,
                    LastName,
                    DateOfBirth,
                    Gender,
                    Email,
                    Phone,
                    DepartmentID,
                    EnrolmentYear,
                    ProgrammeLevel,
                    Address
                )
                OUTPUT INSERTED.StudentID
                VALUES
                (
                    @sn,
                    @fn,
                    @ln,
                    @dob,
                    @g,
                    @em,
                    @ph,
                    @did,
                    @ey,
                    @pl,
                    @address
                )
            `);

        res.status(201).json({
            success: true,
            StudentID: r.recordset[0].StudentID,
            message: 'Student created successfully'
        });

    } catch (err) {
        res.status(500).json({
            error: err.message
        });
    }
});


// ============================================================
// PUT /api/students/:id — update student
// ============================================================
router.put('/:id', async (req, res) => {

    try {

        const {
            StudentNumber,
            FirstName,
            LastName,
            DateOfBirth,
            Gender,
            Email,
            Phone,
            DepartmentID,
            EnrolmentYear,
            ProgrammeLevel,
            Address
        } = req.body;

        const studentId = parseInt(req.params.id);

        const pool = await poolPromise;

        const result = await pool.request()
            .input(
                'studentId',
                sql.Int,
                studentId
            )
            .input(
                'sn',
                sql.VarChar,
                StudentNumber
            )
            .input(
                'fn',
                sql.NVarChar,
                FirstName
            )
            .input(
                'ln',
                sql.NVarChar,
                LastName
            )
            .input(
                'dob',
                sql.Date,
                DateOfBirth
            )
            .input(
                'g',
                sql.Char,
                Gender
            )
            .input(
                'em',
                sql.NVarChar,
                Email
            )
            .input(
                'ph',
                sql.VarChar,
                Phone
            )
            .input(
                'did',
                sql.Int,
                DepartmentID
            )
            .input(
                'ey',
                sql.Int,
                EnrolmentYear
            )
            .input(
                'pl',
                sql.NVarChar,
                ProgrammeLevel
            )
            .input(
                'address',
                sql.NVarChar,
                Address
            )
            .query(`
                UPDATE Students
                SET
                    StudentNumber = @sn,
                    FirstName = @fn,
                    LastName = @ln,
                    DateOfBirth = @dob,
                    Gender = @g,
                    Email = @em,
                    Phone = @ph,
                    DepartmentID = @did,
                    EnrolmentYear = @ey,
                    ProgrammeLevel = @pl,
                    Address = @address
                WHERE StudentID = @studentId
            `);

        if (result.rowsAffected[0] === 0) {
            return res.status(404).json({
                error: 'Student not found'
            });
        }

        res.json({
            success: true,
            message: 'Student updated successfully'
        });

    } catch (err) {
        res.status(500).json({
            error: err.message
        });
    }
});


// ============================================================
// PATCH /api/students/:id/status — update student status
// ============================================================
router.patch('/:id/status', async (req, res) => {

    try {

        const pool = await poolPromise;

        const result = await pool.request()
            .input(
                'studentId',
                sql.Int,
                parseInt(req.params.id)
            )
            .input(
                'status',
                sql.NVarChar,
                req.body.status
            )
            .query(`
                UPDATE Students
                SET Status = @status
                WHERE StudentID = @studentId
            `);

        if (result.rowsAffected[0] === 0) {
            return res.status(404).json({
                error: 'Student not found'
            });
        }

        res.json({
            success: true,
            message: 'Student status updated successfully'
        });

    } catch (err) {
        res.status(500).json({
            error: err.message
        });
    }
});


// ============================================================
// Export router
// ============================================================
module.exports = router;