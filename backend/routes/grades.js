console.log('Grades router loaded ✓');

const express = require('express');
const router = express.Router();
const { sql, poolPromise } = require('../db');

// =========================================================
// GET /api/grades/assessments/:courseId
// Load assessments for the selected course
// =========================================================
console.log('Grades assessments route registered ✓');

router.get('/assessments/:courseId', async (req, res) => {

const courseId =
    parseInt(req.params.courseId);

if (isNaN(courseId)) {

    return res.status(400).json({
        error: 'Invalid course ID'
    });
}

try {

    const pool =
        await poolPromise;

    const result =
        await pool.request()
            .input(
                'CourseID',
                sql.Int,
                courseId
            )
            .query(`
                SELECT
                    AssessmentID,
                    AssessmentName,
                    Weighting,
                    MaxMarks
                FROM Assessments
                WHERE CourseID = @CourseID
                ORDER BY AssessmentID
            `);

    res.json(result.recordset);

} catch (err) {

    console.error(
        'Get course assessments error:',
        err
    );

    res.status(500).json({
        error:
            'Failed to retrieve assessments',

        details:
            err.message
    });
}


});

// =========================================================
// GET /api/grades
// Load students and existing grades
// for selected course and assessment
// =========================================================
console.log('Grades grade-sheet route registered ✓');

router.get('/', async (req, res) => {

const courseId =
    parseInt(req.query.courseId);

const assessmentId =
    parseInt(req.query.assessmentId);


if (
    isNaN(courseId) ||
    isNaN(assessmentId)
) {

    return res.status(400).json({
        error:
            'Course ID and Assessment ID are required'
    });
}


try {

    const pool =
        await poolPromise;


    // -------------------------------------------------
    // Get maximum marks for selected assessment
    // -------------------------------------------------

    const assessmentResult =
        await pool.request()
            .input(
                'AssessmentID',
                sql.Int,
                assessmentId
            )
            .query(`
                SELECT
                    AssessmentID,
                    CourseID,
                    AssessmentName,
                    MaxMarks
                FROM Assessments
                WHERE AssessmentID = @AssessmentID
            `);


    if (!assessmentResult.recordset.length) {

        return res.status(404).json({
            error:
                'Assessment not found'
        });
    }


    const assessment =
        assessmentResult.recordset[0];


    // -------------------------------------------------
    // Make sure assessment belongs to selected course
    // -------------------------------------------------

    if (
        parseInt(assessment.CourseID) !==
        courseId
    ) {

        return res.status(400).json({
            error:
                'Assessment does not belong to selected course'
        });
    }


    // -------------------------------------------------
    // Get enrolled students and existing grades
    // -------------------------------------------------

    const result =
        await pool.request()
            .input(
                'CourseID',
                sql.Int,
                courseId
            )
            .input(
                'AssessmentID',
                sql.Int,
                assessmentId
            )
            .query(`
                SELECT
                    e.EnrolmentID,
                    s.StudentID,
                    s.StudentNumber,
                    s.FirstName,
                    s.LastName,
                    g.MarksObtained,

                    CASE
                        WHEN g.MarksObtained IS NULL THEN NULL

                        WHEN
                            (g.MarksObtained /
                            NULLIF(a.MaxMarks, 0)) * 100 >= 70
                            THEN 'Distinction'

                        WHEN
                            (g.MarksObtained /
                            NULLIF(a.MaxMarks, 0)) * 100 >= 60
                            THEN 'Merit'

                        WHEN
                            (g.MarksObtained /
                            NULLIF(a.MaxMarks, 0)) * 100 >= 50
                            THEN 'Pass'

                        ELSE 'Fail'
                    END AS GradeBand

                FROM Enrolments e

                INNER JOIN Students s
                    ON s.StudentID = e.StudentID

                INNER JOIN Assessments a
                    ON a.CourseID = e.CourseID

                LEFT JOIN Grades g
                    ON g.EnrolmentID = e.EnrolmentID
                    AND g.AssessmentID = a.AssessmentID

                WHERE
                    e.CourseID = @CourseID
                    AND a.AssessmentID = @AssessmentID

                ORDER BY
                    s.LastName,
                    s.FirstName
            `);


    res.json({

        maxMarks:
            assessment.MaxMarks,

        students:
            result.recordset

    });


} catch (err) {

    console.error(
        'Get grade sheet error:',
        err
    );

    res.status(500).json({

        error:
            'Failed to retrieve grade sheet',

        details:
            err.message

    });
}


});

// =========================================================
// GET /api/grades/distribution
// Dashboard grade distribution
// =========================================================
console.log('Grades distribution route registered ✓');

router.get('/distribution', async (req, res) => {

try {

    const pool =
        await poolPromise;

    const result =
        await pool.request().query(`
            SELECT
                CASE
                    WHEN g.MarksObtained >= 80 THEN 'A'
                    WHEN g.MarksObtained >= 70 THEN 'B'
                    WHEN g.MarksObtained >= 60 THEN 'C'
                    WHEN g.MarksObtained >= 50 THEN 'D'
                    WHEN g.MarksObtained >= 40 THEN 'E'
                    ELSE 'F'
                END AS Grade,

                COUNT(*) AS Count

            FROM Grades g

            GROUP BY
                CASE
                    WHEN g.MarksObtained >= 80 THEN 'A'
                    WHEN g.MarksObtained >= 70 THEN 'B'
                    WHEN g.MarksObtained >= 60 THEN 'C'
                    WHEN g.MarksObtained >= 50 THEN 'D'
                    WHEN g.MarksObtained >= 40 THEN 'E'
                    ELSE 'F'
                END

            ORDER BY Grade
        `);

    res.json(
        result.recordset
    );

} catch (err) {

    console.error(
        'Get grade distribution error:',
        err
    );

    res.status(500).json({

        error:
            'Failed to retrieve grade distribution',

        details:
            err.message

    });
}

});

module.exports = router;
