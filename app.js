const $ = (id) => document.getElementById(id);
const messagesEl = $("messages"), welcomeEl = $("welcome"), input = $("messageInput");
let conversationId = localStorage.getItem("pocketAIConversation") || makeId();
let sending = false;
localStorage.setItem("pocketAIConversation", conversationId);

function makeId(){ return (crypto.randomUUID ? crypto.randomUUID() : "chat_"+Date.now()+"_"+Math.random().toString(36).slice(2)); }
function showToast(text){ const el=$("toast"); el.textContent=text; el.classList.add("show"); setTimeout(()=>el.classList.remove("show"),2600); }
function setWelcome(){ welcomeEl.style.display = messagesEl.children.length ? "none" : "block"; }
function addMessage(role, content, isError=false){
  const row=document.createElement("div"); row.className=`message ${role}${isError?" error":""}`;
  const avatar=document.createElement("div"); avatar.className="avatar"; avatar.textContent=role==="user"?"You":"✦";
  const body=document.createElement("div"); body.className="message-body"; body.textContent=content;
  row.append(avatar,body); messagesEl.append(row); setWelcome();
  $("chatArea").scrollTop=$("chatArea").scrollHeight;
  return row;
}
async function loadConversation(){
  messagesEl.innerHTML="";
  try{
    const r=await fetch(`/api/history/${encodeURIComponent(conversationId)}`);
    const data=await r.json();
    if(data.conversation) data.conversation.messages.forEach(m=>addMessage(m.role,m.content));
  }catch{showToast("Could not load saved chat.");}
  setWelcome(); loadHistoryList();
}
async function loadHistoryList(){
  try{
    const r=await fetch("/api/history"), data=await r.json(), list=$("historyList");
    list.innerHTML="";
    data.conversations.forEach(c=>{
      const b=document.createElement("button"); b.className="history-item"+(c.id===conversationId?" active":"");
      const s=document.createElement("span"); s.textContent=c.title||"New chat"; b.append("▤ ",s);
      b.onclick=()=>{conversationId=c.id;localStorage.setItem("pocketAIConversation",conversationId);loadConversation();$("sidebar").classList.remove("open");};
      list.append(b);
    });
  }catch{}
}
async function sendMessage(text){
  if(sending || !text.trim()) return;
  sending=true; $("sendBtn").disabled=true; input.value=""; resizeInput();
  addMessage("user",text.trim());
  const pending=addMessage("assistant","Thinking...",false); pending.querySelector(".message-body").classList.add("typing");
  const controller=new AbortController(); const timeout=setTimeout(()=>controller.abort(),90000);
  try{
    const response=await fetch("/api/chat",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({conversationId,message:text.trim()}),signal:controller.signal});
    const data=await response.json();
    pending.remove();
    if(!response.ok) addMessage("assistant",data.error||"Something went wrong. Please try again.",true);
    else addMessage("assistant",data.answer);
  }catch(err){
    pending.remove();
    addMessage("assistant",err.name==="AbortError"?"The request took too long. Please try again.":"Could not connect to the server. Make sure the app is running, then refresh.",true);
  }finally{
    clearTimeout(timeout); sending=false; $("sendBtn").disabled=false; input.focus(); loadHistoryList();
  }
}
function resizeInput(){input.style.height="auto";input.style.height=Math.min(input.scrollHeight,180)+"px";}
$("chatForm").addEventListener("submit",e=>{e.preventDefault();sendMessage(input.value);});
input.addEventListener("input",resizeInput);
input.addEventListener("keydown",e=>{if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();$("chatForm").requestSubmit();}});
$("newChat").onclick=()=>{conversationId=makeId();localStorage.setItem("pocketAIConversation",conversationId);messagesEl.innerHTML="";setWelcome();loadHistoryList();$("sidebar").classList.remove("open");input.focus();};
$("clearChat").onclick=async()=>{if(!confirm("Delete this conversation permanently?"))return;await fetch(`/api/history/${encodeURIComponent(conversationId)}`,{method:"DELETE"});messagesEl.innerHTML="";setWelcome();loadHistoryList();};
$("mobileMenu").onclick=()=>$("sidebar").classList.toggle("open");
document.querySelectorAll(".suggestion").forEach(b=>b.onclick=()=>sendMessage(b.dataset.prompt));
loadConversation();
