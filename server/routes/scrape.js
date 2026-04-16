const express = require('express');
const router = express.Router();
const { searchProducts } = require('../services/scraper');

// POST /api/scrape — 키워드로 네이버 쇼핑 검색
router.post('/', async (req, res) => {
  try {
    console.log('검색 요청 body:', JSON.stringify(req.body));
    const { keyword, url } = req.body;

    const searchKeyword = keyword || url;
    if (!searchKeyword) {
      return res.status(400).json({ success: false, error: '검색어를 입력해주세요' });
    }

    // 쿠팡 결과 우선, 없으면 전체 결과
    let results = await searchProducts(searchKeyword, 10, '쿠팡');
    if (results.length === 0) {
      results = await searchProducts(searchKeyword, 10, null);
    }
    res.json({ success: true, data: results });
  } catch (err) {
    console.error('검색 오류:', err.message);
    res.status(500).json({ success: false, error: err.message });
  }
});

module.exports = router;
