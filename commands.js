const { computeFee } = require('./strategies');
const { notify } = require('./observer');

class PlaceOrderCommand {
  constructor(orderStore, orderData) { this.orderStore = orderStore; this.orderData = orderData; }
  execute() {
    const id = ++this.orderStore.lastId;
    const fee = computeFee(this.orderData.strategy, this.orderData);
    const order = {
      id,
      customer: this.orderData.customer,
      items: this.orderData.items,
      status: 'PLACED',
      fee,
      createdAt: new Date().toISOString()
    };
    this.orderStore.orders[id] = order;
    console.log('[Command] PlaceOrderCommand executed with strategy:', this.orderData.strategy, 'fee:', fee);
    // Notify observers (delivery agents)
    notify('order:new', order);
    // For server-side pattern log clients (if any), also notify update events
    return order;
  }
}

class CancelOrderCommand {
  constructor(orderStore, orderId) { this.orderStore = orderStore; this.orderId = orderId; }
  execute() {
    const ord = this.orderStore.orders[this.orderId];
    if (!ord) throw new Error('Order not found');
    if (ord.status === 'DELIVERED') throw new Error('Cannot cancel delivered order');
    ord.status = 'CANCELLED';
    ord.cancelledAt = new Date().toISOString();
    console.log('[Command] CancelOrderCommand executed for order:', this.orderId);
    notify('order:cancelled', ord);
    return ord;
  }
}

class UpdateOrderCommand {
  constructor(orderStore, orderId, updates) { this.orderStore = orderStore; this.orderId = orderId; this.updates = updates; }
  execute() {
    const ord = this.orderStore.orders[this.orderId];
    if (!ord) throw new Error('Order not found');
    Object.assign(ord, this.updates);
    ord.updatedAt = new Date().toISOString();
    console.log('[Command] UpdateOrderCommand executed for order:', this.orderId);
    notify('order:updated', ord);
    return ord;
  }
}

module.exports = { PlaceOrderCommand, CancelOrderCommand, UpdateOrderCommand };
