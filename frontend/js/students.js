
// =========================================================
// STUDENTS MODULE
// =========================================================

let currentPage = 1;

const PAGE_SIZE = 15;

let editingStudentId = null;


// =========================================================
// LOAD DEPARTMENTS
// =========================================================

async function loadDepartmentsFilter() {

    try {

        const result =
            await api.get(
                '/departments'
            );


        let departments = [];


        if (Array.isArray(result)) {

            departments = result;

        } else {

            departments =
                result.departments ||
                result.data ||
                result.rows ||
                [];
        }


        // -------------------------------------------------
        // Department filter
        // -------------------------------------------------

        const filterDept =
            document.getElementById(
                'filterDept'
            );


        if (filterDept) {

            filterDept.innerHTML = `
                <option value="">
                    All Departments
                </option>
            `;


            departments.forEach(
                function (department) {

                    const departmentId =
                        department.DepartmentID ??
                        department.departmentId ??
                        department.id ??
                        department.Id;


                    const departmentCode =
                        department.DeptCode ||
                        department.DepartmentCode ||
                        department.Code ||
                        '';


                    const departmentName =
                        department.DeptName ||
                        department.DepartmentName ||
                        department.Name ||
                        '';


                    filterDept.innerHTML += `
                        <option value="${departmentId}">
                            ${escapeHtml(
                                departmentCode
                                    ? `${departmentCode} - ${departmentName}`
                                    : departmentName
                            )}
                        </option>
                    `;
                }
            );
        }


        // -------------------------------------------------
        // Student modal department field
        // -------------------------------------------------

        const fDepartment =
            document.getElementById(
                'fDepartment'
            );


        if (fDepartment) {

            const currentValue =
                fDepartment.value;


            fDepartment.innerHTML = `
                <option value="">
                    Select Department
                </option>
            `;


            departments.forEach(
                function (department) {

                    const departmentId =
                        department.DepartmentID ??
                        department.departmentId ??
                        department.id ??
                        department.Id;


                    const departmentCode =
                        department.DeptCode ||
                        department.DepartmentCode ||
                        department.Code ||
                        '';


                    const departmentName =
                        department.DeptName ||
                        department.DepartmentName ||
                        department.Name ||
                        '';


                    fDepartment.innerHTML += `
                        <option value="${departmentId}">
                            ${escapeHtml(
                                departmentCode
                                    ? `${departmentCode} - ${departmentName}`
                                    : departmentName
                            )}
                        </option>
                    `;
                }
            );


            // -------------------------------------------------
            // Restore selected department
            // -------------------------------------------------

            if (currentValue) {

                fDepartment.value =
                    currentValue;
            }
        }


        console.log(
            'Departments loaded successfully:',
            departments
        );


    } catch (error) {

        console.error(
            'Failed to load departments:',
            error
        );


        const filterDept =
            document.getElementById(
                'filterDept'
            );


        const fDepartment =
            document.getElementById(
                'fDepartment'
            );


        if (filterDept) {

            filterDept.innerHTML = `
                <option value="">
                    All Departments
                </option>
            `;
        }


        if (fDepartment) {

            fDepartment.innerHTML = `
                <option value="">
                    Select Department
                </option>
            `;
        }
    }
}


// =========================================================
// INITIALIZE STUDENTS PAGE
// =========================================================

async function initStudentsPage() {

    console.log(
        'Initializing Students page...'
    );


    // -----------------------------------------------------
    // Setup search and filter events
    // -----------------------------------------------------

    setupStudentFilterEvents();


    // -----------------------------------------------------
    // Load departments
    // -----------------------------------------------------

    await loadDepartmentsFilter();


    // -----------------------------------------------------
    // Load students
    // -----------------------------------------------------

    await loadStudents();


    console.log(
        'Students page initialized successfully.'
    );
}


// =========================================================
// SEARCH AND FILTER EVENTS
// =========================================================

function setupStudentFilterEvents() {

    const searchInput =
        document.getElementById('searchInput');

    const filterDept =
        document.getElementById('filterDept');

    const filterLevel =
        document.getElementById('filterLevel');

    const filterStatus =
        document.getElementById('filterStatus');


    if (searchInput) {

        searchInput.addEventListener(
            'input',
            function () {

                currentPage = 1;

                loadStudents();
            }
        );
    }


    if (filterDept) {

        filterDept.addEventListener(
            'change',
            function () {

                currentPage = 1;

                loadStudents();
            }
        );
    }


    if (filterLevel) {

        filterLevel.addEventListener(
            'change',
            function () {

                currentPage = 1;

                loadStudents();
            }
        );
    }


    if (filterStatus) {

        filterStatus.addEventListener(
            'change',
            function () {

                currentPage = 1;

                loadStudents();
            }
        );
    }
}


