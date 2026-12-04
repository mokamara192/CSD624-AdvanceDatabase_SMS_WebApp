// =========================================================
// API CONFIGURATION
// =========================================================

const API_BASE = 'http://localhost:3000/api';


// =========================================================
// CENTRAL API FETCH FUNCTION
// =========================================================

async function apiFetch(endpoint, options = {}) {

    const token = localStorage.getItem('sms_token');

    const config = {
        headers: {
            'Content-Type': 'application/json',

            ...(token
                ? {
                    'Authorization': `Bearer ${token}`
                }
                : {})
        },

        ...options
    };

    try {

        const response = await fetch(
            `${API_BASE}${endpoint}`,
            config
        );

        // -------------------------------------------------
        // Authentication failure
        // -------------------------------------------------

        if (response.status === 401) {

            localStorage.removeItem('sms_token');
            localStorage.removeItem('sms_user');

            window.location.href = '/index.html';

            return;
        }


        // -------------------------------------------------
        // Read response
        // -------------------------------------------------

        const data = await response.json();


        // -------------------------------------------------
        // API error
        // -------------------------------------------------

        if (!response.ok) {

            throw new Error(
                data.error || `HTTP ${response.status}`
            );
        }


        return data;

    } catch (error) {

        console.error(
            `API error [${endpoint}]:`,
            error
        );

        showToast(
            error.message || 'An error occurred',
            'error'
        );

        throw error;
    }
}


// =========================================================
// API CONVENIENCE METHODS
// =========================================================

const api = {

    get: function (url) {
        return apiFetch(url);
    },

    post: function (url, body) {
        return apiFetch(url, {
            method: 'POST',
            body: JSON.stringify(body)
        });
    },

    put: function (url, body) {
        return apiFetch(url, {
            method: 'PUT',
            body: JSON.stringify(body)
        });
    },

    patch: function (url, body) {
        return apiFetch(url, {
            method: 'PATCH',
            body: JSON.stringify(body)
        });
    },

    delete: function (url) {
        return apiFetch(url, {
            method: 'DELETE'
        });
    }

};


// =========================================================
// TOAST NOTIFICATION
// =========================================================

function showToast(message, type = 'info') {

    const toast = document.createElement('div');

    toast.className = `toast toast--${type}`;

    toast.textContent = message;

    document.body.appendChild(toast);


    setTimeout(function () {

        toast.classList.add('toast--show');

    }, 10);


    setTimeout(function () {

        toast.classList.remove('toast--show');

        setTimeout(function () {

            toast.remove();

        }, 300);

    }, 3500);
}