
const express = require('express');
const router = express.Router();

const { poolPromise, sql } = require('../db');

console.log('FEES ROUTER LOADED ✓');


// =========================================================
// GET /api/fees/student-balance
// Search student and load fee balances
// =========================================================

router.get('/student-balance', async (req, res) => {

    const search = (req.query.search || '').trim();

    if (search.length < 2) {

        return res.json([]);

    }

    try {

        const pool = await poolPromise;

        const request = pool.request();

        request.input(
            'search',
            sql.NVarChar,
            search
        );

        const result = await request.query(`

            SELECT
                s.StudentID,
                s.StudentNumber,
                s.FirstName,
                s.LastName,
                s.ProgrammeLevel,

                f.FeeID,
                f.FeeType,
                f.Amount AS FeeDue,

                ISNULL(
                    (
                        SELECT SUM(fp.AmountPaid)
                        FROM FeePayments fp
                        WHERE
                            fp.StudentID = s.StudentID
                            AND fp.FeeID = f.FeeID
                    ),
                    0
                ) AS AmountPaid

            FROM Students s

            INNER JOIN StudentFees f
                ON f.ProgrammeLevel = s.ProgrammeLevel

            INNER JOIN AcademicYears ay
                ON ay.AcademicYearID = f.AcademicYearID

            WHERE
                ay.IsCurrent = 1

                AND
                (
                    s.StudentNumber LIKE '%' + @search + '%'
                    OR s.FirstName LIKE '%' + @search + '%'
                    OR s.LastName LIKE '%' + @search + '%'
                    OR
                    (
                        s.FirstName + ' ' + s.LastName
                    ) LIKE '%' + @search + '%'
                )

            ORDER BY
                s.LastName ASC,
                s.FirstName ASC,
                f.FeeType ASC

        `);


        // =====================================================
        // Group fee records by student
        // =====================================================

        const students = {};

        result.recordset.forEach(row => {

            if (!students[row.StudentID]) {

                students[row.StudentID] = {

                    StudentID:
                        row.StudentID,

                    StudentName:
                        `${row.FirstName} ${row.LastName}`,

                    StudentNumber:
                        row.StudentNumber,

                    ProgrammeLevel:
                        row.ProgrammeLevel,

                    BalanceOwing:
                        0,

                    fees:
                        []

                };

            }


            // =================================================
            // Calculate fee amounts
            // =================================================

            const feeDue =
                Number(row.FeeDue || 0);

            const amountPaid =
                Number(row.AmountPaid || 0);

            const balance =
                Math.max(
                    0,
                    feeDue - amountPaid
                );


            // =================================================
            // Add fee to student
            // =================================================

            students[row.StudentID].fees.push({

                FeeID:
                    row.FeeID,

                FeeType:
                    row.FeeType,

                FeeDue:
                    feeDue,

                AmountPaid:
                    amountPaid,

                Balance:
                    balance

            });


            // =================================================
            // Add balance to student total
            // =================================================

            students[row.StudentID].BalanceOwing += balance;

        });


        // =====================================================
        // Return students
        // =====================================================

        res.json(
            Object.values(students)
        );

    } catch (error) {

        console.error(
            'Fee student search error:',
            error
        );

        res.status(500).json({

            success: false,

            message:
                'Failed to search student fees',

            error:
                error.message

        });

    }

});


module.exports = router;