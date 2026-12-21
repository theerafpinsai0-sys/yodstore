var __adminBusy=false;
var __adminProduct=null; // product id
var __adminVariant=null; // '12 ชั่วโมง' | '1 วัน'
var __adminTab="all"; // all | avail | sold

function fmtDate(s){
  if(!s) return "-";
  try{
    return new Date(s).toLocaleString("th-TH",{dateStyle:"short",timeStyle:"short"});
  }catch(e){return String(s);}
}

function keyTable(rows, emptyMsg){
  if(!rows||!rows.length) return `<p class="mu c" style="padding:16px 0">${emptyMsg||"ไม่มีคีย์"}</p>`;
  return `<div style="overflow-x:auto">
    <table style="width:100%;border-collapse:collapse;font-size:13px">
      <thead>
        <tr style="text-align:left;color:var(--mu);border-bottom:1px solid var(--line)">
          <th style="padding:10px 6px;width:36px">#</th>
          <th style="padding:10px 6px">คีย์</th>
          <th style="padding:10px 6px">สถานะ</th>
          <th style="padding:10px 6px">ผู้ซื้อ</th>
          <th style="padding:10px 6px">วันที่ขาย</th>
        </tr>
      </thead>
      <tbody>
        ${rows.map(function(k,i){
          var st=k.used
            ? '<span style="color:#ff8a8a;background:#ff6b6b22;border:1px solid #ff6b6b44;padding:2px 8px;border-radius:99px;font-size:11px">ขายแล้ว</span>'
            : '<span style="color:#3dd68c;background:#1a3a2822;border:1px solid #3dd68c44;padding:2px 8px;border-radius:99px;font-size:11px">พร้อมขาย</span>';
          return `<tr style="border-bottom:1px solid var(--line)">
            <td style="padding:10px 6px;color:var(--mu)">${i+1}</td>
            <td style="padding:10px 6px;font-family:monospace;word-break:break-all">${esc(k.code)}</td>
            <td style="padding:10px 6px">${st}</td>
            <td style="padding:10px 6px">${k.used?esc(k.buyer||"-"):"-"}</td>
            <td style="padding:10px 6px;white-space:nowrap">${k.used?fmtDate(k.sold_at):"-"}</td>
          </tr>`;
        }).join("")}
      </tbody>
    </table>
  </div>`;
}

