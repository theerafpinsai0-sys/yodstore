var __adminBusy=false;
var __adminProduct=null;
var __adminVariant=null;
var __adminTab="all";
var __vStock={};

function fmtDate(s){
  if(!s) return "-";
  try{ return new Date(s).toLocaleString("th-TH",{dateStyle:"short",timeStyle:"short"}); }
  catch(e){ return String(s); }
}

function stockOf(pid, label){
  var n=__vStock[pid+"|"+label];
  return typeof n==="number" ? n : 0;
}

async function refreshVariantStock(){
  try{
    var r=await SB.rpc("ys_public_stock");
    __vStock={};
    (r.data||[]).forEach(function(row){
      __vStock[row.product_id+"|"+row.variant]=Number(row.available)||0;
    });
  }catch(e){}
}

function ensureExcelStyle(){
  var s=document.getElementById("xl-style");
  if(s && s.textContent && s.textContent.indexOf("runLight")>=0) return;
  if(!s){ s=document.createElement("style"); s.id="xl-style"; document.head.appendChild(s); }
  s.textContent=`
  .xl-wrap{overflow:auto;border:1px solid #3a1520;border-radius:10px;background:#0e070a}
  .xl-table{width:100%;border-collapse:collapse;font-size:12.5px;min-width:520px}
  .xl-table th,.xl-table td{
    border:1px solid #3a1520;
    padding:8px 10px;
    text-align:left;
    vertical-align:middle;
  }
  .xl-table thead th{
    background:#1a0c12;
    color:#ffb3c1;
    font-weight:700;
    position:sticky;
    top:0;
    z-index:1;
    white-space:nowrap;
  }
  .xl-table tbody tr:nth-child(even){background:#12080c}
  .xl-table tbody tr:nth-child(odd){background:#0e070a}
  .xl-table tbody tr:hover{background:#1f0e16}
  .xl-table .col-n{width:44px;text-align:center;color:#a87a86}
  .xl-table .col-key{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;word-break:break-all}
  .xl-table .col-st{width:96px;text-align:center}
  .xl-table .col-buy{width:100px}
  .xl-table .col-date{width:130px;white-space:nowrap;color:#a87a86}
  .xl-table .col-del{width:64px;text-align:center}
  .xl-del{background:none;border:1px solid #6a2a35;color:#ff8a8a;border-radius:8px;padding:4px 8px;font-size:12px;cursor:pointer}
  .xl-del:active{opacity:.7}
  .xl-pill{display:inline-block;padding:2px 8px;border-radius:4px;font-size:11px;font-weight:600}
  .xl-pill.ok{background:#14301f;color:#3dd68c;border:1px solid #2a5a40}
  .xl-pill.sold{background:#3a1218;color:#ff8a8a;border:1px solid #6a2a35}
  .xl-corner{
    background:#2a0a12 !important;
    color:#a87a86 !important;
    text-align:center !important;
    width:44px;
  }
  .key{
    position:relative !important;
    border:1px solid transparent !important;
    background:
      linear-gradient(#120308,#120308) padding-box,
      linear-gradient(90deg,#ff2d55,#ff8a9a,#ff2d55,#ff6b6b,#ff2d55) border-box !important;
    background-size:100% 100%, 300% 100% !important;
    animation:keyGlow 2.4s linear infinite !important;
    box-shadow:0 0 12px #ff2d5544, inset 0 0 12px #ff2d5522 !important;
  }
  @keyframes keyGlow{
    0%{background-position:0 0,0% 0}
    100%{background-position:0 0,300% 0}
  }
  .key.copied{
    animation:copyFlash .7s ease, keyGlow 2.4s linear infinite !important;
  }
  .flake{
    position:fixed;
    pointer-events:none;
    z-index:99999;
    font-size:18px;
    line-height:1;
    user-select:none;
    animation:flakeFall 1.1s ease-out forwards;
    filter:drop-shadow(0 0 6px #fff8);
  }
  @keyframes flakeFall{
    0%{transform:translate(0,0) scale(1) rotate(0deg);opacity:1}
    100%{transform:translate(var(--dx),var(--dy)) scale(.4) rotate(180deg);opacity:0}
  }
  #snow-layer{
    position:fixed;inset:0;pointer-events:none;z-index:99990;overflow:hidden;
  }
  .snow{
    position:absolute;
    top:-20px;
    color:#fff;
    opacity:.75;
    filter:drop-shadow(0 0 4px #fff8);
    animation:snowFall linear infinite;
    user-select:none;
    line-height:1;
  }
  @keyframes snowFall{
    0%{transform:translate3d(0,-10px,0) rotate(0deg);opacity:0}
    10%{opacity:.85}
    90%{opacity:.7}
    100%{transform:translate3d(var(--sx),110vh,0) rotate(360deg);opacity:0}
  }
  .cat,.p{
    position:relative !important;
    border:none !important;
    background:#0e070a !important;
    box-shadow:
      0 0 12px #ff2d5588,
      0 0 28px #7c4dff55,
      0 8px 32px #000a !important;
    overflow:hidden !important;
    z-index:0 !important;
    isolation:isolate !important;
  }
  .cat::before,.p::before{
    content:"" !important;
    position:absolute !important;
    top:50% !important;
    left:50% !important;
    width:220% !important;
    height:220% !important;
    transform:translate(-50%,-50%) !important;
    background:conic-gradient(
      from 0deg,
      #ff004c 0deg,
      #ff7a00 50deg,
      #ffe600 90deg,
      #00ff88 140deg,
      #00e5ff 180deg,
      #6a5cff 230deg,
      #ff2bd6 280deg,
      #ff004c 360deg) !important;
    animation:spinBorder 2.2s linear infinite !important;
    z-index:-2 !important;
    pointer-events:none !important;
    filter:blur(0.5px) saturate(1.4) brightness(1.15);
  }
  .cat::after,.p::after{
    content:"" !important;
    position:absolute !important;
    inset:2.5px !important;
    border-radius:15px !important;
    background:#0e070a !important;
    z-index:-1 !important;
    pointer-events:none !important;
  }
  .cat > *,.p > *{ position:relative; z-index:1; }
  @keyframes spinBorder{
    to{ transform:translate(-50%,-50%) rotate(360deg); }
  }
  .cat .img,.p .img{
    border-radius:12px;
    overflow:hidden;
  }
  .cat .runlight,.p .runlight{
    position:absolute;
    width:40%;
    height:3px;
    border-radius:3px;
    background:linear-gradient(90deg,transparent,#fff,#ffe6ff,transparent);
    box-shadow:0 0 10px #fff, 0 0 18px #ff66cc, 0 0 28px #ff2d55;
    z-index:2;
    pointer-events:none;
    animation:runLight 2.4s linear infinite;
  }
  @keyframes runLight{
    0%{ top:0; left:-40%; width:40%; height:3px; }
    25%{ top:0; left:100%; width:40%; height:3px; }
    25.01%{ top:0; left:calc(100% - 3px); width:3px; height:40%; }
    50%{ top:100%; left:calc(100% - 3px); width:3px; height:40%; }
    50.01%{ top:calc(100% - 3px); left:100%; width:40%; height:3px; }
    75%{ top:calc(100% - 3px); left:-40%; width:40%; height:3px; }
    75.01%{ top:100%; left:0; width:3px; height:40%; }
    100%{ top:-40%; left:0; width:3px; height:40%; }
  }
  .logo{
    position:relative !important;
    display:inline-block !important;
    overflow:visible !important;
  }
  .logo .spark{
    position:absolute;
    pointer-events:none;
    color:#fff;
    font-size:10px;
    line-height:1;
    opacity:0;
    filter:drop-shadow(0 0 4px #ffd0e8) drop-shadow(0 0 8px #ff2d55aa);
    animation:logoSpark 1.6s ease-in-out infinite;
    z-index:3;
  }
  @keyframes logoSpark{
    0%{opacity:0; transform:scale(.2) rotate(0deg)}
    25%{opacity:1; transform:scale(1.15) rotate(20deg)}
    55%{opacity:.9; transform:scale(1) rotate(40deg)}
    100%{opacity:0; transform:scale(.3) rotate(80deg)}
  }
  `;
  document.head.appendChild(s);
}

