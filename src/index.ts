const express = require('express');
const travelRouter = require('./routes/travel');
require('dotenv/config');
const cors = require('cors');

const app = express();
const port = process.env.PORT;

// app.use(cors()) //后端解决跨域
app.use(express.json()) // 解析 JSON 请求体
app.use(express.urlencoded({ extended: true })) // 解析 URL-encoded 请求体

/** 创建一个心跳接口 */
// app.get('/api/heartbeat', (req, res) => {
//   console.log('req', req.query)
//   // res.send('OK');
//   res.json({ status: 'OK', message: 'Server is alive' });
// });

// 使用旅行路由
app.use('/api/travel', travelRouter);

app.use((err: any, req: any, res: any, next: any) => {
  console.error('Error:', err);
  res.status(500).json({ success: false, error: '服务器内部错误' });
});

app.listen(port, () => {
  console.log(`Server is running on http://localhost:${port}`);
});