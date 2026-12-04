
// =========================================================
// Fees Module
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
// Search Student Fees
// =========================================================

async function searchFeeStudent() {

    const q =
        document.getElementById('feeStudentSearch').value.trim();

    if (q.length < 2) {

        document.getElementById('feeStudentResult').innerHTML = `

            <p
                style="
                    text-align:center;
                    padding:32px;
                    color:#607D9B;
                ">

                Search for a student to view fee information.

            </p>

        `;

        return;

    }

    try {

        const data = await api.get(
            `/fees/student-balance?search=${encodeURIComponent(q)}`
        );

        renderFeeBalance(data);

    } catch (error) {

        console.error(
            'Failed to search student fees:',
            error
        );

        document.getElementById('feeStudentResult').innerHTML = `

            <p
                style="
                    text-align:center;
                    padding:32px;
                    color:#c62828;
                ">

                Failed to load student fee information.

            </p>

        `;

    }

}


// =========================================================
// Render Fee Balance
// =========================================================

function renderFeeBalance(data) {

    const container =
        document.getElementById('feeStudentResult');

    if (!data.length) {

        container.innerHTML = `

            <p
                style="
                    text-align:center;
                    padding:32px;
                    color:#607D9B;
                ">

                No students found

            </p>

        `;

        return;

    }


    container.innerHTML = data.map(s => `

        <div
            class="card"
            style="margin-bottom:12px;">

            <div class="card__header">

                <div>

                    <span
                        style="
                            font-weight:700;
                            font-size:1rem;
                        ">

                        ${s.StudentName}

                    </span>

                    <code
                        style="
                            font-size:.8rem;
                            color:#607D9B;
                            margin-left:8px;
                        ">

                        ${s.StudentNumber}

                    </code>

                    <span
                        class="badge badge--info"
                        style="margin-left:8px;">

                        ${s.ProgrammeLevel}

                    </span>

                </div>

                <span
                    class="badge badge--${
                        s.BalanceOwing > 0
                            ? 'danger'
                            : 'success'
                    }">

                    ${
                        s.BalanceOwing > 0

                        ? `£${Number(s.BalanceOwing).toFixed(2)} outstanding`

                        : 'Fully paid ✓'
                    }

                </span>

            </div>


            <table
                class="data-table"
                style="margin-top:12px;">

                <thead>

                    <tr>

                        <th>Fee Type</th>
                        <th>Amount Due</th>
                        <th>Paid</th>
                        <th>Balance</th>
                        <th>Action</th>

                    </tr>

                </thead>

                <tbody>

                    ${s.fees.map(f => `

                        <tr>

                            <td>
                                ${f.FeeType}
                            </td>

                            <td>
                                £${Number(f.FeeDue).toFixed(2)}
                            </td>

                            <td
                                style="
                                    color:var(--color-green);
                                    font-weight:600;
                                ">

                                £${Number(f.AmountPaid).toFixed(2)}

                            </td>

                            <td
                                style="
                                    color:${
                                        f.Balance > 0
                                            ? 'var(--color-red)'
                                            : 'var(--color-green)'
                                    };
                                    font-weight:700;
                                ">

                                £${Number(f.Balance).toFixed(2)}

                            </td>

                            <td>

                                ${
                                    f.Balance > 0

                                    ?

                                    `<button
                                        class="btn btn--primary btn--sm"
                                        onclick="recordPayment(${s.StudentID},${f.FeeID},${f.Balance})">

                                        Pay £${Number(f.Balance).toFixed(2)}

                                    </button>`

                                    :

                                    '<span class="badge badge--success">Cleared</span>'
                                }

                            </td>

                        </tr>

                    `).join('')}

                </tbody>

            </table>

        </div>

    `).join('');

}


// =========================================================
// Record Payment
// =========================================================

async function recordPayment(
    studentId,
    feeId,
    balanceOwing
) {

    const amount = parseFloat(
        prompt(
            `Payment amount (balance: £${Number(balanceOwing).toFixed(2)}):`
        )
    );

    if (
        isNaN(amount) ||
        amount <= 0
    ) {

        return;

    }


    const method = prompt(
        'Payment method: 1=BankTransfer 2=Card 3=Bursary 4=Cash'
    );


    const methods = {
        '1': 'BankTransfer',
        '2': 'Card',
        '3': 'Bursary',
        '4': 'Cash'
    };


    try {

        await api.post(
            '/fees/payments',
            {
                studentId,
                feeId,
                amountPaid: amount,
                paymentMethod:
                    methods[method] || 'Card'
            }
        );


        showToast(
            `Payment of £${amount.toFixed(2)} recorded`,
            'success'
        );


        document
            .getElementById('feeStudentSearch')
            .dispatchEvent(
                new Event('input')
            );

    } catch (error) {

        console.error(
            'Failed to record payment:',
            error
        );

    }

}
