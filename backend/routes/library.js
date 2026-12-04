const express = require('express');
const router = express.Router();

const { poolPromise, sql } = require('../db');

console.log('LIBRARY ROUTER LOADED ✓');


/* =========================================================
   GET /api/library/books
   Load, search and filter library books
   ========================================================= */

router.get('/books', async (req, res) => {

    const search = req.query.search || '';
    const category = req.query.category || '';

    try {

        const pool = await poolPromise;

        const request = pool.request();

        request.input('search', sql.NVarChar, search);
        request.input('category', sql.NVarChar, category);

        const result = await request.query(`
            SELECT
                BookID,
                ISBN,
                Title,
                Author,
                Publisher,
                PublishedYear,
                Edition,
                Category,
                TotalCopies,
                AvailableCopies,
                Location,
                IsDigital
            FROM LibraryBooks
            WHERE
                (
                    @search = ''
                    OR Title LIKE '%' + @search + '%'
                    OR Author LIKE '%' + @search + '%'
                    OR ISBN LIKE '%' + @search + '%'
                )
                AND
                (
                    @category = ''
                    OR Category = @category
                )
            ORDER BY Title ASC
        `);

        res.json({
            success: true,
            books: result.recordset
        });

    } catch (error) {

        console.error('Library books error:', error);

        res.status(500).json({
            success: false,
            message: 'Failed to load library books',
            error: error.message
        });

    }

});


/* =========================================================
   GET /api/library/overdue
   Load overdue library loans
   ========================================================= */

router.get('/overdue', async (req, res) => {

    try {

        const pool = await poolPromise;

        const request = pool.request();

        const result = await request.query(`
            SELECT
                l.LoanID,
                l.BookID,
                b.ISBN,
                b.Title,
                b.Author,
                l.StudentID,
                s.StudentNumber,
                s.FirstName,
                s.LastName,
                l.LoanDate,
                l.DueDate,
                l.ReturnDate,
                l.RenewCount,
                l.Status,
                l.FineDue
            FROM LibraryLoans l
            INNER JOIN LibraryBooks b
                ON l.BookID = b.BookID
            INNER JOIN Students s
                ON l.StudentID = s.StudentID
            WHERE
                l.ReturnDate IS NULL
                AND l.DueDate < CAST(GETDATE() AS date)
            ORDER BY l.DueDate ASC
        `);

        res.json({
            success: true,
            loans: result.recordset
        });

    } catch (error) {

        console.error('Overdue loans error:', error);

        res.status(500).json({
            success: false,
            message: 'Failed to load overdue loans',
            error: error.message
        });

    }

});


/* =========================================================
   PATCH /api/library/loans/:loanId/return
   Process a returned library book
   ========================================================= */

router.patch('/loans/:loanId/return', async (req, res) => {

    const loanId = parseInt(req.params.loanId);

    if (!loanId) {

        return res.status(400).json({
            success: false,
            message: 'Invalid loan ID'
        });

    }

    try {

        const pool = await poolPromise;

        const transaction = new sql.Transaction(pool);

        await transaction.begin();

        try {

            /* -------------------------------------------------
               Find the loan
               ------------------------------------------------- */

            const loanRequest = new sql.Request(transaction);

            loanRequest.input(
                'loanId',
                sql.Int,
                loanId
            );

            const loanResult = await loanRequest.query(`
                SELECT
                    LoanID,
                    BookID,
                    StudentID,
                    ReturnDate,
                    Status
                FROM LibraryLoans
                WHERE LoanID = @loanId
            `);

            if (loanResult.recordset.length === 0) {

                await transaction.rollback();

                return res.status(404).json({
                    success: false,
                    message: 'Loan not found'
                });

            }

            const loan = loanResult.recordset[0];


            /* -------------------------------------------------
               Check if already returned
               ------------------------------------------------- */

            if (loan.ReturnDate !== null) {

                await transaction.rollback();

                return res.status(400).json({
                    success: false,
                    message: 'This book has already been returned'
                });

            }


            /* -------------------------------------------------
               Update loan
               ------------------------------------------------- */

            const returnRequest = new sql.Request(transaction);

            returnRequest.input(
                'loanId',
                sql.Int,
                loanId
            );

            await returnRequest.query(`
                UPDATE LibraryLoans
                SET
                    ReturnDate = CAST(GETDATE() AS date),
                    Status = 'Returned'
                WHERE LoanID = @loanId
            `);


            /* -------------------------------------------------
               Increase available copies
               ------------------------------------------------- */

            const bookRequest = new sql.Request(transaction);

            bookRequest.input(
                'bookId',
                sql.Int,
                loan.BookID
            );

            await bookRequest.query(`
                UPDATE LibraryBooks
                SET
                    AvailableCopies =
                        CASE
                            WHEN AvailableCopies < TotalCopies
                            THEN AvailableCopies + 1
                            ELSE TotalCopies
                        END
                WHERE BookID = @bookId
            `);


            /* -------------------------------------------------
               Complete transaction
               ------------------------------------------------- */

            await transaction.commit();

            res.json({
                success: true,
                message: 'Book returned successfully',
                loanId: loanId
            });

        } catch (error) {

            await transaction.rollback();

            throw error;

        }

    } catch (error) {

        console.error(
            'Return book error:',
            error
        );

        res.status(500).json({
            success: false,
            message: 'Failed to process book return',
            error: error.message
        });

    }

});


module.exports = router;