async function admin(){
  if(!me){ location.hash="auth"; return; }
  try{
    const r=await SB.from("ys_profiles").select("*").eq("id",me.id).maybeSingle();
    if(r.data) prof=r.data;
  }catch(e){}
  if(!prof||!prof.is_admin){
    $("#app").innerHTML=`<h2 class="sec">แอดมิน</h2><div class="box c"><p>บัญชีนี้ยังไม่มีสิทธิ์แอดมิน</p><button class="btn" onclick="location.hash='home'">กลับหน้าแรก</button></div>`;
    return;
  }

  const {data:stats,error:e1}=await SB.rpc("ys_key_stats");
  if(e1){
    $("#app").innerHTML=`<h2 class="sec">แอดมิน · คีย์</h2><div class="box c mu">${esc(e1.message)}</div>`;
    return;
  }
  const list=stats||[];

  // ===== STEP 1: เลือกหมวด Android / iOS =====
  if(!__adminProduct){
    // group by product
    var prods={};
    list.forEach(function(s){
      if(!prods[s.product_id]) prods[s.product_id]={id:s.product_id,name:s.name,avail:0,sold:0,total:0};
      prods[s.product_id].avail+=Number(s.available)||0;
      prods[s.product_id].sold+=Number(s.used)||0;
      prods[s.product_id].total+=Number(s.total)||0;
    });
    var cards=Object.keys(prods).map(function(pid){
      var p=prods[pid];
      return `<div class="box" data-act="adm-pick-prod" data-id="${p.id}" data-n="${esc(p.name)}" style="cursor:pointer">
        <div class="row"><b style="font-size:18px">${esc(p.name)}</b><span style="color:var(--g)">เลือก →</span></div>
        <div class="row" style="margin-top:8px"><span class="mu">พร้อมขาย</span><b style="color:#3dd68c">${p.avail}</b></div>
        <div class="row"><span class="mu">ขายแล้ว</span><b style="color:#ff8a8a">${p.sold}</b></div>
        <div class="row"><span class="mu">ทั้งหมด</span><b>${p.total}</b></div>
      </div>`;
    }).join("")||'<div class="box c mu">ยังไม่มีสินค้า</div>';

    $("#app").innerHTML=`
      <h2 class="sec">แอดมิน · คีย์</h2>
      <div class="box"><small class="mu">เลือกหมวดสินค้า</small></div>
      ${cards}`;
    document.querySelectorAll("nav a[data-r]").forEach(function(a){a.classList.remove("on");});
    return;
  }

  // ===== STEP 2: เลือก 12 ชม / 1 วัน =====
  if(!__adminVariant){
    var pname=(list.find(function(s){return s.product_id===__adminProduct;})||{}).name||"สินค้า";
    var variants=list.filter(function(s){return s.product_id===__adminProduct;});
    var vcards=variants.map(function(s){
      return `<div class="box" data-act="adm-pick-var" data-v="${esc(s.variant)}" style="cursor:pointer">
        <div class="row"><b style="font-size:18px">${esc(s.variant)}</b><span style="color:var(--g)">เลือก →</span></div>
        <div class="row" style="margin-top:8px"><span class="mu">พร้อมขาย</span><b style="color:#3dd68c">${s.available}</b></div>
        <div class="row"><span class="mu">ขายแล้ว</span><b style="color:#ff8a8a">${s.used}</b></div>
        <div class="row"><span class="mu">ทั้งหมด</span><b>${s.total}</b></div>
      </div>`;
    }).join("");

    $("#app").innerHTML=`
      <h2 class="sec">แอดมิน · คีย์</h2>
      <div class="bc">
        <a href="#admin" data-act="adm-back-prod">หมวด</a>
        <span class="sep">›</span>
        <span>${esc(pname)}</span>
      </div>
      <div class="box"><small class="mu">เลือกระยะเวลา</small></div>
      ${vcards}`;
    document.querySelectorAll("nav a[data-r]").forEach(function(a){a.classList.remove("on");});
    return;
  }

  // ===== STEP 3: ตารางคีย์ =====
  const {data:keys,error:e2}=await SB.rpc("ys_list_keys",{
    p_product: __adminProduct,
    p_variant: __adminVariant
  });
  if(e2){
    $("#app").innerHTML=`<h2 class="sec">แอดมิน · คีย์</h2><div class="box c mu">${esc(e2.message)}</div>`;
    return;
  }

  var all=keys||[];
  var avail=all.filter(function(k){return !k.used;});
  var sold=all.filter(function(k){return k.used;});
  var show=all;
  if(__adminTab==="avail") show=avail;
  if(__adminTab==="sold") show=sold;

  var pname=(list.find(function(s){return s.product_id===__adminProduct;})||{}).name||"สินค้า";

  $("#app").innerHTML=`
    <h2 class="sec">แอดมิน · คีย์</h2>
    <div class="bc">
      <a href="#admin" data-act="adm-back-prod">หมวด</a>
      <span class="sep">›</span>
      <a href="#admin" data-act="adm-back-var">${esc(pname)}</a>
      <span class="sep">›</span>
      <span>${esc(__adminVariant)}</span>
    </div>

    <div class="box">
      <div class="row"><span class="mu">พร้อมขาย</span><b style="color:#3dd68c">${avail.length}</b></div>
      <div class="row"><span class="mu">ขายแล้ว</span><b style="color:#ff8a8a">${sold.length}</b></div>
      <div class="row"><span class="mu">ทั้งหมด</span><b>${all.length}</b></div>
    </div>

    <div class="row" style="margin:12px 0;gap:8px">
      <button class="btn" style="margin:0;width:auto;padding:10px 16px" data-act="fillkeys" data-id="${__adminProduct}" data-n="${esc(pname)}" data-v="${esc(__adminVariant)}">+ เติมคีย์</button>
    </div>

    <div class="chips">
      <button class="${__adminTab==="all"?"on":""}" data-act="adm-tab" data-t="all">ทั้งหมด (${all.length})</button>
      <button class="${__adminTab==="avail"?"on":""}" data-act="adm-tab" data-t="avail">พร้อมขาย (${avail.length})</button>
      <button class="${__adminTab==="sold"?"on":""}" data-act="adm-tab" data-t="sold">ขายแล้ว (${sold.length})</button>
    </div>

    <div class="box" style="padding:8px 10px">
      ${keyTable(show, __adminTab==="sold"?"ยังไม่มีคีย์ที่ขาย":"ยังไม่มีคีย์พร้อมขาย — กดเติมคีย์")}
    </div>`;

  document.querySelectorAll("nav a[data-r]").forEach(function(a){a.classList.remove("on");});
}

async function openFillKeys(id,name,variant){
  var v=variant||__adminVariant||"12 ชั่วโมง";
  modal(`<div class="cm-hd"><h3>เติมคีย์ · ${esc(name)} · ${esc(v)}</h3><button class="ic" data-act="x">${ic("close")}</button></div>
    <small class="mu">วางคีย์ทีละบรรทัด · คีย์ซ้ำจะถูกข้าม</small>
    <textarea id="kc" rows="10" style="width:100%;margin:8px 0;padding:12px;border-radius:12px;border:1px solid var(--line);background:var(--in);color:var(--tx);font-family:monospace;font-size:13px;resize:vertical" placeholder="KEY-XXXX-1\nKEY-XXXX-2"></textarea>
    <div class="cm-btns">
      <button class="btn o" data-act="x">ยกเลิก</button>
      <button class="btn" data-act="savekeys" data-id="${id}" data-v="${esc(v)}">บันทึกคีย์</button>
    </div>`);
}

