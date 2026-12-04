document.addEventListener('DOMContentLoaded', async () => {
await loadGradeCourses();
});

async function loadGradeCourses() {

const courseSelect =
    document.getElementById('gradeCourse');

if (!courseSelect) {
    console.error('gradeCourse select not found.');
    return;
}

try {

    const response =
        await api.get('/courses');

    console.log('Courses response:', response);

    const courses =
        Array.isArray(response)
            ? response
            : response.courses ||
              response.data ||
              response.rows ||
              [];

    courseSelect.innerHTML =
        '<option value="">Select Course…</option>';

    courses.forEach(course => {

        const option =
            document.createElement('option');

        option.value =
            course.CourseID;

        option.textContent =
            `${course.CourseCode} — ${course.CourseName}`;

        courseSelect.appendChild(option);
    });

    console.log(
        `Loaded ${courses.length} courses.`
    );

} catch (error) {

    console.error(
        'Failed to load courses:',
        error
    );

    showToast(
        'Unable to load courses.',
        'error'
    );
}


}

/* =========================================================
Load assessments when a course is selected
========================================================= */

async function loadAssessmentGrades() {

const courseSelect =
    document.getElementById('gradeCourse');

const assessmentSelect =
    document.getElementById('gradeAssessment');

const gradeTable =
    document.getElementById('gradeEntryTable');

const courseId =
    courseSelect.value;


if (!courseId) {

    assessmentSelect.innerHTML =
        '<option value="">Select Assessment…</option>';

    gradeTable.innerHTML = `
        <p style="text-align:center;padding:32px;color:#607D9B;">
            Select a course and assessment to load the grade sheet
        </p>
    `;

    return;
}


try {

    const response =
        await api.get(
            `/grades/assessments/${courseId}`
        );

    console.log(
        'Assessments response:',
        response
    );

    const assessments =
        Array.isArray(response)
            ? response
            : response.assessments ||
              response.data ||
              response.rows ||
              [];


    assessmentSelect.innerHTML =
        '<option value="">Select Assessment…</option>';


    assessments.forEach(assessment => {

        const option =
            document.createElement('option');

        option.value =
            assessment.AssessmentID;

        option.textContent =
            `${assessment.AssessmentName} (${assessment.Weighting}%)`;

        assessmentSelect.appendChild(option);
    });


    if (!assessments.length) {

        gradeTable.innerHTML = `
            <p style="text-align:center;padding:32px;color:#607D9B;">
                No assessments found for this course.
            </p>
        `;

        return;
    }


    gradeTable.innerHTML = `
        <p style="text-align:center;padding:32px;color:#607D9B;">
            Select an assessment to load the grade sheet
        </p>
    `;

} catch (error) {

    console.error(
        'Failed to load assessments:',
        error
    );

    assessmentSelect.innerHTML =
        '<option value="">Select Assessment…</option>';

    gradeTable.innerHTML = `
        <p style="text-align:center;padding:32px;color:#C62828;">
            Unable to load assessments.
        </p>
    `;

    showToast(
        'Unable to load assessments.',
        'error'
    );
}

}

/* =========================================================
Load students and grades when assessment is selected
========================================================= */

async function loadSelectedGradeSheet() {

const courseId =
    document.getElementById('gradeCourse').value;

const assessmentId =
    document.getElementById('gradeAssessment').value;

const container =
    document.getElementById('gradeEntryTable');


if (!courseId || !assessmentId) {

    container.innerHTML = `
        <p style="text-align:center;padding:32px;color:#607D9B;">
            Select a course and assessment to load the grade sheet
        </p>
    `;

    return;
}


try {

    container.innerHTML = `
        <p style="text-align:center;padding:32px;color:#607D9B;">
            Loading students...
        </p>
    `;


    const data =
        await api.get(
            `/grades?courseId=${courseId}&assessmentId=${assessmentId}`
        );


    console.log(
        'Grade sheet response:',
        data
    );


    renderGradeSheet(
        data,
        assessmentId
    );


} catch (error) {

    console.error(
        'Failed to load grade sheet:',
        error
    );

    container.innerHTML = `
        <p style="text-align:center;padding:32px;color:#C62828;">
            Unable to load grade sheet.
        </p>
    `;

    showToast(
        'Unable to load grade sheet.',
        'error'
    );
}

}

/* =========================================================
Render grade entry table
========================================================= */

