function timestamp(){ return new Date().toLocaleTimeString(); }

function appendPatternLog(text){
  const el = document.getElementById('patternLog');
  el.innerHTML += `[${timestamp()}] ${text}\n`;
  el.scrollTop = el.scrollHeight;
}

function showNotification(msg){
  const bar=document.getElementById('notifyBar');
  const div=document.createElement('div');
  div.className='notify';
  div.innerText=msg;
  bar.appendChild(div);
  setTimeout(()=>{ try{ div.remove(); } catch(e){} },5000);
  // also log to pattern log
  appendPatternLog(msg);
}

async function parseItems(text){
  return text.split(',').map(s=>s.trim()).filter(Boolean).map(p=>{
    const [name,qty]=p.split(':').map(x=>x.trim());
    return {name, qty:Number(qty)||1};
  });
}

async function placeOrder(){
  appendPatternLog('Frontend → Place Order button clicked');
  const customer=document.getElementById('customer').value;
  const itemsText=document.getElementById('items').value;
  const strategy=document.getElementById('strategy').value;
  const items=await parseItems(itemsText);

  const res=await fetch('/api/order',{
    method:'POST',
    headers:{'Content-Type':'application/json'},
    body:JSON.stringify({customer,items,strategy})
  });
  const data=await res.json();
  if(data.success){
    showNotification('✅ Order Placed Successfully (Command + Strategy: '+strategy+')');
    appendPatternLog('Command → PlaceOrderCommand executed');
    appendPatternLog('Strategy → '+strategy+' applied (Fee = '+data.order.fee+')');
    // Observer notification logged when server notifies via WebSocket to agent(s)
    refreshOrders();
  } else {
    showNotification('❌ Error: '+data.message);
  }
}

async function refreshOrders(){
  const res=await fetch('/api/orders');
  const orders=await res.json();
  const ul=document.getElementById('ordersList');
  ul.innerHTML='';
  orders.forEach(o=>{
    const li=document.createElement('li');
    li.innerHTML=`<strong>#${o.id}</strong> ${o.customer} — ${o.status} — Fee: ${o.fee} <button data-id="${o.id}" class="cancelBtn">Cancel</button>`;
    ul.appendChild(li);
  });

  document.querySelectorAll('.cancelBtn').forEach(b=>b.onclick=async ev=>{
    const id=ev.target.dataset.id;
    appendPatternLog('Frontend → Cancel button clicked (Order #'+id+')');
    const res=await fetch('/api/order/'+id+'/cancel',{method:'POST'});
    const data=await res.json();
    if(data.success){
      showNotification('⚠️ Order Cancelled (Command)');
      appendPatternLog('Command → CancelOrderCommand executed (Order #'+id+')');
      refreshOrders();
    } else showNotification('❌ Error: '+data.message);
  });
}

let agentSocket;
function connectAgent(){
  if(agentSocket && agentSocket.readyState===WebSocket.OPEN) return;
  agentSocket=new WebSocket((location.protocol==='https:'?'wss://':'ws://')+location.host);
  const log=document.getElementById('agentLog');
  agentSocket.onopen=()=>{
    agentSocket.send(JSON.stringify({type:'subscribe',event:'order:new'}));
    log.innerHTML+='<div>Observer Subscribed: order:new</div>';
    appendPatternLog('Frontend → Agent connected and subscribed (order:new)');
    showNotification('📡 Observer Subscribed: Listening for new orders');
  };
  agentSocket.onmessage=(m)=>{
    const msg=JSON.parse(m.data);
    log.innerHTML+=`<div><strong>Event:</strong> ${msg.event} <pre>${JSON.stringify(msg.payload)}</pre></div>`;
    appendPatternLog('Observer → Notified delivery agents ('+msg.event+')');
    showNotification('🔔 Event: '+msg.event);
    log.scrollTop=log.scrollHeight;
  };
  agentSocket.onclose=()=> {
    appendPatternLog('Frontend → Agent socket closed');
    showNotification('🔕 Agent disconnected');
  };
}

window.addEventListener('DOMContentLoaded',()=>{
  document.getElementById('placeBtn').onclick=placeOrder;
  document.getElementById('refreshBtn').onclick=refreshOrders;
  document.getElementById('connectAgentBtn').onclick=connectAgent;
  refreshOrders();
});
