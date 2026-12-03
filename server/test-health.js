const http = require('http');
const app = require('./src/app');

// Start temporary test server on port 5001 to avoid any port conflicts
const server = http.createServer(app);

server.listen(5001, () => {
  console.log('Test server running on port 5001');

  http.get('http://localhost:5001/api/v1/health', (res) => {
    let data = '';
    res.on('data', (chunk) => { data += chunk; });
    res.on('end', () => {
      console.log('Health Check Response Status:', res.statusCode);
      console.log('Health Check Response Body:', data);
      
      const parsed = JSON.parse(data);
      if (parsed.success && parsed.data.status === 'healthy') {
        console.log('TEST PASSED: Health probe responded successfully!');
        server.close(() => process.exit(0));
      } else {
        console.error('TEST FAILED: Unexpected response', parsed);
        server.close(() => process.exit(1));
      }
    });
  }).on('error', (err) => {
    console.error('TEST FAILED: HTTP request error', err.message);
    server.close(() => process.exit(1));
  });
});
