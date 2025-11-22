const https = require('https');

const username = '90640.1407';
const password = '4536214a-1212-4353-b1ea-51295f733f0c';
const apiUrl = 'https://sandbox.rest.paymentsapi.io';

// Function to make HTTPS requests
function makeRequest(url, method, headers, body) {
    return new Promise((resolve, reject) => {
        const req = https.request(url, {
            method: method,
            headers: headers
        }, (res) => {
            let data = '';
            res.on('data', (chunk) => data += chunk);
            res.on('end', () => resolve({ statusCode: res.statusCode, body: data }));
        });

        req.on('error', (e) => reject(e));
        if (body) req.write(body);
        req.end();
    });
}

async function findBusinessGuid() {
    console.log('Authenticating...');

    // 1. Login to get Access Token
    let loginResponse = await makeRequest('https://sandbox.rest.paymentsapi.io/api/login', 'POST', {
        'Content-Type': 'application/json',
        'Accept': 'application/json'
    }, JSON.stringify({
        "Username": username,
        "Password": password
    }));

    if (loginResponse.statusCode !== 200) {
        console.log('Login failed on /api/login:', loginResponse.statusCode, loginResponse.body);
        // Try another common path
        loginResponse = await makeRequest('https://sandbox.rest.paymentsapi.io/login', 'POST', {
            'Content-Type': 'application/json'
        }, JSON.stringify({ "Username": username, "Password": password }));
    }

    if (loginResponse.statusCode === 200) {
        const tokenData = JSON.parse(loginResponse.body);
        const token = tokenData.access_token;
        console.log('Got Access Token!');

        // Decode JWT to see if GUID is inside
        try {
            const payload = token.split('.')[1];
            const decoded = Buffer.from(payload, 'base64').toString();
            console.log('Token Payload:', decoded);
        } catch (e) {
            console.log('Could not decode token as JWT');
        }

        // 2. Try to get User/Business Details
        const endpoints = [
            '/businesses',
            '/v1/businesses',
            '/api/v1/businesses',
            '/users',
            '/api/users',
            '/api/account'
        ];

        for (const endpoint of endpoints) {
            console.log(`Trying ${endpoint}...`);
            const response = await makeRequest(apiUrl + endpoint, 'GET', {
                'Authorization': 'Bearer ' + token,
                'Accept': 'application/json'
            });

            if (response.statusCode === 200) {
                console.log(`Success on ${endpoint}:`, response.body);
            } else {
                console.log(`Failed on ${endpoint}: ${response.statusCode}`);
            }
        }
    } else {
        console.error('Could not log in. Please check credentials or auth URL.');
    }
}

findBusinessGuid();
