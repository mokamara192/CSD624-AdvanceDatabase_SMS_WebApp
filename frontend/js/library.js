// =========================================================
// Library Module
// =========================================================


// =========================================================
// Debounce Helper
// =========================================================

function debounce(func, delay) {

    let timer;

    return function () {

        clearTimeout(timer);

        timer = setTimeout(() => {
            func();
        }, delay);

    };

}


// =========================================================
// Load Library Catalogue
// =========================================================

document.addEventListener('DOMContentLoaded', searchBooks);


async function searchBooks() {

    const query = document.getElementById('bookSearch').value;
    const category = document.getElementById('bookCategory').value;

    try {

        const response = await api.get(
            `/library/books?search=${encodeURIComponent(query)}&category=${encodeURIComponent(category)}`
        );

        const books = response.books || [];

        document.getElementById('booksTable').innerHTML = `

            <div class="card">

                <table class="data-table">

                    <thead>

                        <tr>

                            <th>ISBN</th>
                            <th>Title</th>
                            <th>Author</th>
                            <th>Available</th>
                            <th>Location</th>
                            <th>Action</th>

                        </tr>

                    </thead>

                    <tbody>

                        ${
                            books.length > 0

                            ?

                            books.map(b => `

                                <tr>

                                    <td>
                                        <code style="font-size:.8rem;">
                                            ${b.ISBN}
                                        </code>
                                    </td>

                                    <td>

                                        <div style="font-weight:600;">
                                            ${b.Title}
                                        </div>

                                        <div style="font-size:.8rem;color:#607D9B;">

                                            ${b.Publisher || ''}
                                            ${b.PublishedYear || ''}

                                        </div>

                                    </td>

                                    <td>
                                        ${b.Author}
                                    </td>

                                    <td>

                                        <span class="badge badge--${
                                            b.AvailableCopies > 0
                                                ? 'success'
                                                : 'danger'
                                        }">

                                            ${b.AvailableCopies}
                                            /
                                            ${b.TotalCopies}

                                        </span>

                                    </td>

                                    <td>

                                        <code>
                                            ${b.Location || '—'}
                                        </code>

                                    </td>

                                    <td>

                                        ${
                                            b.AvailableCopies > 0

                                            ?

                                            `<button
                                                class="btn btn--primary btn--sm"
                                                onclick="issueLoan(${b.BookID}, '${String(b.Title).replace(/'/g, "\\'")}')">

                                                Issue Loan

                                            </button>`

                                            :

                                            `<button
                                                class="btn btn--ghost btn--sm"
                                                disabled>

                                                Unavailable

                                            </button>`
                                        }

                                    </td>

                                </tr>

                            `).join('')

                            :

                            `

                            <tr>

                                <td colspan="6"
                                    style="text-align:center;padding:32px;color:#607D9B;">

                                    No books found.

                                </td>

                            </tr>

                            `
                        }

                    </tbody>

                </table>

            </div>

        `;

    } catch (error) {

        console.error('Failed to load library books:', error);

        document.getElementById('booksTable').innerHTML = `

            <p style="text-align:center;padding:32px;color:#c62828;">

                Failed to load library catalogue.

            </p>

        `;

    }

}


// =========================================================
// Issue Book
// =========================================================

async function issueLoan(bookId, bookTitle) {

    const studentNumber = prompt(
        `Issue "${bookTitle}" to student.\nEnter Student Number:`
    );

    if (!studentNumber) {
        return;
    }

    const dueDate = new Date();

    dueDate.setDate(
        dueDate.getDate() + 14
    );

    try {

        await api.post('/library/loans', {

            bookId: bookId,
            studentNumber: studentNumber,
            dueDate: dueDate.toISOString().split('T')[0]

        });

        showToast(
            `Book issued to ${studentNumber}`,
            'success'
        );

        searchBooks();

    } catch (error) {

        console.error(
            'Failed to issue book:',
            error
        );

    }

}


// =========================================================
// Load Overdue Loans
// =========================================================

async function loadOverdueLoans() {

    try {

        const response = await api.get(
            '/library/overdue'
        );

        const loans = response.loans || [];

        document.getElementById('booksTable').innerHTML = `

            <div class="card">

                <div class="card__header">

                    <span
                        class="card__title"
                        style="color:var(--color-red);">

                        ■ Overdue Loans

                    </span>

                </div>

                <table class="data-table">

                    <thead>

                        <tr>

                            <th>Student</th>
                            <th>Book</th>
                            <th>Due Date</th>
                            <th>Days Overdue</th>
                            <th>Fine</th>
                            <th>Action</th>

                        </tr>

                    </thead>

                    <tbody>

                        ${
                            loans.length > 0

                            ?

                            loans.map(l => {

                                const dueDate = new Date(l.DueDate);

                                const today = new Date();

                                const daysOverdue = Math.max(
                                    0,
                                    Math.floor(
                                        (today - dueDate) /
                                        (1000 * 60 * 60 * 24)
                                    )
                                );

                                const studentName =
                                    `${l.FirstName || ''} ${l.LastName || ''}`.trim();

                                const fine =
                                    Number(l.FineDue || 0);

                                return `

                                    <tr>

                                        <td>

                                            ${studentName}

                                            <br>

                                            <code style="font-size:.75rem;">

                                                ${l.StudentNumber}

                                            </code>

                                        </td>

                                        <td>
                                            ${l.Title}
                                        </td>

                                        <td>

                                            ${dueDate.toLocaleDateString('en-GB')}

                                        </td>

                                        <td>

                                            <span class="badge badge--danger">

                                                ${daysOverdue} days

                                            </span>

                                        </td>

                                        <td
                                            style="font-weight:700;color:var(--color-red);">

                                            £${fine.toFixed(2)}

                                        </td>

                                        <td>

                                            <button
                                                class="btn btn--ghost btn--sm"
                                                onclick="processReturn(${l.LoanID})">

                                                Return

                                            </button>

                                        </td>

                                    </tr>

                                `;

                            }).join('')

                            :

                            `

                            <tr>

                                <td colspan="6"
                                    style="text-align:center;padding:32px;color:#607D9B;">

                                    No overdue loans found.

                                </td>

                            </tr>

                            `
                        }

                    </tbody>

                </table>

            </div>

        `;

    } catch (error) {

        console.error(
            'Failed to load overdue loans:',
            error
        );

        document.getElementById('booksTable').innerHTML = `

            <p style="text-align:center;padding:32px;color:#c62828;">

                Failed to load overdue loans.

            </p>

        `;

    }

}


// =========================================================
// Process Book Return
// =========================================================

async function processReturn(loanId) {

    try {

        await api.patch(
            `/library/loans/${loanId}/return`
        );

        showToast(
            'Book returned successfully',
            'success'
        );

        loadOverdueLoans();

    } catch (error) {

        console.error(
            'Failed to return book:',
            error
        );

    }

}