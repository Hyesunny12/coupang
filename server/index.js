require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const express = require('express');
const cors = require('cors');
const path = require('path');
const { closeBrowser } = require('./services/scraper');

const app = express();
const PORT = process.env.PORT || 4000;

// 미들웨어
app.use(cors());
app.use(express.json());

// X-User-Name 헤더 한글 디코딩
app.use((req, res, next) => {
  if (req.headers['x-user-name']) {
    try {
      req.headers['x-user-name'] = decodeURIComponent(req.headers['x-user-name']);
    } catch {}
  }
  next();
});

// API 라우트
app.use('/api/scrape', require('./routes/scrape'));
app.use('/api/rounds', require('./routes/rounds'));
app.use('/api/items', require('./routes/items'));
app.use('/api/categories', require('./routes/categories'));
app.use('/api/defaults', require('./routes/defaults'));
app.use('/api/settings', require('./routes/settings'));
app.use('/api/participations', require('./routes/participations'));
app.use('/api/members', require('./routes/members'));

// React 빌드 정적 파일 서빙
const buildPath = path.join(__dirname, '..', 'build');
app.use(express.static(buildPath));

// SPA 폴백 — API 경로가 아닌 모든 요청을 index.html로
app.get('*path', (req, res) => {
  res.sendFile(path.join(buildPath, 'index.html'));
});

const server = app.listen(PORT, () => {
  console.log(`서버가 포트 ${PORT}에서 실행 중입니다`);
});

// 종료 시 브라우저 정리
process.on('SIGINT', async () => {
  await closeBrowser();
  server.close(() => process.exit(0));
});

process.on('SIGTERM', async () => {
  await closeBrowser();
  server.close(() => process.exit(0));
});

module.exports = app;
