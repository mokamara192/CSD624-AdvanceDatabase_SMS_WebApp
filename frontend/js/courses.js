
// =========================================================
// COURSES MODULE
// =========================================================

document.addEventListener('DOMContentLoaded', async function () {
    await loadCourses();
    await loadCourseFormData();
});


// =========================================================
// LOAD COURSES
// =========================================================

async function loadCourses() {
    try {
        const result = await api.get('/courses');

        const courses = Array.isArray(result)
            ? result
            : (
                result.courses ||
                result.data ||
                result.rows ||
                []
            );

        const grid =
            document.getElementById('coursesGrid');

        if (!grid) return;

        if (courses.length === 0) {
            grid.innerHTML = `
                <div class="empty-state">
                    <p>No courses found.</p>
                </div>
            `;
            return;
        }

        grid.innerHTML = courses.map(function (c) {

            const enrolledCount =
                Number(c.EnrolledCount) || 0;

            const maxStudents =
                Number(c.MaxStudents) || 0;

            const percentage =
                maxStudents > 0
                    ? Math.min(
                        100,
                        (enrolledCount / maxStudents) * 100
                    )
                    : 0;

            const lecturer =
                `${c.LecturerTitle || ''} ${c.LecturerName || ''}`.trim();

            return `
                <div
                    class="card"
                    style="border-top:3px solid var(--color-blue);">

                    <div
                        style="display:flex;justify-content:space-between;align-items:start;">

                        <div>

                            <span
                                class="badge badge--info"
                                style="margin-bottom:8px;">
                                ${escapeHtml(c.CourseCode)}
                            </span>

                            <span
                                class="badge badge--purple"
                                style="margin-left:4px;">
                                Level ${escapeHtml(c.Level)}
                            </span>

                            <h3
                                style="font-size:1rem;color:var(--color-navy);margin:8px 0 4px;">

                                ${escapeHtml(c.CourseName)}

                            </h3>

                            <p
                                style="font-size:.8rem;color:#607D9B;">

                                ${escapeHtml(lecturer)}

                                &nbsp;|&nbsp;

                                Semester ${escapeHtml(c.Semester)}

                                &nbsp;|&nbsp;

                                ${escapeHtml(c.Credits)} credits

                            </p>

                        </div>

                    </div>


                    <div
                        style="margin-top:12px;padding-top:12px;border-top:var(--border);
                        display:flex;align-items:center;justify-content:space-between;gap:12px;">

                        <div style="flex:1;">

                            <span
                                style="font-size:1.2rem;font-weight:800;color:var(--color-navy);">

                                ${enrolledCount}

                            </span>

                            <span
                                style="font-size:.8rem;color:#607D9B;">

                                / ${maxStudents} enrolled

                            </span>


                            <div
                                style="width:100%;height:4px;background:#EFF4FA;
                                border-radius:2px;margin-top:4px;">

                                <div
                                    style="width:${percentage}%;
                                    height:4px;background:var(--color-blue);
                                    border-radius:2px;">
                                </div>

                            </div>

                        </div>


                        <button
                            type="button"
                            class="btn btn--ghost btn--sm"
                            onclick="openEnrolModal(${Number(c.CourseID)}, '${escapeJs(c.CourseName)}')">

                            Enrol Student

                        </button>

                    </div>

                </div>
            `;
        }).join('');

    } catch (error) {

        console.error(
            'Failed to load courses:',
            error
        );

        const grid =
            document.getElementById('coursesGrid');

        if (grid) {
            grid.innerHTML = `
                <div class="empty-state">
                    <p>Unable to load courses.</p>
                    <small>
                        ${escapeHtml(
                            error.message || 'Unknown error'
                        )}
                    </small>
                </div>
            `;
        }
    }
}


// =========================================================
// LOAD DEPARTMENTS AND LECTURERS
// =========================================================

async function loadCourseFormData() {
    await loadDepartments();
    await loadLecturers();
}


// =========================================================
// LOAD DEPARTMENTS
// =========================================================

async function loadDepartments() {
    try {
        const result =
            await api.get('/departments');

        const departments =
            Array.isArray(result)
                ? result
                : (
                    result.departments ||
                    result.data ||
                    result.rows ||
                    []
                );

        const select =
            document.getElementById('fDepartment');

        if (!select) return;

        select.innerHTML = `
            <option value="">
                Select Department
            </option>
        `;

        departments.forEach(function (department) {

            const departmentId =
                department.DepartmentID ??
                department.departmentId ??
                department.id ??
                department.Id;

            const code =
                department.DeptCode ||
                department.DepartmentCode ||
                department.Code ||
                '';

            const name =
                department.DeptName ||
                department.DepartmentName ||
                department.Name ||
                '';

            select.innerHTML += `
                <option value="${departmentId}">
                    ${escapeHtml(
                        code
                            ? `${code} - ${name}`
                            : name
                    )}
                </option>
            `;
        });

        console.log(
            'Course departments loaded:',
            departments
        );

    } catch (error) {

        console.error(
            'Failed to load course departments:',
            error
        );
    }
}


// =========================================================
// LOAD LECTURERS
// =========================================================

