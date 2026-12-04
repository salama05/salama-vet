const axios = require('axios');

async function test() {
    try {
        const res = await axios.post('http://localhost:5000/api/auth/register', {
            username: 'test_' + Date.now(),
            password: 'password123',
            role: 'admin'
        });
        console.log('SUCCESS:', res.data);
    } catch (error) {
        console.error('ERROR:', error.response ? error.response.status : error.message);
        if (error.response) console.error('BODY:', error.response.data);
    }
}

test();
