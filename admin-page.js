async function admin(){
  if(!me){location.hash="auth";return;}
  if(!prof?.is_admin){
    toast("ไม่มีสิทธิ์แอดมิน");
    location.hash="home";
    return;
  }
  const {data:stats,error}=await SB.rpc("ys_key_stats");
  if(error){toast(error.message);return;}
  const rows=(stats||[]).map(s=>`
    <div class="box">
      <div class="row"><b>${esc(s.name)}</b><span style="font-size:14px">คงเหลือ ${s.available} / ทั้งหมด ${s.total}</span></div>
      <small class="mu">ใช้แล้ว ${s.used} · stock บนสินค้า ${s.stock}</small>
      <div class="row" style="margin-top:10px;gap:8px">
        <button class="btn o" style="margin:0;width:auto;padding:8px 14px" data-act="fillkeys" data-id="${s.product_id}" data-n="${esc(s.name)}">เติมคีย์</button>
      </div>
    </div>`).join("")||'<p class="mu c">ยังไม่มีสินค้า</p>';
  $("#app").innerHTML=`<h2 class="sec">แอดมิน · เติมคีย์</h2>
    <div class="box"><small class="mu">วางคีย์ทีละบรรทัด ระบบจะบันทึกและอัปเดตสต็อกให้อัตโนมัติ คีย์ซ้ำจะถูกข้าม</small></div>
    ${rows}`;
  document.querySelectorAll("nav a[data-r]").forEach(a=>a.classList.remove("on"));
}
async function openFillKeys(id,name){
  modal(`<div class="cm-hd"><h3>เติมคีย์ · ${esc(name)}</h3><button class="ic" data-act="x">${ic("close")}</button></div>
    <small class="mu">วางคีย์ทีละบรรทัด</small>
    <textarea id="kc" rows="10" style="width:100%;margin:8px 0;padding:12px;border-radius:12px;border:1px solid var(--line);background:var(--in);color:var(--tx);font-family:monospace;font-size:13px;resize:vertical" placeholder="KEY-XXXX-1\nKEY-XXXX-2"></textarea>
    <div class="cm-btns">
      <button class="btn o" data-act="x">ยกเลิก</button>
      <button class="btn" data-act="savekeys" data-id="${id}">บันทึกคีย์</button>
    </div>`);
}
async function saveKeys(id){
  const raw=($("#kc")?.value||"").split(/\r?\n/).map(s=>s.trim()).filter(Boolean);
  if(!raw.length)return toast("ยังไม่มีคีย์");
  const btn=document.querySelector('[data-act="savekeys"]');
  if(btn){btn.disabled=true;btn.innerHTML=`<span class="spin spin-sm"></span>กำลังบันทึก...`;}
  const {data,error}=await SB.rpc("ys_add_keys",{p_product:id,p_codes:raw});
  if(error){toast(error.message);if(btn){btn.disabled=false;btn.textContent="บันทึกคีย์";}return;}
  $("#m").classList.remove("on");
  toast("เพิ่มคีย์สำเร็จ "+data+" รายการ");
  admin();
}
async function goAdmin(e){
  if(e){e.preventDefault();e.stopPropagation();}
  if($("#d")) $("#d").classList.remove("on");
  history.replaceState(null,"","#admin");
  showLoad();
  try{await admin();}finally{hideLoad();}
}
(function(){
  // intercept hash changes BEFORE old route handler
  window.addEventListener("hashchange",function(e){
    if((location.hash||"").slice(1)==="admin"){
      e.stopImmediatePropagation();
      goAdmin();
    }
  },true);
  // intercept clicks on admin links
  document.addEventListener("click",function(e){
    const a=e.target.closest('a[href="#admin"]');
    if(a){goAdmin(e);return;}
    const t=e.target.closest("[data-act]");
    if(!t)return;
    const act=t.dataset.act;
    if(act==="fillkeys"){e.preventDefault();openFillKeys(+t.dataset.id,t.dataset.n);}
    if(act==="savekeys"){e.preventDefault();saveKeys(+t.dataset.id);}
  },true);
  // patch drawer to show admin menu item
  const oldDrawer=drawer;
  drawer=function(){
    oldDrawer();
    if(prof&&prof.is_admin){
      const mid=document.querySelector("#dm .mid");
      if(mid&&!mid.querySelector('a[href="#admin"]')){
        const a=document.createElement("a");
        a.className="mi";
        a.href="#admin";
        a.innerHTML=`<i>${ic("box")}</i>แอดมิน · เติมคีย์`;
        a.addEventListener("click",goAdmin);
        const lbl=[...mid.querySelectorAll(".lbl")].find(x=>x.textContent.includes("บัญชี"));
        if(lbl){
          let ref=lbl.nextElementSibling;
          while(ref&&ref.classList.contains("mi")) ref=ref.nextElementSibling;
          mid.insertBefore(a,ref);
        }else mid.appendChild(a);
      }
    }
  };
  // if already on #admin when script loads
  if((location.hash||"").slice(1)==="admin"){
    setTimeout(function(){goAdmin();},50);
  }
})();
