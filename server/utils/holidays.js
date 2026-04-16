const FIXED_HOLIDAYS = [
  '01-01', // 신정
  '03-01', // 삼일절
  '05-05', // 어린이날
  '06-06', // 현충일
  '08-15', // 광복절
  '10-03', // 개천절
  '10-09', // 한글날
  '12-25', // 크리스마스
];

// 음력 기반 공휴일 (양력 변환 — 매년 달라지므로 연도별로 관리)
// 설날(음력 1/1 ±1), 부처님오신날(음력 4/8), 추석(음력 8/15 ±1)
const LUNAR_HOLIDAYS = {
  2025: ['01-28', '01-29', '01-30', '05-05', '10-05', '10-06', '10-07'],
  2026: ['02-16', '02-17', '02-18', '05-24', '09-24', '09-25', '09-26'],
  2027: ['02-06', '02-07', '02-08', '05-13', '10-13', '10-14', '10-15'],
  2028: ['01-25', '01-26', '01-27', '05-02', '10-01', '10-02', '10-03'],
};

function isHoliday(date) {
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  const mmdd = `${mm}-${dd}`;

  if (FIXED_HOLIDAYS.includes(mmdd)) return true;

  const year = date.getFullYear();
  const lunar = LUNAR_HOLIDAYS[year];
  if (lunar && lunar.includes(mmdd)) return true;

  return false;
}

function isBusinessDay(date) {
  const day = date.getDay();
  if (day === 0 || day === 6) return false; // 주말
  if (isHoliday(date)) return false;
  return true;
}

function getNextBusinessDay(date) {
  const next = new Date(date);
  next.setDate(next.getDate() + 1);
  while (!isBusinessDay(next)) {
    next.setDate(next.getDate() + 1);
  }
  return next;
}

function getFirstBusinessDay(year, month) {
  // month: 1-based
  const date = new Date(year, month - 1, 1);
  while (!isBusinessDay(date)) {
    date.setDate(date.getDate() + 1);
  }
  return date;
}

module.exports = { isBusinessDay, getNextBusinessDay, getFirstBusinessDay };
