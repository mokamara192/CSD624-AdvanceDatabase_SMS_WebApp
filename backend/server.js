
const path = require('path');
const express = require('express');
const cors = require('cors');

require('dotenv').config({
    path: path.join(__dirname, '.env')
});

const { poolPromise } = require('./db');

const authRouter = require('./routes/auth');
const coursesRouter = require('./routes/courses');
const departmentsRouter = require('./routes/departments');
const lecturersRouter = require('./routes/lecturers');
const studentsRouter = require('./routes/students');
const enrolmentsRouter = require('./routes/enrolments');
const gradesRouter = require('./routes/grades');
const attendanceRouter = require('./routes/attendance');
const libraryRouter = require('./routes/library');
const feesRouter = require('./routes/fees');

console.log('Grades router import completed ✓');
console.log('Attendance router import completed ✓');
console.log('Library router import completed ✓');
console.log('Fees router import completed ✓');
console.log('Lecturers router import completed ✓');

const app = express();


// =========================================================
// MIDDLEWARE
// =========================================================

app.use(cors());
app.use(express.json());


// =========================================================
// API ROUTES
// =========================================================

app.use('/api/auth', authRouter);
app.use('/api/courses', coursesRouter);
app.use('/api/departments', departmentsRouter);
app.use('/api/lecturers', lecturersRouter);
app.use('/api/students', studentsRouter);
app.use('/api/enrolments', enrolmentsRouter);
app.use('/api/grades', gradesRouter);
app.use('/api/attendance', attendanceRouter);
app.use('/api/library', libraryRouter);
app.use('/api/fees', feesRouter);


// =========================================================
// API TEST
// =========================================================

app.get('/api/test', async (req, res) => {

    try {

        const pool = await poolPromise;

        const result = await pool.request().query(
            'SELECT DB_NAME() AS DatabaseName'
        );

        res.json({
            success: true,
            message: 'Student Management System API is working',
            database: result.recordset[0].DatabaseName
        });

    } catch (error) {

        console.error(
            'Database test failed:',
            error
        );

        res.status(500).json({
            success: false,
            message: 'Database connection failed',
            error: error.message
        });
    }
});


// =========================================================
// START SERVER
// =========================================================

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {

    console.log(
        `SMS Server running on http://localhost:${PORT}`
    );

});
