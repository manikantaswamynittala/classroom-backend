const http = require('http');

const testBackendAPI = () => {
  console.log('Testing Backend API Endpoints...');
  
  const options = {
    hostname: 'localhost',
    port: 5000,
    path: '/api/attendance/admin/stats',
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': 'Bearer test-token' // This will fail but should return 401, not 404
    }
  };

  const req = http.request(options, (res) => {
    console.log(`Status: ${res.statusCode}`);
    
    if (res.statusCode === 404) {
      console.log('❌ Backend server not running or routes not properly mounted');
      console.log('🚀 Please restart backend server: npm run dev');
    } else if (res.statusCode === 401) {
      console.log('✅ Backend server running and routes are accessible');
      console.log('🔐 Authentication working (401 is expected without valid token)');
    } else {
      console.log(`✅ Backend server responding with status: ${res.statusCode}`);
    }
    
    res.on('data', (chunk) => {
      console.log('Response:', chunk.toString());
    });
  });

  req.on('error', (err) => {
    console.log('❌ Error connecting to backend:', err.message);
    console.log('🚀 Please start backend server: npm run dev');
  });

  req.end();
};

testBackendAPI();
