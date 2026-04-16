// 네이버 쇼핑 검색 API 기반 상품 정보 조회

function parseQuantity(name) {
  if (!name) return null;
  const patterns = [
    /(\d+)\s*개입/, /(\d+)\s*입/, /(\d+)\s*개\b/,
    /x\s*(\d+)/i, /(\d+)\s*팩/, /(\d+)\s*봉지?/,
    /(\d+)\s*캔/, /(\d+)\s*병/, /(\d+)\s*매/, /(\d+)\s*포/,
    /(\d+)\s*ml/i, /(\d+)\s*[gG]/, /(\d+)\s*[lL]/,
  ];
  const matches = [];
  for (const p of patterns) {
    const m = name.match(p);
    if (m) matches.push(m[0]);
  }
  return matches.length > 0 ? matches.join(', ') : null;
}

// 쿠팡 URL에서 상품 제목을 추출하는 시도
function extractKeywordFromUrl(url) {
  try {
    const u = new URL(url);
    // 검색 쿼리 파라미터에서 키워드 추출
    const q = u.searchParams.get('q');
    if (q) return decodeURIComponent(q);
  } catch {}
  return null;
}

/**
 * 네이버 쇼핑 검색 API로 상품 검색
 * @param {string} keyword - 검색 키워드
 * @param {number} limit - 결과 수 (기본 5)
 * @returns {Array} 상품 목록
 */
async function searchProducts(keyword, limit = 5, mallFilter = '쿠팡') {
  const clientId = process.env.NAVER_CLIENT_ID;
  const clientSecret = process.env.NAVER_CLIENT_SECRET;

  if (!clientId || !clientSecret) {
    throw new Error('네이버 API 키가 설정되지 않았습니다');
  }

  // 쿠팡 결과만 가져오기 위해 더 많이 요청 후 필터링
  const fetchCount = mallFilter ? limit * 5 : limit;
  const encodedKeyword = encodeURIComponent(keyword);
  const apiUrl = `https://openapi.naver.com/v1/search/shop.json?query=${encodedKeyword}&display=${Math.min(fetchCount, 100)}&sort=sim`;

  const response = await fetch(apiUrl, {
    headers: {
      'X-Naver-Client-Id': clientId,
      'X-Naver-Client-Secret': clientSecret,
    },
  });

  if (!response.ok) {
    const text = await response.text().catch(() => '');
    console.error('네이버 API 오류:', response.status, text);
    throw new Error('네이버 쇼핑 검색에 실패했습니다');
  }

  const data = await response.json();

  if (!data.items || data.items.length === 0) {
    return [];
  }

  let items = data.items;

  // 쿠팡 결과만 필터링
  if (mallFilter) {
    items = items.filter((item) => item.mallName === mallFilter);
  }

  return items.slice(0, limit).map((item) => ({
    name: item.title.replace(/<[^>]*>/g, ''),
    price: parseInt(item.lprice, 10) || 0,
    image_url: item.image,
    quantity_info: parseQuantity(item.title.replace(/<[^>]*>/g, '')),
    link: item.link,
    mall_name: item.mallName,
    product_id: item.productId,
    category: `${item.category1}${item.category2 ? ' > ' + item.category2 : ''}`,
  }));
}

/**
 * 쿠팡 URL에서 상품 정보 추출 시도 (URL의 키워드로 네이버 검색)
 * fallback용 — 주로 직접 검색(searchProducts)을 사용
 */
async function scrapeCoupang(url) {
  const keyword = extractKeywordFromUrl(url);
  if (keyword) {
    const results = await searchProducts(keyword, 1);
    if (results.length > 0) return results[0];
  }
  throw new Error('SCRAPE_FAILED');
}

async function closeBrowser() {
  // 네이버 API 방식이라 정리할 것 없음
}

module.exports = { scrapeCoupang, searchProducts, closeBrowser };
