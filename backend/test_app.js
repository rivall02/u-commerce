const express = require('express');
const cors = require('cors');
const app = express();
const port = 3002; // Use a different port to avoid conflict

app.use(cors());
app.use(express.json());

app.get('/', (req, res) => {
  res.send('Test app is running!');
});

app.post('/test', (req, res) => {
  console.log('Received POST request to /test');
  console.log('Request body:', req.body);
  res.json({ message: 'Test POST successful from JS app!', body: req.body });
});

app.listen(port, () => {
  console.log(`Test app listening at http://localhost:${port}`);
});