function keyTable(rows, emptyMsg){
  ensureExcelStyle();
  if(!rows||!rows.length) return `<p class="mu c" style="padding:16px 0">${emptyMsg||"ไม่มีคีย์"}</p>`;
  return `<div class="xl-wrap">
    <table class="xl-table">
      <thead>
        <tr>
          <th class="xl-corner">#</th>
          <th>A · คีย์</th>
          <th class="col-st">B · สถานะ</th>
          <th class="col-buy">C · ผู้ซื้อ</th>
          <th class="col-date">D · วันที่ขาย</th>
          <th class="col-del">E · ลบ</th>
        </tr>
      </thead>
      <tbody>
        ${rows.map(function(k,i){
          var st=k.used
            ? '<span class="xl-pill sold">ขายแล้ว</span>'
            : '<span class="xl-pill ok">พร้อมขาย</span>';
          return `<tr>
            <td class="col-n">${i+1}</td>
            <td class="col-key">${esc(k.code)}</td>
            <td class="col-st">${st}</td>
            <td class="col-buy">${k.used?esc(k.buyer||"-"):"-"}</td>
            <td class="col-date">${k.used?fmtDate(k.sold_at):"-"}</td>
            <td class="col-del"><button class="xl-del" data-act="delkey" data-id="${k.id}" data-code="${esc(k.code)}">ลบ</button></td>
          </tr>`;
        }).join("")}
      </tbody>
    </table>
  </div>`;
}

