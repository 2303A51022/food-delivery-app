function StandardStrategy(order) {
  const base = 30;
  const perItem = 10;
  const itemsCount = order.items.reduce((s, it) => s + (it.qty || 1), 0);
  return base + perItem * itemsCount;
}

function ExpressStrategy(order) {
  const base = 50;
  const perItem = 15;
  const itemsCount = order.items.reduce((s, it) => s + (it.qty || 1), 0);
  return base + perItem * itemsCount;
}

function FreeStrategy(order) {
  return 0;
}

function computeFee(strategyName, order) {
  switch ((strategyName || '').toLowerCase()) {
    case 'express': return ExpressStrategy(order);
    case 'free': return FreeStrategy(order);
    case 'standard':
    default: return StandardStrategy(order);
  }
}

module.exports = { computeFee };
