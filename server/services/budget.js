const db = require('../db/database');

function calculateBudget(roundId) {
  const settings = db.prepare('SELECT * FROM settings WHERE id = 1').get();
  const round = db.prepare('SELECT * FROM rounds WHERE id = ?').get(roundId);
  if (!round) return null;

  const items = db.prepare('SELECT * FROM items WHERE round_id = ?').all(roundId);
  const participations = db.prepare('SELECT * FROM participations WHERE round_id = ?').all(roundId);

  const totalBudget = round.total_budget;

  // 고정 간식 비용
  const defaultItemsCost = items
    .filter(i => i.type === 'default')
    .reduce((sum, i) => sum + (i.price * i.order_count), 0);

  // 참여 인원 수
  const participantsCount = participations
    .filter(p => p.status === 'participate')
    .length;

  // 배분 가능 예산
  const distributable = totalBudget - defaultItemsCost;

  // 1인당 몫
  const perPerson = participantsCount > 0
    ? Math.floor(distributable / participantsCount)
    : 0;

  // 현재 사용 금액 (confirmed 항목만)
  const confirmedCost = items
    .filter(i => i.type === 'confirmed')
    .reduce((sum, i) => sum + (i.price * i.order_count), 0);

  const used = confirmedCost + defaultItemsCost;

  return {
    total: totalBudget,
    defaultItemsCost,
    distributable,
    participantsCount,
    perPerson,
    used,
    remaining: totalBudget - used
  };
}

function getUserBudget(roundId, userName) {
  const budget = calculateBudget(roundId);
  if (!budget) return null;

  const userItems = db.prepare(
    "SELECT * FROM items WHERE round_id = ? AND registered_by = ? AND type = 'confirmed'"
  ).all(roundId, userName);

  const userUsed = userItems.reduce((sum, i) => sum + (i.price * i.order_count), 0);

  return {
    perPerson: budget.perPerson,
    used: userUsed,
    remaining: budget.perPerson - userUsed
  };
}

function determineItemType(roundId, userName, price, orderCount = 1) {
  const userBudget = getUserBudget(roundId, userName);
  if (!userBudget) return 'confirmed';

  const totalCost = price * orderCount;
  if (userBudget.remaining >= totalCost) {
    return 'confirmed';
  }
  return 'extra';
}

module.exports = { calculateBudget, getUserBudget, determineItemType };
