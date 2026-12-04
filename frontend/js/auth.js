// =========================================================
// LOGIN
// =========================================================

async function handleLogin(event) {

    event.preventDefault();

    const btn = document.getElementById('loginBtn');
    const errBox = document.getElementById('loginError');

    btn.disabled = true;
    btn.textContent = 'Signing in…';
    errBox.style.display = 'none';

    const username =
        document.getElementById('loginUsername').value.trim();

    const password =
        document.getElementById('loginPassword').value;

    try {

        const response = await fetch(
            'http://localhost:3000/api/auth/login',
            {
                method: 'POST',

                headers: {
                    'Content-Type': 'application/json'
                },

                body: JSON.stringify({
                    username: username,
                    password: password
                })
            }
        );


        // -------------------------------------------------
        // Read server response as text first
        // -------------------------------------------------

        const responseText = await response.text();

        console.log(
            'Login HTTP status:',
            response.status
        );

        console.log(
            'Login response:',
            responseText
        );


        // -------------------------------------------------
        // Convert response to JSON safely
        // -------------------------------------------------

        let data;

        try {

            data = JSON.parse(responseText);

        } catch (error) {

            console.error(
                'JSON parsing error:',
                error
            );

            throw new Error(
                'Server returned an invalid response: ' +
                responseText
            );
        }


        // -------------------------------------------------
        // Check login response
        // -------------------------------------------------

        if (!response.ok || data.error) {

            throw new Error(
                data.error ||
                'Invalid username or password'
            );
        }


        // -------------------------------------------------
        // Make sure token was returned
        // -------------------------------------------------

        if (!data.token) {

            throw new Error(
                'Login response did not contain an authentication token.'
            );
        }


        // -------------------------------------------------
        // Save login information
        // -------------------------------------------------

        localStorage.setItem(
            'sms_token',
            data.token
        );


        localStorage.setItem(
            'sms_user',
            JSON.stringify(data.user)
        );


        console.log(
            'Login successful:',
            data.user
        );


        // -------------------------------------------------
        // Go to dashboard
        // -------------------------------------------------

        window.location.href = '/dashboard.html';


    } catch (error) {

        console.error(
            'Login error:',
            error
        );

        errBox.textContent =
            error.message ||
            'Invalid username or password';

        errBox.style.display = 'block';


    } finally {

        btn.disabled = false;

        btn.textContent = 'Sign In';
    }
}


// =========================================================
// AUTHENTICATION GUARD
// =========================================================

function requireAuth() {

    const token =
        localStorage.getItem('sms_token');


    if (!token) {

        window.location.href = '/index.html';

        return false;
    }


    // -----------------------------------------------------
    // Display current username
    // -----------------------------------------------------

    const user =
        JSON.parse(
            localStorage.getItem('sms_user') || '{}'
        );


    const currentUser =
        document.getElementById('currentUser');


    if (currentUser) {

        currentUser.textContent =
            user.fullName ||
            user.username ||
            'User';
    }


    return true;
}


// =========================================================
// LOGOUT
// =========================================================

function logout() {

    localStorage.removeItem('sms_token');

    localStorage.removeItem('sms_user');

    window.location.href = '/index.html';
}


// =========================================================
// RUN AUTH GUARD ON PROTECTED PAGES
// =========================================================

if (
    !window.location.pathname.endsWith('index.html') &&
    !window.location.pathname.endsWith('/')
) {

    requireAuth();
}