async function deleteKey(id, code){
  if(!confirm("ลบคีย์นี้ใช่ไหม?\n"+code)) return;
  if(typeof showLoad==="function") showLoad();
  try{
    const {error}=await SB.rpc("ys_delete_key",{p_id:id});
    if(error){ toast(error.message); return; }
    toast("ลบคีย์แล้ว");
    await refreshVariantStock();
    await admin();
  }finally{
    if(typeof hideLoad==="function") hideLoad();
  }
}

async function adminWithLoad(){
  if(typeof showLoad==="function") showLoad();
  try{ await admin(); }
  finally{ if(typeof hideLoad==="function") hideLoad(); }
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

  if(!__adminProduct){
    var prodsMap={};
    list.forEach(function(s){
      if(!prodsMap[s.product_id]) prodsMap[s.product_id]={id:s.product_id,name:s.name,avail:0,sold:0,total:0};
      prodsMap[s.product_id].avail+=Number(s.available)||0;
      prodsMap[s.product_id].sold+=Number(s.used)||0;
      prodsMap[s.product_id].total+=Number(s.total)||0;
    });
    var cards=Object.keys(prodsMap).map(function(pid){
      var p=prodsMap[pid];
      return `<div class="box" data-act="adm-pick-prod" data-id="${p.id}" style="cursor:pointer">
        <div class="row"><b style="font-size:18px">${esc(p.name)}</b><span style="color:var(--g)">เลือก →</span></div>
        <div class="row" style="margin-top:8px"><span class="mu">พร้อมขาย</span><b style="color:#3dd68c">${p.avail}</b></div>
        <div class="row"><span class="mu">ขายแล้ว</span><b style="color:#ff8a8a">${p.sold}</b></div>
      </div>`;
    }).join("")||'<div class="box c mu">ยังไม่มีสินค้า</div>';

    $("#app").innerHTML=`<h2 class="sec">แอดมิน · คีย์</h2>
      <div class="box"><small class="mu">เลือกหมวดสินค้า</small></div>${cards}`;
    document.querySelectorAll("nav a[data-r]").forEach(function(a){a.classList.remove("on");});
    return;
  }

  if(!__adminVariant){
    var pname=(list.find(function(s){return s.product_id===__adminProduct;})||{}).name||"สินค้า";
    var variants=list.filter(function(s){return s.product_id===__adminProduct;});
    var vcards=variants.map(function(s){
      return `<div class="box" data-act="adm-pick-var" data-v="${esc(s.variant)}" style="cursor:pointer">
        <div class="row"><b style="font-size:18px">${esc(s.variant)}</b><span style="color:var(--g)">เลือก →</span></div>
        <div class="row" style="margin-top:8px"><span class="mu">พร้อมขาย</span><b style="color:#3dd68c">${s.available}</b></div>
        <div class="row"><span class="mu">ขายแล้ว</span><b style="color:#ff8a8a">${s.used}</b></div>
      </div>`;
    }).join("");

    $("#app").innerHTML=`<h2 class="sec">แอดมิน · คีย์</h2>
      <button class="btn o" style="margin:0 0 12px;width:auto;padding:10px 16px" data-act="adm-back-prod">← ย้อนกลับ</button>
      <div class="bc">
        <a href="#admin" data-act="adm-back-prod">หมวด</a>
        <span class="sep">›</span><span>${esc(pname)}</span>
      </div>
      <div class="box"><small class="mu">เลือกระยะเวลา</small></div>${vcards}`;
    document.querySelectorAll("nav a[data-r]").forEach(function(a){a.classList.remove("on");});
    return;
  }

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

  $("#app").innerHTML=`<h2 class="sec">แอดมิน · คีย์</h2>
    <button class="btn o" style="margin:0 0 12px;width:auto;padding:10px 16px" data-act="adm-back-var">← ย้อนกลับ</button>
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
    <div style="margin-top:8px">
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
  await refreshVariantStock();
  await adminWithLoad();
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
    await adminWithLoad();
  }catch(err){
    if(typeof toast==="function") toast(String(err&&err.message||err));
  }finally{
    __adminBusy=false;
  }
}

function injectAdminLink(){
  try{
    var mid=document.querySelector("#dm .mid");
    if(!mid) return;

    if(prof && prof.is_admin){
      var existing=mid.querySelector('[data-act="admin"], a[href="#admin"]');
      if(existing){
        existing.setAttribute("data-act","admin");
        existing.setAttribute("href","#admin");
      }else{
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
      }
    }

    if(me){
      var oldOut=mid.querySelector('[data-act="out"]');
      if(oldOut) oldOut.remove();
      var out=document.createElement("button");
      out.type="button";
      out.className="btn";
      out.setAttribute("data-act","out");
      out.style.cssText="margin:16px 0 8px;width:100%;padding:14px;background:transparent;border:1px solid #ff6b6b88;color:#ff8a8a";
      out.innerHTML=(typeof ic==="function"?ic("logout"):"")+" ออกจากระบบ";
      mid.appendChild(out);
    }
  }catch(err){}
}

function patchProductStock(){
  ensureExcelStyle();
  if(typeof product!=="function") return;
  product=function(){
    var p=prods.find(function(x){return x.id===selProd;});
    if(!p){ location.hash="shop"; return; }
    var v=VARIANTS.find(function(x){return x.id===selVar;})||VARIANTS[0];
    var curStock=stockOf(p.id, v.label);
    if(curStock<=0){ qty=1; }
    else if(qty>curStock){ qty=curStock; }
    if(qty<1) qty=1;
    var price=Number(p.price)*v.priceMul;
    var total=price*qty;
    var canBuy=curStock>0 && qty<=curStock;

    $("#app").innerHTML=`<div class="bc"><a href="#shop">สินค้า</a><span class="sep">›</span><span style="color:var(--tx)">${esc(p.name)}</span></div>
      <div class="pd-img" style="--c:${esc(p.color)}">${COVERS[p.category]?`<img src="${COVERS[p.category]}" alt="${esc(p.name)}">`:`<b>SAMPLE</b><span>${esc(p.category)} · ${esc(p.name)}</span>`}</div>
      <div class="box"><h3 style="margin-bottom:4px">${esc(p.name)}</h3><small class="mu">รายละเอียดสินค้า</small>
        <p style="margin:8px 0 0;font-size:14px;color:var(--mu)">สินค้าดิจิทัล ส่งมอบอัตโนมัติหลังชำระเงิน</p></div>
      <div class="box">
        <div class="row" style="margin-bottom:4px"><h3 style="font-size:16px">เลือกตัวเลือก</h3><small class="mu">${VARIANTS.length} ตัวเลือก</small></div>
        <div class="vars">${VARIANTS.map(function(x){
          var st=stockOf(p.id, x.label);
          return `<div class="var ${selVar===x.id?"on":""}" data-act="var" data-v="${x.id}">
            <div class="vl">${x.label}</div>
            <div class="vp">${baht(Number(p.price)*x.priceMul)}</div>
            <div class="vs">เหลือ ${st} ชิ้น</div>
          </div>`;
        }).join("")}</div>
        <div class="qty"><span class="mu">จำนวน</span>
          <div class="ctl"><button data-act="qty" data-d="-1">−</button><span>${qty}</span><button data-act="qty" data-d="1">+</button></div>
        </div>
        <div class="row" style="margin-top:10px">
          <div><small class="mu">ราคารวมทั้งสิ้น</small><div style="font-size:13px;color:var(--mu)">${qty} ชิ้น × ${baht(price)}</div></div>
          <span style="font-size:24px">${baht(total)}</span>
        </div>
        <button class="btn" data-act="buy" data-id="${p.id}" ${canBuy?"":"disabled"} style="margin-top:12px">${canBuy?"ซื้อสินค้า":"สินค้าหมด"}</button>
      </div>
      <div class="box">
        <h3 style="font-size:15px;margin-bottom:8px">ข้อมูลสินค้า</h3>
        <div class="info-row"><span class="l">หมวดหมู่</span><b>${esc(p.category)}</b></div>
        <div class="info-row"><span class="l">สถานะ</span><span class="badge">${canBuy?"พร้อมขาย":"หมด"}</span></div>
        <div class="info-row"><span class="l">คงเหลือ (${esc(v.label)})</span><b>${curStock} ชิ้น</b></div>
        <div class="info-row"><span class="l">ประเภท</span><b>ส่งอัตโนมัติ</b></div>
      </div>`;
  };

  var oldRoute=route;
  if(typeof route==="function"){
    route=async function(){
      var h=(location.hash||"#home").slice(1);
      if(h==="product" || h==="shop" || h==="home"){
        await refreshVariantStock();
      }
      return oldRoute();
    };
  }

  if(typeof confirmBuy==="function"){
    confirmBuy=async function(id){
      var btn=document.querySelector("[data-act=ok]");
      if(btn){btn.disabled=true;btn.innerHTML='<span class="spin spin-sm"></span>กำลังซื้อ...';}
      var v=VARIANTS.find(function(x){return x.id===selVar;})||VARIANTS[0];
      var q=Math.max(1, qty|0);
      var res=await SB.rpc("ys_buy_qty",{
        p_product:id,
        p_variant:v.label,
        p_mul:v.priceMul,
        p_qty:q
      });
      if(res.error){
        $("#m").classList.remove("on");
        return toast(res.error.message);
      }
      var codes=Array.isArray(res.data)?res.data:[res.data];
      var keysHtml=codes.map(function(code,i){
        return '<div style="margin:10px 0 14px">'+
          '<div class="key" style="margin:0 0 8px">'+esc(code)+'</div>'+
          '<button type="button" class="btn" style="margin:0;width:100%;padding:12px" data-act="copy" data-v="'+esc(code)+'">คัดลอกรหัส '+(i+1)+'</button>'+
        '</div>';
      }).join("");
      var allText=codes.join("\n");
      modal('<div class="cm-hd"><h3 style="color:var(--g)">'+ic("check")+' ซื้อสำเร็จ</h3><button class="ic" data-act="x">'+ic("close")+'</button></div>'+
        '<small class="mu">'+esc(v.label)+' · ได้ '+codes.length+' รหัส (ดูย้อนหลังได้ที่หน้าคำสั่งซื้อ)</small>'+
        keysHtml+
        '<div class="cm-btns" style="margin-top:8px">'+
          '<button type="button" class="btn o" style="flex:1" data-act="copy" data-v="'+esc(allText)+'">คัดลอกทั้งหมด</button>'+
          '<button type="button" class="btn o" data-act="x">ปิด</button>'+
        '</div>');
      await refreshVariantStock();
      if(typeof refresh==="function") refresh();
      else if(typeof loadMe==="function"){ await loadMe(); }
    };
  }
}

(function(){
  function spawnFlakes(x,y){
    ensureExcelStyle();
    for(var i=0;i<6;i++){
      var el=document.createElement("span");
      el.className="flake";
      el.textContent="\u2744";
      var dx=(Math.random()-0.5)*80;
      var dy=40+Math.random()*70;
      var size=12+Math.random()*14;
      el.style.left=(x-size/2)+"px";
      el.style.top=(y-size/2)+"px";
      el.style.fontSize=size+"px";
      el.style.setProperty("--dx",dx+"px");
      el.style.setProperty("--dy",dy+"px");
      el.style.animationDuration=(0.8+Math.random()*0.6)+"s";
      document.body.appendChild(el);
      setTimeout(function(n){ if(n&&n.parentNode) n.parentNode.removeChild(n); }, 1400, el);
    }
  }
  document.addEventListener("pointerdown", function(e){
    if(e.button!==undefined && e.button!==0) return;
    spawnFlakes(e.clientX, e.clientY);
  }, {passive:true});

  document.addEventListener("click", function(e){
    var t=e.target.closest && e.target.closest("[data-act], a[href='#admin']");
    if(!t) return;
    var act=t.getAttribute("data-act");
    var href=t.getAttribute("href")||"";

    if(act==="qty" || act==="mqty"){
      var p0=prods && prods.find(function(x){return x.id===selProd;});
      var v0=VARIANTS && (VARIANTS.find(function(x){return x.id===selVar;})||VARIANTS[0]);
      if(p0 && v0){
        var maxS=stockOf(p0.id, v0.label);
        var d=+(t.dataset.d||0);
        var next=qty+d;
        if(next<1) next=1;
        if(maxS>0 && next>maxS){
          e.preventDefault();
          e.stopPropagation();
          qty=maxS;
          if(typeof toast==="function") toast("เหลือแค่ "+maxS+" ชิ้น");
          if(typeof product==="function") product();
          return;
        }
        if(maxS<=0){
          e.preventDefault();
          e.stopPropagation();
          qty=1;
          if(typeof toast==="function") toast("สินค้าหมด");
          if(typeof product==="function") product();
          return;
        }
      }
    }

    if(act==="admin" || href==="#admin"){ goAdmin(e); return; }
    if(act==="adm-pick-prod"){ e.preventDefault(); __adminProduct=+t.dataset.id; __adminVariant=null; __adminTab="all"; adminWithLoad(); return; }
    if(act==="adm-pick-var"){ e.preventDefault(); __adminVariant=t.dataset.v; __adminTab="all"; adminWithLoad(); return; }
    if(act==="adm-back-prod"){ e.preventDefault(); __adminProduct=null; __adminVariant=null; __adminTab="all"; adminWithLoad(); return; }
    if(act==="adm-back-var"){ e.preventDefault(); __adminVariant=null; __adminTab="all"; adminWithLoad(); return; }
    if(act==="adm-tab"){ e.preventDefault(); __adminTab=t.dataset.t||"all"; adminWithLoad(); return; }
    if(act==="fillkeys"){ e.preventDefault(); openFillKeys(+t.dataset.id, t.dataset.n, t.dataset.v); return; }
    if(act==="savekeys"){ e.preventDefault(); saveKeys(+t.dataset.id, t.dataset.v); return; }
    if(act==="delkey"){ e.preventDefault(); deleteKey(+t.dataset.id, t.dataset.code||""); return; }
    if(act==="out"){
      e.preventDefault();
      e.stopPropagation();
      (async function(){
        try{ await SB.auth.signOut(); }catch(err){}
        if(typeof toast==="function") toast("ออกจากระบบแล้ว");
        location.hash="home";
        if(typeof refresh==="function") await refresh();
        else location.reload();
      })();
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
    drawer=function(){ oldDrawer(); injectAdminLink(); };
  }

  var tries=0;
  var timer=setInterval(function(){
    tries++;
    if(typeof product==="function" && typeof VARIANTS!=="undefined"){
      clearInterval(timer);
      patchProductStock();
      refreshVariantStock();
    }else if(tries>80){ clearInterval(timer); }
  },100);

  if((location.hash||"").replace(/^#/,"")==="admin"){
    var t2=0;
    var timer2=setInterval(function(){
      t2++;
      if((me && (prof || !me)) || t2>50){ clearInterval(timer2); goAdmin(); }
    },100);
  }

  (function startCardLights(){
    ensureExcelStyle();
    function place(){
      document.querySelectorAll(".cat,.p").forEach(function(card){
        if(card.querySelector(".runlight")) return;
        var rl=document.createElement("span");
        rl.className="runlight";
        card.appendChild(rl);
      });
    }
    place();
    setInterval(place, 1200);
  })();

  (function startLogoSpark(){
    ensureExcelStyle();
    function place(){
      var logos=document.querySelectorAll(".logo");
      logos.forEach(function(logo){
        if(logo.dataset.spark==="1") return;
        logo.dataset.spark="1";
        logo.style.position="relative";
        var spots=[
          {t:"-6px",l:"12%",d:"0s"},
          {t:"-8px",l:"55%",d:".4s"},
          {t:"2px",l:"92%",d:".8s"},
          {t:"18px",l:"78%",d:"1.1s"},
          {t:"-2px",l:"35%",d:"1.4s"},
          {t:"14px",l:"8%",d:".6s"}
        ];
        spots.forEach(function(s,i){
          var el=document.createElement("span");
          el.className="spark";
          el.textContent= i%2===0 ? "✦" : "✧";
          el.style.top=s.t;
          el.style.left=s.l;
          el.style.animationDelay=s.d;
          el.style.fontSize=(9+Math.random()*5)+"px";
          logo.appendChild(el);
        });
      });
    }
    place();
    setInterval(place, 1500);
  })();

  (function startSnow(){
    ensureExcelStyle();
    var layer=document.getElementById("snow-layer");
    if(!layer){
      layer=document.createElement("div");
      layer.id="snow-layer";
      document.body.appendChild(layer);
    }
    function addFlake(){
      if(document.hidden) return;
      if(layer.children.length>42) return;
      var el=document.createElement("span");
      el.className="snow";
      el.textContent="\u2744";
      var size=8+Math.random()*14;
      var left=Math.random()*100;
      var dur=7+Math.random()*9;
      var drift=(Math.random()-0.5)*90;
      el.style.left=left+"vw";
      el.style.fontSize=size+"px";
      el.style.opacity=String(0.35+Math.random()*0.5);
      el.style.setProperty("--sx", drift+"px");
      el.style.animationDuration=dur+"s";
      el.style.animationDelay=(-Math.random()*dur)+"s";
      layer.appendChild(el);
      setTimeout(function(){ if(el.parentNode) el.parentNode.removeChild(el); }, (dur+1)*1000);
    }
    for(var i=0;i<24;i++) addFlake();
    setInterval(addFlake, 360);
  })();
})();
