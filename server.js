const express = require('express');
const bodyParser = require('body-parser');
const http = require('http');
const WebSocket = require('ws');

const { PlaceOrderCommand, CancelOrderCommand, UpdateOrderCommand } = require('./commands');
const { subscribe, unsubscribeAll } = require('./observer');

const app = express();
app.use(bodyParser.json());
app.use(express.static('public'));

// In-memory order store
const orderStore = { lastId: 0, orders: {} };

// REST endpoints — these act as invoker/controllers which create commands
app.post('/api/order', (req, res) => {
  try {
    const { customer, items, strategy } = req.body;
    const cmd = new PlaceOrderCommand(orderStore, { customer, items, strategy });
    const order = cmd.execute();
    res.json({ success: true, order });
  } catch (e) {
    res.status(400).json({ success: false, message: e.message });
  }
});

app.post('/api/order/:id/cancel', (req, res) => {
  try {
    const id = Number(req.params.id);
    const cmd = new CancelOrderCommand(orderStore, id);
    const order = cmd.execute();
    res.json({ success: true, order });
  } catch (e) {
    res.status(400).json({ success: false, message: e.message });
  }
});

app.post('/api/order/:id/update', (req, res) => {
  try {
    const id = Number(req.params.id);
    const updates = req.body;
    const cmd = new UpdateOrderCommand(orderStore, id, updates);
    const order = cmd.execute();
    res.json({ success: true, order });
  } catch (e) {
    res.status(400).json({ success: false, message: e.message });
  }
});

app.get('/api/orders', (req, res) => {
  res.json(Object.values(orderStore.orders));
});

const server = http.createServer(app);
const wss = new WebSocket.Server({ server });

wss.on('connection', (ws, req) => {
  ws.on('message', (raw) => {
    let msg;
    try { msg = JSON.parse(raw); } catch (e) { return; }
    if (msg.type === 'subscribe' && msg.event) {
      subscribe(msg.event, ws);
      ws.send(JSON.stringify({ event: 'subscribed', payload: { event: msg.event } }));
    }
  });

  ws.on('close', () => unsubscribeAll(ws));
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log(`Server started on http://localhost:${PORT}`));
