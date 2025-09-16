let subscribers = {
  'order:new': [],
  'order:cancelled': [],
  'order:updated': []
};

function subscribe(event, ws) {
  if (!subscribers[event]) subscribers[event] = [];
  subscribers[event].push(ws);
}

function unsubscribeAll(ws) {
  Object.keys(subscribers).forEach(evt => {
    subscribers[evt] = subscribers[evt].filter(s => s !== ws);
  });
}

function notify(event, payload) {
  const arr = subscribers[event] || [];
  arr.forEach(ws => {
    try {
      if (ws.readyState === ws.OPEN) {
        ws.send(JSON.stringify({ event, payload }));
      }
    } catch (e) { /* ignore send errors */ }
  });
}

module.exports = { subscribe, unsubscribeAll, notify };