// =========================================================
// LOAD STUDENTS
// =========================================================

async function loadStudents() {

    const table =
        document.getElementById('studentsTable');

    const count =
        document.getElementById('studentCount');


    try {

        // -------------------------------------------------
        // Get filter values
        // -------------------------------------------------

        const searchInput =
            document.getElementById('searchInput');

        const filterDept =
            document.getElementById('filterDept');

        const filterLevel =
            document.getElementById('filterLevel');

        const filterStatus =
            document.getElementById('filterStatus');


        const search =
            searchInput
                ? searchInput.value.trim()
                : '';


        const departmentId =
            filterDept
                ? filterDept.value
                : '';


        const level =
            filterLevel
                ? filterLevel.value
                : '';


        const status =
            filterStatus
                ? filterStatus.value
                : '';


        // -------------------------------------------------
        // Build query string
        // -------------------------------------------------

        const params =
            new URLSearchParams();


        params.set(
            'page',
            currentPage
        );


        params.set(
            'limit',
            PAGE_SIZE
        );


        if (search) {

            params.set(
                'search',
                search
            );
        }


        if (departmentId) {

            params.set(
                'departmentId',
                departmentId
            );
        }


        if (level) {

            params.set(
                'level',
                level
            );
        }


        if (status) {

            params.set(
                'status',
                status
            );
        }


        console.log(
            'Loading students:',
            params.toString()
        );


        // -------------------------------------------------
        // API request
        // -------------------------------------------------

        const result =
            await api.get(
                `/students?${params.toString()}`
            );


        console.log(
            'Students response:',
            result
        );


        // -------------------------------------------------
        // Support different API response formats
        // -------------------------------------------------

        let students = [];

        let total = 0;

        let totalPages = 1;


        if (Array.isArray(result)) {

            students = result;

            total = result.length;

            totalPages = 1;

        } else {

            students =
                result.students ||
                result.data ||
                result.rows ||
                [];


            total =
                result.total ??
                result.totalStudents ??
                result.count ??
                students.length;


            totalPages =
                result.pages ||
                result.totalPages ||
                Math.ceil(total / PAGE_SIZE) ||
                1;
        }


        // -------------------------------------------------
        // Prevent invalid pagination values
        // -------------------------------------------------

        if (totalPages < 1) {

            totalPages = 1;
        }


        if (currentPage > totalPages) {

            currentPage = totalPages;
        }


        // -------------------------------------------------
        // Display count
        // -------------------------------------------------

        if (count) {

            count.textContent =
                `${total} student${total === 1 ? '' : 's'}`;
        }


        // -------------------------------------------------
        // Render table
        // -------------------------------------------------

        renderStudentsTable(
            students
        );


        // -------------------------------------------------
        // Render pagination
        // -------------------------------------------------

        renderPagination(
            totalPages
        );


    } catch (error) {

        console.error(
            'Failed to load students:',
            error
        );


        if (table) {

            table.innerHTML = `
                <div class="empty-state">
                    <p>Unable to load students.</p>
                    <small>
                        ${escapeHtml(
                            error.message ||
                            'Unknown error'
                        )}
                    </small>
                </div>
            `;
        }


        if (count) {

            count.textContent =
                '0 students';
        }


        const pagination =
            document.getElementById('pagination');

        if (pagination) {

            pagination.innerHTML = '';
        }
    }
}


// =========================================================
// RENDER STUDENT TABLE
// =========================================================

