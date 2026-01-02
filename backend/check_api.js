const axios = require('axios');

async function checkApi() {
    try {
        const res = await axios.get('http://localhost:3001/api/stats/dashboard');
        console.log("Status:", res.status);
        console.log("Keys:", Object.keys(res.data));
        console.log("Recent Contracts Length:", res.data.recentContracts?.length);
        if (res.data.recentContracts?.length > 0) {
            console.log("First Contract:", res.data.recentContracts[0]);
        }
    } catch (e) {
        console.error("Error:", e.message);
        if (e.response) {
            console.error("Data:", e.response.data);
        }
    }
}

checkApi();
