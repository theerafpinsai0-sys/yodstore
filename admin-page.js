async function admin(){
  if(!me){
    location.hash="auth";
    return;
  }
  // ดึงโปรไฟล์ใหม่ทุกครั้งเพื่อเช็คสิทธิ์
  try{
    const r=await SB.from("ys_profiles").select("*").eq("id",me.id).maybeSingle();
    if(r.data) prof=r.data;
  }catch(e){}
  if(!prof || !prof.is_admin){
    $("#app").innerHTML=`<h2 class="sec">แอดมิน</h2><div class="box c"><p>บัญชีนี้ยังไม่มีสิทธิ์แอดมิน</p><p class="mu">username: ${esc(prof&&prof.username||"-")} · is_admin: ${String(!!(prof&&prof.is_admin))}</p><button class="btn" data-act="x" onclick="location.hash='home'">กลับหน้าแรก</button></div>`;
    return;
  }
  const {data:stats,error}=await SB.rpc("ys_key_stats");
  if(error){
    $("#app").innerHTML=`<h2 class="sec">แอดมิน · เติมคีย์</h2><div class="box c mu">${esc(error.message)}</div>`;
    return;
  }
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
  try{ if($("#d")) $("#d").classList.remove("on"); }catch(err){}
  try{ history.replaceState(null,"","#admin"); }catch(err){ location.hash="admin"; }
  if(typeof showLoad==="function") showLoad();
  try{ await admin(); }
  catch(err){ toast(String(err&&err.message||err)); }
  finally{ if(typeof hideLoad==="function") hideLoad(); }
}
(function(){
  function onHash(e){
    if((location.hash||"").replace(/^#/,"")==="admin"){
      if(e&&e.stopImmediatePropagation) e.stopImmediatePropagation();
      goAdmin();
    }
  }
  window.addEventListener("hashchange", onHash, true);
  document.addEventListener("click", function(e){
    var a=e.target.closest && e.target.closest('a[href="#admin"]');
    if(a){ goAdmin(e); return; }
    var t=e.target.closest && e.target.closest("[data-act]");
    if(!t) return;
    var act=t.dataset.act;
    if(act==="fillkeys"){ e.preventDefault(); openFillKeys(+t.dataset.id, t.dataset.n); }
    if(act==="savekeys"){ e.preventDefault(); saveKeys(+t.dataset.id); }
  }, true);
  // patch drawer
  if(typeof drawer==="function"){
    var oldDrawer=drawer;
    drawer=function(){
      oldDrawer();
      try{
        if(prof && prof.is_admin){
          var mid=document.querySelector("#dm .mid");
          if(mid && !mid.querySelector('a[href="#admin"]')){
            var a=document.createElement("a");
            a.className="mi";
            a.href="#admin";
            a.innerHTML=(typeof ic==="function"?ic("box"):"")+" แอดมิน · เติมคีย์";
            a.addEventListener("click", goAdmin);
            var lbl=[].slice.call(mid.querySelectorAll(".lbl")).find(function(x){return x.textContent.indexOf("บัญชี")>=0;});
            if(lbl){
              var ref=lbl.nextElementSibling;
              while(ref && ref.classList.contains("mi")) ref=ref.nextElementSibling;
              mid.insertBefore(a, ref);
            }else mid.appendChild(a);
          }
        }
      }catch(err){}
    };
  }
  if((location.hash||"").replace(/^#/,"")==="admin"){
    setTimeout(function(){ goAdmin(); }, 100);
  }
})();