function renderStudentsTable(students) {

    const container =
        document.getElementById('studentsTable');


    if (!container) {

        return;
    }


    if (
        !students ||
        students.length === 0
    ) {

        container.innerHTML = `
            <div class="empty-state">
                <p>No students found.</p>
                <small>
                    Try changing your search or filter.
                </small>
            </div>
        `;

        return;
    }


    container.innerHTML = `
        <table class="data-table">

            <thead>

                <tr>
                    <th>Student Number</th>
                    <th>Student Name</th>
                    <th>Department</th>
                    <th>Programme</th>
                    <th>Email</th>
                    <th>Status</th>
                    <th>Actions</th>
                </tr>

            </thead>

            <tbody>

                ${students.map(function (student) {

                    const studentId =
                        student.StudentID ??
                        student.id ??
                        student.Id;


                    const studentNumber =
                        student.StudentNumber ||
                        student.studentNumber ||
                        '-';


                    const firstName =
                        student.FirstName ||
                        student.firstName ||
                        '';


                    const lastName =
                        student.LastName ||
                        student.lastName ||
                        '';


                    const fullName =
                        student.StudentName ||
                        `${firstName} ${lastName}`.trim() ||
                        '-';


                    const department =
                        student.DeptCode ||
                        student.DepartmentCode ||
                        student.DeptName ||
                        student.DepartmentName ||
                        '-';


                    // IMPORTANT:
                    // Backend uses ProgrammeLevel

                    const programme =
                        student.ProgrammeLevel ||
                        student.Programme ||
                        student.Program ||
                        student.Level ||
                        '-';


                    const email =
                        student.Email ||
                        student.email ||
                        '-';


                    const status =
                        student.Status ||
                        student.status ||
                        'Active';


                    let badgeClass =
                        'warning';


                    if (status === 'Active') {

                        badgeClass = 'success';

                    } else if (
                        status === 'Graduated'
                    ) {

                        badgeClass = 'info';
                    }


                    return `

                        <tr>

                            <td>
                                ${escapeHtml(
                                    studentNumber
                                )}
                            </td>

                            <td>
                                <strong>
                                    ${escapeHtml(
                                        fullName
                                    )}
                                </strong>
                            </td>

                            <td>
                                ${escapeHtml(
                                    department
                                )}
                            </td>

                            <td>
                                ${escapeHtml(
                                    programme
                                )}
                            </td>

                            <td>
                                ${escapeHtml(
                                    email
                                )}
                            </td>

                            <td>
                                <span
                                    class="badge badge--${badgeClass}">
                                    ${escapeHtml(
                                        status
                                    )}
                                </span>
                            </td>

                            <td>

                                <div class="table-actions">

                                    <button
                                        type="button"
                                        class="btn btn--ghost btn--sm"
                                        onclick="openEditStudent(${studentId})">
                                        Edit
                                    </button>

                                </div>

                            </td>

                        </tr>

                    `;

                }).join('')}

            </tbody>

        </table>
    `;
}


// =========================================================
// SEARCH FUNCTION
// =========================================================

function searchStudents() {

    currentPage = 1;

    loadStudents();
}


// =========================================================
// RESET FILTERS
// =========================================================

function resetStudentFilters() {

    const searchInput =
        document.getElementById('searchInput');

    const filterDept =
        document.getElementById('filterDept');

    const filterLevel =
        document.getElementById('filterLevel');

    const filterStatus =
        document.getElementById('filterStatus');


    if (searchInput) {

        searchInput.value = '';
    }


    if (filterDept) {

        filterDept.value = '';
    }


    if (filterLevel) {

        filterLevel.value = '';
    }


    if (filterStatus) {

        filterStatus.value = '';
    }


    currentPage = 1;

    loadStudents();
}


// =========================================================
// PAGINATION
// =========================================================

function renderPagination(totalPages) {

    const container =
        document.getElementById('pagination');


    if (!container) {

        return;
    }


    if (totalPages <= 1) {

        container.innerHTML = '';

        return;
    }


    let html = '';


    // -----------------------------------------------------
    // Previous
    // -----------------------------------------------------

    html += `
        <button
            type="button"
            class="btn btn--ghost btn--sm"
            onclick="changePage(${currentPage - 1})"
            ${currentPage <= 1 ? 'disabled' : ''}>
            Previous
        </button>
    `;


    // -----------------------------------------------------
    // Page numbers
    // -----------------------------------------------------

    for (
        let page = 1;
        page <= totalPages;
        page++
    ) {

        html += `
            <button
                type="button"
                class="btn ${
                    page === currentPage
                        ? 'btn--primary'
                        : 'btn--ghost'
                } btn--sm"
                onclick="changePage(${page})">
                ${page}
            </button>
        `;
    }


    // -----------------------------------------------------
    // Next
    // -----------------------------------------------------

    html += `
        <button
            type="button"
            class="btn btn--ghost btn--sm"
            onclick="changePage(${currentPage + 1})"
            ${currentPage >= totalPages ? 'disabled' : ''}>
            Next
        </button>
    `;


    container.innerHTML = html;
}