async function saveKeys(id,variant){
  const raw=($("#kc")?.value||"").split(/\r?\n/).map(function(s){return s.trim();}).filter(Boolean);
  if(!raw.length)return toast("ยังไม่มีคีย์");
  const btn=document.querySelector('[data-act="savekeys"]');
  if(btn){btn.disabled=true;btn.innerHTML=`<span class="spin spin-sm"></span>กำลังบันทึก...`;}
  const {data,error}=await SB.rpc("ys_add_keys",{
    p_product:id,
    p_codes:raw,
    p_variant: variant||__adminVariant||"12 ชั่วโมง"
  });
  if(error){toast(error.message);if(btn){btn.disabled=false;btn.textContent="บันทึกคีย์";}return;}
  $("#m").classList.remove("on");
  toast("เพิ่มคีย์สำเร็จ "+data+" รายการ");
  admin();
}

async function goAdmin(e){
  if(e){try{e.preventDefault();e.stopPropagation();}catch(err){}}
  if(__adminBusy) return;
  __adminBusy=true;
  try{
    try{ if($("#d")) $("#d").classList.remove("on"); }catch(err){}
    for(var i=0;i<40;i++){
      if(me!==null && me!==undefined){ if(!me || prof) break; }
      await new Promise(function(r){setTimeout(r,100);});
    }
    try{ history.replaceState(null,"","#admin"); }catch(err){ location.hash="admin"; }
    if(typeof showLoad==="function") showLoad();
    await admin();
  }catch(err){
    if(typeof toast==="function") toast(String(err&&err.message||err));
  }finally{
    if(typeof hideLoad==="function") hideLoad();
    __adminBusy=false;
  }
}

function injectAdminLink(){
  try{
    if(!(prof && prof.is_admin)) return;
    var mid=document.querySelector("#dm .mid");
    if(!mid) return;
    var existing=mid.querySelector('[data-act="admin"], a[href="#admin"]');
    if(existing){
      existing.setAttribute("data-act","admin");
      existing.setAttribute("href","#admin");
      return;
    }
    var a=document.createElement("a");
    a.className="mi";
    a.href="#admin";
    a.setAttribute("data-act","admin");
    a.innerHTML=(typeof ic==="function"?ic("box"):"")+" แอดมิน · คีย์";
    var lbl=[].slice.call(mid.querySelectorAll(".lbl")).find(function(x){return x.textContent.indexOf("บัญชี")>=0;});
    if(lbl){
      var ref=lbl.nextElementSibling;
      while(ref && ref.classList.contains("mi")) ref=ref.nextElementSibling;
      mid.insertBefore(a, ref);
    }else mid.appendChild(a);
  }catch(err){}
}

(function(){
  document.addEventListener("click", function(e){
    var t=e.target.closest && e.target.closest("[data-act], a[href='#admin']");
    if(!t) return;
    var act=t.getAttribute("data-act");
    var href=t.getAttribute("href")||"";

    if(act==="admin" || href==="#admin"){ goAdmin(e); return; }

    if(act==="adm-pick-prod"){
      e.preventDefault();
      __adminProduct=+t.dataset.id;
      __adminVariant=null;
      __adminTab="all";
      admin();
      return;
    }
    if(act==="adm-pick-var"){
      e.preventDefault();
      __adminVariant=t.dataset.v;
      __adminTab="all";
      admin();
      return;
    }
    if(act==="adm-back-prod"){
      e.preventDefault();
      __adminProduct=null;
      __adminVariant=null;
      __adminTab="all";
      admin();
      return;
    }
    if(act==="adm-back-var"){
      e.preventDefault();
      __adminVariant=null;
      __adminTab="all";
      admin();
      return;
    }
    if(act==="adm-tab"){
      e.preventDefault();
      __adminTab=t.dataset.t||"all";
      admin();
      return;
    }
    if(act==="fillkeys"){
      e.preventDefault();
      openFillKeys(+t.dataset.id, t.dataset.n, t.dataset.v);
      return;
    }
    if(act==="savekeys"){
      e.preventDefault();
      saveKeys(+t.dataset.id, t.dataset.v);
      return;
    }
  }, true);

  window.addEventListener("hashchange", function(e){
    if((location.hash||"").replace(/^#/,"")==="admin"){
      if(e && e.stopImmediatePropagation) e.stopImmediatePropagation();
      goAdmin();
    }
  }, true);

  if(typeof drawer==="function"){
    var oldDrawer=drawer;
    drawer=function(){
      oldDrawer();
      injectAdminLink();
    };
  }

  if((location.hash||"").replace(/^#/,"")==="admin"){
    var tries=0;
    var timer=setInterval(function(){
      tries++;
      if((me && (prof || !me)) || tries>50){
        clearInterval(timer);
        goAdmin();
      }
    },100);
  }
})();
