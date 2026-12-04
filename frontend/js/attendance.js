const STATUS_CYCLE = [
    'Present',
    'Late',
    'Absent',
    'Excused'
];

const STATUS_BADGE = {
    Present: 'success',
    Late: 'warning',
    Absent: 'danger',
    Excused: 'info'
};

document.addEventListener('DOMContentLoaded', function () {

    const dateInput = document.getElementById('attDate');

    if (dateInput) {
        const today = new Date().toISOString().split('T')[0];
        dateInput.value = today;
    }

    loadAttendanceCourses();
});

async function loadAttendanceCourses() {

    const courseSelect = document.getElementById('attCourse');

    if (!courseSelect) {
        console.error('Course select not found.');
        return;
    }

    try {

        const courses = await api.get('/courses');

        courseSelect.innerHTML =
            '<option value="">Select Course...</option>';

        if (!Array.isArray(courses)) {
            console.error('Invalid courses response:', courses);
            return;
        }

        courses.forEach(function (course) {

            const option = document.createElement('option');

            option.value = course.CourseID;

            option.textContent =
                course.CourseCode + ' — ' + course.CourseName;

            courseSelect.appendChild(option);
        });

    } catch (error) {

        console.error('Error loading courses:', error);

        showToast(
            'Unable to load courses.',
            'error'
        );
    }
}

async function loadAttendanceSheet() {

    const courseSelect =
        document.getElementById('attCourse');

    const dateInput =
        document.getElementById('attDate');

    const container =
        document.getElementById('attendanceSheet');

    if (!courseSelect || !dateInput || !container) {
        console.error('Attendance elements not found.');
        return;
    }

    const courseId = courseSelect.value;
    const date = dateInput.value;

    if (!courseId || !date) {
        container.innerHTML = '';
        return;
    }

    try {

        const data = await api.get(
            '/attendance?courseId=' +
            encodeURIComponent(courseId) +
            '&date=' +
            encodeURIComponent(date)
        );

        renderAttendanceSheet(
            data,
            courseId,
            date
        );

    } catch (error) {

        console.error(
            'Error loading attendance:',
            error
        );

        container.innerHTML = `
            <p style="
                text-align: center;
                padding: 30px;
                color: #C62828;
            ">
                Unable to load attendance.
            </p>
        `;

        showToast(
            error.message ||
            'Unable to load attendance.',
            'error'
        );
    }
}

