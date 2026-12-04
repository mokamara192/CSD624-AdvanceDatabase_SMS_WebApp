console.log('ATTENDANCE ROUTER LOADED ✓');

const express = require('express');
const router = express.Router();

const { sql, poolPromise } = require('../db');


// =========================================================
// GET /api/attendance
// Load attendance sheet for a course and date
// =========================================================

router.get('/', async (req, res) => {

    const { courseId, date } = req.query;

    if (!courseId || !date) {
        return res.status(400).json({
            success: false,
            message: 'courseId and date are required.'
        });
    }

    try {

        const pool = await poolPromise;

        const parsedCourseId = parseInt(courseId, 10);

        if (Number.isNaN(parsedCourseId)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid courseId.'
            });
        }


        // =====================================================
        // 1. Get course
        // =====================================================

        const courseResult = await pool.request()
            .input('CourseID', sql.Int, parsedCourseId)
            .query(`
                SELECT
                    CourseID,
                    CourseCode,
                    CourseName
                FROM Courses
                WHERE CourseID = @CourseID
            `);

        if (courseResult.recordset.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Course not found.'
            });
        }

        const course = courseResult.recordset[0];


        // =====================================================
        // 2. Get timetable for the selected course
        // =====================================================

        const timetableResult = await pool.request()
            .input('CourseID', sql.Int, parsedCourseId)
            .query(`
                SELECT
                    TimetableID,
                    CourseID,
                    RoomID,
                    LecturerID,
                    AcademicYearID,
                    DayOfWeek,
                    StartTime,
                    EndTime,
                    SessionType,
                    WeekPattern
                FROM Timetable
                WHERE CourseID = @CourseID
                ORDER BY TimetableID
            `);

        if (timetableResult.recordset.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'No timetable found for this course.'
            });
        }

        const timetable = timetableResult.recordset[0];


        // =====================================================
        // 3. Get students enrolled in the course
        // =====================================================

        const studentsResult = await pool.request()
            .input('CourseID', sql.Int, parsedCourseId)
            .query(`
                SELECT
                    s.StudentID,
                    s.StudentNumber,
                    s.FirstName,
                    s.LastName
                FROM Enrolments e
                INNER JOIN Students s
                    ON s.StudentID = e.StudentID
                WHERE e.CourseID = @CourseID
                  AND e.Status = 'Active'
                ORDER BY s.FirstName, s.LastName
            `);


        // =====================================================
        // 4. Get existing attendance
        // =====================================================

        const attendanceResult = await pool.request()
            .input('TimetableID', sql.Int, timetable.TimetableID)
            .input('SessionDate', sql.Date, date)
            .query(`
                SELECT
                    AttendanceID,
                    StudentID,
                    TimetableID,
                    SessionDate,
                    Status,
                    RecordedBy,
                    Notes,
                    RecordedAt
                FROM Attendance
                WHERE TimetableID = @TimetableID
                  AND SessionDate = @SessionDate
            `);


        // =====================================================
        // 5. Return attendance sheet
        // =====================================================

        res.json({
            success: true,

            courseId: course.CourseID,

            courseName:
                course.CourseCode + ' — ' + course.CourseName,

            timetableId: timetable.TimetableID,

            students: studentsResult.recordset,

            existing: attendanceResult.recordset
        });


    } catch (err) {

        console.error('Load attendance error:', err);

        res.status(500).json({
            success: false,
            message: 'Failed to load attendance.',
            details: err.message
        });

    }

});


// =========================================================
// POST /api/attendance/bulk
// Save attendance records
// =========================================================

router.post('/bulk', async (req, res) => {

    const {
        timetableId,
        sessionDate,
        records
    } = req.body;


    if (!timetableId || !sessionDate || !Array.isArray(records)) {

        return res.status(400).json({
            success: false,
            message: 'timetableId, sessionDate and records are required.'
        });

    }


    if (records.length === 0) {

        return res.status(400).json({
            success: false,
            message: 'No attendance records supplied.'
        });

    }


    try {

        const pool = await poolPromise;

        const parsedTimetableId = parseInt(timetableId, 10);

        if (Number.isNaN(parsedTimetableId)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid timetableId.'
            });
        }


        const transaction = new sql.Transaction(pool);

        await transaction.begin();


        try {

            for (const record of records) {

                const request = new sql.Request(transaction);

                request.input(
                    'TimetableID',
                    sql.Int,
                    parsedTimetableId
                );

                request.input(
                    'StudentID',
                    sql.Int,
                    parseInt(record.studentId, 10)
                );

                request.input(
                    'SessionDate',
                    sql.Date,
                    sessionDate
                );

                request.input(
                    'Status',
                    sql.NVarChar(20),
                    record.status
                );

                request.input(
                    'RecordedBy',
                    sql.Int,
                    record.recordedBy || null
                );

                request.input(
                    'Notes',
                    sql.NVarChar(500),
                    record.notes || null
                );


                await request.query(`
                    IF EXISTS (
                        SELECT 1
                        FROM Attendance
                        WHERE TimetableID = @TimetableID
                          AND StudentID = @StudentID
                          AND SessionDate = @SessionDate
                    )
                    BEGIN

                        UPDATE Attendance
                        SET
                            Status = @Status,
                            RecordedBy = @RecordedBy,
                            Notes = @Notes,
                            RecordedAt = SYSDATETIME()
                        WHERE TimetableID = @TimetableID
                          AND StudentID = @StudentID
                          AND SessionDate = @SessionDate;

                    END
                    ELSE
                    BEGIN

                        INSERT INTO Attendance
                        (
                            StudentID,
                            TimetableID,
                            SessionDate,
                            Status,
                            RecordedBy,
                            Notes,
                            RecordedAt
                        )
                        VALUES
                        (
                            @StudentID,
                            @TimetableID,
                            @SessionDate,
                            @Status,
                            @RecordedBy,
                            @Notes,
                            SYSDATETIME()
                        );

                    END
                `);

            }


            await transaction.commit();


            res.json({
                success: true,
                message: 'Attendance saved successfully.',
                count: records.length
            });


        } catch (transactionError) {

            await transaction.rollback();

            throw transactionError;

        }


    } catch (err) {

        console.error('Save attendance error:', err);

        res.status(500).json({
            success: false,
            message: 'Failed to save attendance.',
            details: err.message
        });

    }

});


module.exports = router;