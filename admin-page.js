
async function admin(){
  if(!prof?.is_admin){location.hash="home";return toast("ไม่มีสิทธิ์แอดมิน");}
  const {data:stats,error}=await SB.rpc("ys_key_stats");
  if(error){toast(error.message);return}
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
}
async function openFillKeys(id,name){
  modal(`<div class="cm-hd"><h3>เติมคีย์ · ${esc(name)}</h3><button class="ic" data-act="x">${ic("close")}</button></div>
    <small class="mu">วางคีย์ทีละบรรทัด</small>
    <textarea id="kc" rows="10" style="width:100%;margin:8px 0;padding:12px;border-radius:12px;border:1px solid var(--line);background:var(--in);color:var(--tx);font-family:monospace;font-size:13px;resize:vertical" placeholder="KEY-XXXX-1&#10;KEY-XXXX-2"></textarea>
    <div class="cm-btns">
      <button class="btn o" data-act="x">ยกเลิก</button>
      <button class="btn" data-act="savekeys" data-id="${id}">บันทึกคีย์</button>
    </div>`);
}
async function saveKeys(id){
  const raw=($("#kc")?.value||"").split(/\r?\n/).map(s=>s.trim()).filter(Boolean);
  if(!raw.length)return toast("ยังไม่มีคีย์");
  const btn=document.querySelector('[data-act="savekeys"]');
  if(btn){btn.disabled=true;btn.innerHTML=`<span class="spin spin-sm"></span>กำลังบันทึก...`}
  const {data,error}=await SB.rpc("ys_add_keys",{p_product:id,p_codes:raw});
  if(error){toast(error.message);if(btn){btn.disabled=false;btn.textContent="บันทึกคีย์"}return}
  $("#m").classList.remove("on");
  toast("เพิ่มคีย์สำเร็จ "+data+" รายการ");
  admin();
}
(function(){
  const oldRoute = route;
  route = async function(){
    const h=(location.hash||"#home").slice(1);
    if(h==="admin"){
      if(!me){location.hash="auth";return}
      document.querySelectorAll("nav a[data-r]").forEach(a=>a.classList.remove("on"));
      $("#d").classList.remove("on");
      showLoad();
      try{await admin()}finally{hideLoad()}
      return;
    }
    return oldRoute();
  };
  const oldDrawer = drawer;
  drawer = function(){
    oldDrawer();
    if(prof?.is_admin){
      const mid = document.querySelector("#dm .mid");
      if(mid && !mid.querySelector('a[href="#admin"]')){
        const a=document.createElement("a");
        a.className="mi";
        a.href="#admin";
        a.innerHTML=`<i>${ic("box")}</i>แอดมิน · เติมคีย์`;
        const lbl=[...mid.querySelectorAll(".lbl")].find(x=>x.textContent.includes("บัญชี"));
        if(lbl&&lbl.nextSibling){mid.insertBefore(a, lbl.nextSibling.nextSibling||lbl.nextSibling)}
        else mid.appendChild(a);
      }
    }
  };
  document.addEventListener("click", e=>{
    const t=e.target.closest("[data-act]");
    if(!t)return;
    const a=t.dataset.act;
    if(a==="fillkeys")openFillKeys(+t.dataset.id,t.dataset.n);
    if(a==="savekeys")saveKeys(+t.dataset.id);
  });
})();