// =========================================================
// CHANGE PAGE
// =========================================================

function changePage(page) {

    if (page < 1) {

        return;
    }


    currentPage = page;

    loadStudents();
}


// =========================================================
// OPEN ADD STUDENT MODAL
// =========================================================

async function openAddStudentModal() {

    console.log(
        'Add Student button clicked.'
    );


    editingStudentId = null;


    const form =
        document.getElementById(
            'studentForm'
        );


    const title =
        document.getElementById(
            'modalTitle'
        );


    const saveBtn =
        document.getElementById(
            'saveBtn'
        );


    const modal =
        document.getElementById(
            'studentModal'
        );


    // -----------------------------------------------------
    // Make sure modal exists
    // -----------------------------------------------------

    if (!modal) {

        console.error(
            'Student modal not found.'
        );

        return;
    }


    // -----------------------------------------------------
    // Reset form
    // -----------------------------------------------------

    if (form) {

        form.reset();
    }


    // -----------------------------------------------------
    // Set modal title
    // -----------------------------------------------------

    if (title) {

        title.textContent =
            'Add New Student';
    }


    // -----------------------------------------------------
    // Enable save button
    // -----------------------------------------------------

    if (saveBtn) {

        saveBtn.disabled = false;

        saveBtn.textContent =
            'Save Student';
    }


    // -----------------------------------------------------
    // Load departments
    // -----------------------------------------------------

    try {

        await loadDepartmentsFilter();

    } catch (error) {

        console.error(
            'Unable to load departments while opening Add Student:',
            error
        );
    }


    // -----------------------------------------------------
    // Open modal
    // -----------------------------------------------------

    modal.classList.add(
        'modal--open'
    );


    console.log(
        'Student modal opened successfully.'
    );
}


// =========================================================
// OPEN EDIT STUDENT
// =========================================================

async function openEditStudent(studentId) {

    try {

        editingStudentId =
            studentId;


        const student =
            await api.get(
                `/students/${studentId}`
            );


        const data =
            student.data ||
            student;


        // -------------------------------------------------
        // Set modal title
        // -------------------------------------------------

        const title =
            document.getElementById('modalTitle');


        if (title) {

            title.textContent =
                'Edit Student';
        }


        // -------------------------------------------------
        // Populate personal information
        // -------------------------------------------------

        setFormValue(
            'fFirstName',
            data.FirstName ||
            data.firstName
        );


        setFormValue(
            'fLastName',
            data.LastName ||
            data.lastName
        );


        setFormValue(
            'fStudentNumber',
            data.StudentNumber ||
            data.studentNumber
        );


        setFormValue(
            'fDateOfBirth',
            formatDateForInput(
                data.DateOfBirth ||
                data.dateOfBirth
            )
        );


        setFormValue(
            'fGender',
            data.Gender ||
            data.gender
        );


        setFormValue(
            'fEmail',
            data.Email ||
            data.email
        );


        setFormValue(
            'fPhone',
            data.Phone ||
            data.phone
        );


        setFormValue(
            'fAddress',
            data.Address ||
            data.address
        );


        // -------------------------------------------------
        // Load departments before selecting value
        // -------------------------------------------------

        await loadDepartmentsFilter();


        setFormValue(
            'fDepartment',
            data.DepartmentID ||
            data.departmentId
        );


        // IMPORTANT:
        // Backend uses ProgrammeLevel

        setFormValue(
            'fProgramme',
            data.ProgrammeLevel ||
            data.Programme ||
            data.programme
        );


        setFormValue(
            'fEnrolYear',
            data.EnrolmentYear ||
            data.EnrolYear ||
            data.enrolmentYear
        );


        const saveBtn =
            document.getElementById('saveBtn');


        if (saveBtn) {

            saveBtn.textContent =
                'Update Student';
        }


        openModal();


    } catch (error) {

        console.error(
            'Failed to load student:',
            error
        );


        editingStudentId = null;


        showToast(
            'Unable to load student information.',
            'error'
        );
    }
}


// =========================================================
// SAVE STUDENT
// =========================================================