function renderAttendanceSheet(
    data,
    courseId,
    sessionDate
) {

    const container =
        document.getElementById('attendanceSheet');

    if (!container) {
        return;
    }

    if (
        !data ||
        !Array.isArray(data.students)
    ) {

        container.innerHTML = `
            <p style="
                text-align: center;
                padding: 30px;
                color: #607D9B;
            ">
                No students found for this course.
            </p>
        `;

        return;
    }

    const statusMap = {};

    if (Array.isArray(data.existing)) {

        data.existing.forEach(function (record) {

            statusMap[record.StudentID] =
                record.Status;

        });
    }

    const formattedDate =
        new Date(sessionDate).toLocaleDateString(
            'en-GB',
            {
                weekday: 'long',
                day: 'numeric',
                month: 'long',
                year: 'numeric'
            }
        );

    let rows = '';

    data.students.forEach(function (student, index) {

        const status =
            statusMap[student.StudentID] ||
            'Present';

        rows += `
            <tr>

                <td style="color: #607D9B;">
                    ${index + 1}
                </td>

                <td style="font-weight: 600;">
                    ${student.FirstName}
                    ${student.LastName}
                </td>

                <td>
                    <code>
                        ${student.StudentNumber}
                    </code>
                </td>

                <td>

                    <button
                        type="button"
                        class="btn btn--sm badge badge--${STATUS_BADGE[status]}"
                        id="btn-${student.StudentID}"
                        data-status="${status}"
                        onclick="cycleStatus(${student.StudentID})">

                        ${status}

                    </button>

                </td>

                <td>

                    <input
                        type="text"
                        class="form-control"
                        id="note-${student.StudentID}"
                        style="
                            font-size: .8rem;
                            padding: 4px 8px;
                        "
                        placeholder="Optional note">

                </td>

            </tr>
        `;
    });

    container.innerHTML = `

        <div class="card__header">

            <span class="card__title">
                ${data.courseName} — ${formattedDate}
            </span>

            <span style="
                font-size: .85rem;
                color: #607D9B;
            ">
                ${data.students.length} students enrolled
            </span>

        </div>

        <div style="
            display: flex;
            gap: 8px;
            margin-bottom: 16px;
        ">

            <button
                type="button"
                class="btn btn--ghost btn--sm"
                onclick="markAll('Present')">

                ■ All Present

            </button>

            <button
                type="button"
                class="btn btn--ghost btn--sm"
                onclick="markAll('Absent')">

                ■ All Absent

            </button>

        </div>

        <table class="data-table">

            <thead>

                <tr>
                    <th>#</th>
                    <th>Student</th>
                    <th>Number</th>
                    <th>Status</th>
                    <th>Notes</th>
                </tr>

            </thead>

            <tbody>
                ${rows}
            </tbody>

        </table>

        <div style="
            display: flex;
            justify-content: flex-end;
            padding-top: 12px;
        ">

            <button
                type="button"
                class="btn btn--primary"
                onclick="submitAttendance()">

                ■ Submit Attendance

            </button>

        </div>
    `;
}

function cycleStatus(studentId) {

    const button =
        document.getElementById(
            'btn-' + studentId
        );

    if (!button) {
        return;
    }

    const currentStatus =
        button.dataset.status;

    const currentIndex =
        STATUS_CYCLE.indexOf(currentStatus);

    const nextStatus =
        STATUS_CYCLE[
            (currentIndex + 1) %
            STATUS_CYCLE.length
        ];

    button.dataset.status =
        nextStatus;

    button.textContent =
        nextStatus;

    button.className =
        'btn btn--sm badge badge--' +
        STATUS_BADGE[nextStatus];
}

function markAll(status) {

    const buttons =
        document.querySelectorAll(
            '#attendanceSheet [id^="btn-"]'
        );

    buttons.forEach(function (button) {

        button.dataset.status =
            status;

        button.textContent =
            status;

        button.className =
            'btn btn--sm badge badge--' +
            STATUS_BADGE[status];

    });
}

async function submitAttendance() {

    const courseSelect =
        document.getElementById('attCourse');

    const dateInput =
        document.getElementById('attDate');

    if (!courseSelect || !dateInput) {
        return;
    }

    const courseId =
        courseSelect.value;

    const sessionDate =
        dateInput.value;

    const records = [];

    const buttons =
        document.querySelectorAll(
            '#attendanceSheet [id^="btn-"]'
        );

    buttons.forEach(function (button) {

        const studentId =
            button.id.replace(
                'btn-',
                ''
            );

        const noteInput =
            document.getElementById(
                'note-' + studentId
            );

        records.push({

            studentId:
                parseInt(studentId, 10),

            sessionDate:
                sessionDate,

            status:
                button.dataset.status,

            notes:
                noteInput
                    ? noteInput.value
                    : ''

        });
    });

    if (!records.length) {

        showToast(
            'There are no students to submit.',
            'error'
        );

        return;
    }

    try {

        await api.post(
            '/attendance/bulk',
            {
                courseId:
                    parseInt(courseId, 10),

                sessionDate:
                    sessionDate,

                records:
                    records
            }
        );

        showToast(
            'Attendance saved for ' +
            records.length +
            ' students',
            'success'
        );

    } catch (error) {

        console.error(
            'Error saving attendance:',
            error
        );

        showToast(
            error.message ||
            'Unable to save attendance.',
            'error'
        );
    }
}