function renderGradeSheet(
data,
assessmentId
) {

const container =
    document.getElementById(
        'gradeEntryTable'
    );


if (!data || !Array.isArray(data.students)) {

    container.innerHTML = `
        <p style="text-align:center;padding:32px;color:#607D9B;">
            No students found for this course.
        </p>
    `;

    return;
}


const maxMarks =
    data.maxMarks || 100;


if (!data.students.length) {

    container.innerHTML = `
        <p style="text-align:center;padding:32px;color:#607D9B;">
            No students are enrolled in this course.
        </p>
    `;

    return;
}


container.innerHTML = `
    <table class="data-table">

        <thead>

            <tr>
                <th>Student</th>
                <th>Student #</th>
                <th>Marks (/${maxMarks})</th>
                <th>Grade Band</th>
                <th>Save</th>
            </tr>

        </thead>

        <tbody>

            ${data.students.map(student => `

                <tr id="row-${student.EnrolmentID}">

                    <td>
                        ${student.FirstName}
                        ${student.LastName}
                    </td>

                    <td>
                        <code>
                            ${student.StudentNumber}
                        </code>
                    </td>

                    <td>

                        <input
                            type="number"
                            class="form-control"
                            id="mark-${student.EnrolmentID}"
                            value="${student.MarksObtained ?? ''}"
                            min="0"
                            max="${maxMarks}"
                            step="0.5"
                            style="width:90px;"
                            oninput="updateGradeBand(
                                ${student.EnrolmentID},
                                ${maxMarks}
                            )"
                        >

                    </td>

                    <td id="band-${student.EnrolmentID}">

                        ${
                            student.GradeBand
                            ? `
                                <span class="badge badge--${bandClass(student.GradeBand)}">
                                    ${student.GradeBand}
                                </span>
                            `
                            : '—'
                        }

                    </td>

                    <td>

                        <button
                            type="button"
                            class="btn btn--primary btn--sm"
                            onclick="saveGrade(
                                ${student.EnrolmentID},
                                ${assessmentId}
                            )"
                        >
                            Save
                        </button>

                    </td>

                </tr>

            `).join('')}

        </tbody>

    </table>

    <div style="
        display:flex;
        gap:8px;
        justify-content:flex-end;
        padding-top:12px;
    ">

        <button
            type="button"
            class="btn btn--primary"
            onclick="saveAllGrades(${assessmentId})"
        >
            Save All Grades
        </button>

    </div>
`;

}

/* =========================================================
Grade band
========================================================= */

function bandClass(band) {

return {
    'Distinction': 'success',
    'Merit': 'info',
    'Pass': 'warning',
    'Fail': 'danger'
}[band] || 'info';

}

/* =========================================================
Update grade band while typing
========================================================= */

function updateGradeBand(
enrolmentId,
maxMarks
) {

const input =
    document.getElementById(
        `mark-${enrolmentId}`
    );

const bandContainer =
    document.getElementById(
        `band-${enrolmentId}`
    );


const mark =
    parseFloat(input.value);


if (
    isNaN(mark) ||
    mark < 0 ||
    mark > maxMarks
) {

    bandContainer.innerHTML = '—';

    return;
}


const percentage =
    (mark / maxMarks) * 100;


let band;


if (percentage >= 70) {

    band = 'Distinction';

} else if (percentage >= 60) {

    band = 'Merit';

} else if (percentage >= 50) {

    band = 'Pass';

} else {

    band = 'Fail';

}


bandContainer.innerHTML = `
    <span class="badge badge--${bandClass(band)}">
        ${band}
    </span>
`;

}

/* =========================================================
Save one grade
========================================================= */

async function saveGrade(
enrolmentId,
assessmentId
) {

const input =
    document.getElementById(
        `mark-${enrolmentId}`
    );


const marks =
    parseFloat(input.value);


if (
    isNaN(marks)
) {

    showToast(
        'Enter a valid mark.',
        'error'
    );

    return;
}


try {

    await api.post(
        '/grades',
        {
            enrolmentId,
            assessmentId,
            marksObtained: marks
        }
    );


    showToast(
        'Grade saved successfully.',
        'success'
    );


} catch (error) {

    console.error(
        'Failed to save grade:',
        error
    );

    showToast(
        error.message ||
        'Unable to save grade.',
        'error'
    );
}

}

/* =========================================================
Save all grades
========================================================= */

async function saveAllGrades(
assessmentId
) {

const courseId =
    document.getElementById(
        'gradeCourse'
    ).value;


if (!courseId) {

    showToast(
        'Select a course first.',
        'error'
    );

    return;
}


const inputs =
    document.querySelectorAll(
        '#gradeEntryTable input[id^="mark-"]'
    );


if (!inputs.length) {

    showToast(
        'There are no grades to save.',
        'error'
    );

    return;
}


try {

    for (const input of inputs) {

        const enrolmentId =
            input.id.replace(
                'mark-',
                ''
            );


        const marks =
            parseFloat(input.value);


        if (isNaN(marks)) {
            continue;
        }


        await api.post(
            '/grades',
            {
                enrolmentId:
                    parseInt(enrolmentId),

                assessmentId:
                    parseInt(assessmentId),

                marksObtained:
                    marks
            }
        );
    }


    showToast(
        'All grades saved successfully.',
        'success'
    );


} catch (error) {

    console.error(
        'Failed to save all grades:',
        error
    );

    showToast(
        error.message ||
        'Unable to save all grades.',
        'error'
    );
}


}