async function saveStudent(event) {

    event.preventDefault();


    const saveBtn =
        document.getElementById('saveBtn');


    if (saveBtn) {

        saveBtn.disabled = true;

        saveBtn.textContent =
            editingStudentId
                ? 'Updating...'
                : 'Saving...';
    }


    try {

        // -------------------------------------------------
        // Collect form values
        // -------------------------------------------------

        const studentData = {

            FirstName:
                document.getElementById(
                    'fFirstName'
                ).value.trim(),

            LastName:
                document.getElementById(
                    'fLastName'
                ).value.trim(),

            StudentNumber:
                document.getElementById(
                    'fStudentNumber'
                ).value.trim(),

            DateOfBirth:
                document.getElementById(
                    'fDateOfBirth'
                ).value,

            Gender:
                document.getElementById(
                    'fGender'
                ).value,

            Email:
                document.getElementById(
                    'fEmail'
                ).value.trim(),

            Phone:
                document.getElementById(
                    'fPhone'
                ).value.trim(),

            Address:
                document.getElementById(
                    'fAddress'
                ).value.trim(),

            DepartmentID:
                document.getElementById(
                    'fDepartment'
                ).value,

            // IMPORTANT:
            // Backend expects ProgrammeLevel

            ProgrammeLevel:
                document.getElementById(
                    'fProgramme'
                ).value,

            EnrolmentYear:
                document.getElementById(
                    'fEnrolYear'
                ).value
        };


        console.log(
            'Student data:',
            studentData
        );


        // -------------------------------------------------
        // Update existing student
        // -------------------------------------------------

        if (editingStudentId) {

            await api.put(
                `/students/${editingStudentId}`,
                studentData
            );


            showToast(
                'Student updated successfully.',
                'success'
            );

        }


        // -------------------------------------------------
        // Add new student
        // -------------------------------------------------

        else {

            await api.post(
                '/students',
                studentData
            );


            showToast(
                'Student added successfully.',
                'success'
            );
        }


        // -------------------------------------------------
        // Close modal
        // -----------------------------------------------------

        closeStudentModal();


        // -------------------------------------------------
        // Reload first page
        // -------------------------------------------------

        currentPage = 1;

        await loadStudents();


    } catch (error) {

        console.error(
            'Failed to save student:',
            error
        );


        showToast(
            error.message ||
            'Unable to save student.',
            'error'
        );


    } finally {

        if (saveBtn) {

            saveBtn.disabled = false;

            saveBtn.textContent =
                editingStudentId
                    ? 'Update Student'
                    : 'Save Student';
        }
    }
}


// =========================================================
// OPEN MODAL
// =========================================================

function openModal() {

    const modal =
        document.getElementById(
            'studentModal'
        );


    if (!modal) {

        console.error(
            'Student modal element was not found.'
        );

        return;
    }


    modal.classList.add(
        'modal--open'
    );


    console.log(
        'openModal() completed.'
    );
}


// =========================================================
// CLOSE STUDENT MODAL
// =========================================================

function closeStudentModal() {

    const modal =
        document.getElementById(
            'studentModal'
        );


    if (!modal) {

        return;
    }


    modal.classList.remove(
        'modal--open'
    );


    editingStudentId = null;
}


// =========================================================
// CLOSE MODAL WHEN CLICKING OUTSIDE
// =========================================================

document.addEventListener(
    'click',
    function (event) {

        const modal =
            document.getElementById(
                'studentModal'
            );


        if (!modal) {

            return;
        }


        if (
            event.target === modal
        ) {

            closeStudentModal();
        }
    }
);


// =========================================================
// EXPORT STUDENTS
// =========================================================

