
// =========================================================
// DEPARTMENT MANAGEMENT
// =========================================================


// =========================================================
// LOAD DEPARTMENTS
// =========================================================

async function loadDepartmentsFilter() {

    console.log('Loading departments...');

    try {

        // Get departments from the API

        const departments = await api.get('/departments');

        console.log(
            'Departments received:',
            departments
        );


        // Make sure the API returned an array

        if (!Array.isArray(departments)) {

            throw new Error(
                'Departments API did not return an array.'
            );

        }


        // =================================================
        // POPULATE DEPARTMENT FILTER
        // =================================================

        const filterDept =
            document.getElementById('filterDept');


        if (filterDept) {

            filterDept.innerHTML = '';

            const allOption =
                document.createElement('option');

            allOption.value = '';

            allOption.textContent =
                'All Departments';

            filterDept.appendChild(
                allOption
            );


            departments.forEach(function (department) {

                const option =
                    document.createElement('option');

                option.value =
                    String(department.DepartmentID);

                option.textContent =
                    department.DeptCode +
                    ' - ' +
                    department.DeptName;

                filterDept.appendChild(
                    option
                );

            });


            console.log(
                'Department filter loaded:',
                filterDept.options.length,
                'options'
            );

        }


        // =================================================
        // POPULATE STUDENT FORM DEPARTMENT
        // =================================================

        const fDepartment =
            document.getElementById('fDepartment');


        if (fDepartment) {

            fDepartment.innerHTML = '';


            // Default option

            const defaultOption =
                document.createElement('option');

            defaultOption.value = '';

            defaultOption.textContent =
                'Select Department';

            fDepartment.appendChild(
                defaultOption
            );


            // Add departments

            departments.forEach(function (department) {

                const option =
                    document.createElement('option');

                option.value =
                    String(department.DepartmentID);

                option.textContent =
                    department.DeptCode +
                    ' - ' +
                    department.DeptName;

                fDepartment.appendChild(
                    option
                );

            });


            console.log(
                'Student Department dropdown loaded:',
                fDepartment.options.length,
                'options'
            );


            // Confirm the actual values

            console.log(
                'Student Department values:',
                Array.from(
                    fDepartment.options
                ).map(function (option) {

                    return {
                        value: option.value,
                        text: option.textContent.trim()
                    };

                })
            );

        } else {

            console.warn(
                'Student Department dropdown (#fDepartment) was not found.'
            );

        }


        console.log(
            'Departments loaded successfully.'
        );


        // Return departments for other JavaScript functions

        return departments;

    }

    catch (error) {

        console.error(
            'Failed to load departments:',
            error
        );

        return [];

    }

}