async function loadLecturers() {
    try {

        const result =
            await api.get('/lecturers');

        const lecturers =
            Array.isArray(result)
                ? result
                : (
                    result.lecturers ||
                    result.data ||
                    result.rows ||
                    []
                );

        const select =
            document.getElementById('fLecturer');

        if (!select) return;

        select.innerHTML = `
            <option value="">
                Select Lecturer
            </option>
        `;

        lecturers.forEach(function (lecturer) {

            const lecturerId =
                lecturer.LecturerID ??
                lecturer.lecturerId ??
                lecturer.id ??
                lecturer.Id;

            const title =
                lecturer.Title ||
                lecturer.title ||
                '';

            const firstName =
                lecturer.FirstName ||
                lecturer.firstName ||
                '';

            const lastName =
                lecturer.LastName ||
                lecturer.lastName ||
                '';

            const name =
                `${title} ${firstName} ${lastName}`.trim();

            select.innerHTML += `
                <option value="${lecturerId}">
                    ${escapeHtml(name)}
                </option>
            `;
        });

        console.log(
            'Course lecturers loaded:',
            lecturers
        );

    } catch (error) {

        console.error(
            'Failed to load lecturers:',
            error
        );

        const select =
            document.getElementById('fLecturer');

        if (select) {
            select.innerHTML = `
                <option value="">
                    Unable to load lecturers
                </option>
            `;
        }
    }
}


// =========================================================
// OPEN ADD COURSE MODAL
// =========================================================

async function openAddCourseModal() {

    const modal =
        document.getElementById('courseModal');

    const form =
        document.getElementById('courseForm');

    const saveBtn =
        document.getElementById('saveCourseBtn');

    if (!modal) {
        console.error(
            'Course modal not found.'
        );
        return;
    }

    if (form) {
        form.reset();
    }

    if (saveBtn) {
        saveBtn.disabled = false;
        saveBtn.textContent = 'Save Course';
    }

    await loadCourseFormData();

    modal.classList.add('modal--open');

    console.log(
        'Course modal opened successfully.'
    );
}


// =========================================================
// CLOSE COURSE MODAL
// =========================================================

function closeCourseModal() {

    const modal =
        document.getElementById('courseModal');

    if (!modal) return;

    modal.classList.remove('modal--open');
}


// =========================================================
// SAVE COURSE
// =========================================================

async function saveCourse(event) {

    event.preventDefault();

    const saveBtn =
        document.getElementById('saveCourseBtn');

    if (saveBtn) {
        saveBtn.disabled = true;
        saveBtn.textContent = 'Saving...';
    }

    try {

        const courseData = {
            courseCode:
                document.getElementById('fCourseCode').value.trim(),

            courseName:
                document.getElementById('fCourseName').value.trim(),

            departmentId:
                document.getElementById('fDepartment').value,

            lecturerId:
                document.getElementById('fLecturer').value,

            credits:
                document.getElementById('fCredits').value,

            level:
                document.getElementById('fLevel').value,

            semester:
                document.getElementById('fSemester').value,

            maxStudents:
                document.getElementById('fMaxStudents').value,

            description:
                document.getElementById('fDescription').value.trim()
        };

        console.log(
            'Course data:',
            courseData
        );

        const result =
            await api.post(
                '/courses',
                courseData
            );

        console.log(
            'Add course response:',
            result
        );

        showToast(
            result.message ||
            'Course added successfully.',
            'success'
        );

        closeCourseModal();

        await loadCourses();

    } catch (error) {

        console.error(
            'Failed to save course:',
            error
        );

        showToast(
            error.message ||
            'Unable to add course.',
            'error'
        );

    } finally {

        if (saveBtn) {
            saveBtn.disabled = false;
            saveBtn.textContent = 'Save Course';
        }
    }

    return false;
}


// =========================================================
// ENROL STUDENT
// =========================================================

async function openEnrolModal(
    courseId,
    courseName
) {

    const studentNumber =
        prompt(
            `Enrol student in "${courseName}".\nEnter Student Number:`
        );

    if (!studentNumber) return;

    const year = '2024/2025';
    const semester = 1;

    try {

        await api.post(
            '/enrolments',
            {
                studentNumber,
                courseId,
                academicYear: year,
                semester
            }
        );

        showToast(
            `Student enrolled in ${courseName}`,
            'success'
        );

        await loadCourses();

    } catch (error) {

        console.error(
            'Enrolment error:',
            error
        );

        showToast(
            error.message ||
            'Unable to enrol student.',
            'error'
        );
    }
}


// =========================================================
// CLOSE MODAL WHEN CLICKING OUTSIDE
// =========================================================

document.addEventListener(
    'click',
    function (event) {

        const modal =
            document.getElementById('courseModal');

        if (!modal) return;

        if (event.target === modal) {
            closeCourseModal();
        }
    }
);


// =========================================================
// ESCAPE HTML
// =========================================================

function escapeHtml(value) {

    if (
        value === null ||
        value === undefined
    ) {
        return '';
    }

    return String(value)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
}


// =========================================================
// ESCAPE JAVASCRIPT STRING
// =========================================================

function escapeJs(value) {

    return String(value ?? '')
        .replace(/\\/g, '\\\\')
        .replace(/'/g, "\\'")
        .replace(/\r/g, '\\r')
        .replace(/\n/g, '\\n');
}