async function exportStudents() {

    try {

        const searchInput =
            document.getElementById('searchInput');

        const filterDept =
            document.getElementById('filterDept');

        const filterLevel =
            document.getElementById('filterLevel');

        const filterStatus =
            document.getElementById('filterStatus');


        const params =
            new URLSearchParams();


        if (
            searchInput &&
            searchInput.value.trim()
        ) {

            params.set(
                'search',
                searchInput.value.trim()
            );
        }


        if (
            filterDept &&
            filterDept.value
        ) {

            params.set(
                'departmentId',
                filterDept.value
            );
        }


        if (
            filterLevel &&
            filterLevel.value
        ) {

            params.set(
                'level',
                filterLevel.value
            );
        }


        if (
            filterStatus &&
            filterStatus.value
        ) {

            params.set(
                'status',
                filterStatus.value
            );
        }


        params.set(
            'limit',
            '10000'
        );


        const students =
            await api.get(
                `/students?${params.toString()}`
            );


        const rows =
            Array.isArray(students)
                ? students
                : (
                    students.students ||
                    students.data ||
                    students.rows ||
                    []
                );


        if (rows.length === 0) {

            showToast(
                'No students available to export.',
                'warning'
            );

            return;
        }


        // -------------------------------------------------
        // CSV headers
        // -------------------------------------------------

        const headers = [
            'Student Number',
            'Student Name',
            'Department',
            'Programme',
            'Email',
            'Status'
        ];


        const csvRows = [
            headers.join(',')
        ];


        // -------------------------------------------------
        // Convert students to CSV rows
        // -------------------------------------------------

        rows.forEach(
            function (student) {

                const studentNumber =
                    student.StudentNumber ||
                    student.studentNumber ||
                    '';


                const firstName =
                    student.FirstName ||
                    student.firstName ||
                    '';


                const lastName =
                    student.LastName ||
                    student.lastName ||
                    '';


                const name =
                    student.StudentName ||
                    `${firstName} ${lastName}`.trim();


                const department =
                    student.DeptCode ||
                    student.DepartmentCode ||
                    student.DeptName ||
                    student.DepartmentName ||
                    '';


                // IMPORTANT:
                // Backend uses ProgrammeLevel

                const programme =
                    student.ProgrammeLevel ||
                    student.Programme ||
                    student.Program ||
                    student.Level ||
                    '';


                const email =
                    student.Email ||
                    student.email ||
                    '';


                const status =
                    student.Status ||
                    student.status ||
                    '';


                csvRows.push(
                    [
                        studentNumber,
                        name,
                        department,
                        programme,
                        email,
                        status
                    ]
                    .map(csvEscape)
                    .join(',')
                );
            }
        );


        // -------------------------------------------------
        // Create CSV file
        // -------------------------------------------------

        const blob =
            new Blob(
                [
                    csvRows.join('\n')
                ],
                {
                    type:
                        'text/csv;charset=utf-8;'
                }
            );


        const url =
            URL.createObjectURL(blob);


        const link =
            document.createElement('a');


        link.href = url;


        link.download =
            'students.csv';


        document.body.appendChild(
            link
        );


        link.click();


        link.remove();


        URL.revokeObjectURL(
            url
        );


        showToast(
            'Students exported successfully.',
            'success'
        );


    } catch (error) {

        console.error(
            'Export failed:',
            error
        );


        showToast(
            'Unable to export students.',
            'error'
        );
    }
}


// =========================================================
// HELPER: SET FORM VALUE
// =========================================================

function setFormValue(
    id,
    value
) {

    const element =
        document.getElementById(id);


    if (element) {

        element.value =
            value ?? '';
    }
}


// =========================================================
// HELPER: FORMAT DATE
// =========================================================

function formatDateForInput(
    dateValue
) {

    if (!dateValue) {

        return '';
    }


    const date =
        new Date(dateValue);


    if (
        Number.isNaN(
            date.getTime()
        )
    ) {

        return '';
    }


    return date
        .toISOString()
        .split('T')[0];
}


// =========================================================
// HELPER: ESCAPE HTML
// =========================================================

function escapeHtml(value) {

    if (
        value === null ||
        value === undefined
    ) {

        return '';
    }


    return String(value)
        .replace(
            /&/g,
            '&amp;'
        )
        .replace(
            /</g,
            '&lt;'
        )
        .replace(
            />/g,
            '&gt;'
        )
        .replace(
            /"/g,
            '&quot;'
        )
        .replace(
            /'/g,
            '&#039;'
        );
}


// =========================================================
// HELPER: ESCAPE CSV
// =========================================================

function csvEscape(value) {

    const text =
        String(
            value ?? ''
        );


    if (
        text.includes(',') ||
        text.includes('"') ||
        text.includes('\n')
    ) {

        return `"${text.replace(
            /"/g,
            '""'
        )}"`;
    }


    return text;
}


// =========================================================
// START STUDENTS PAGE
// =========================================================

document.addEventListener(
    'DOMContentLoaded',
    async function () {

        await initStudentsPage();

    }
);
