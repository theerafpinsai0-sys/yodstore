var __adminBusy=false;
var __adminFilter="all"; // all | avail | sold
var __adminProduct=null; // null = all products

function fmtDate(s){
  if(!s) return "-";
  try{
    var d=new Date(s);
    return d.toLocaleString("th-TH",{dateStyle:"short",timeStyle:"short"});
  }catch(e){return String(s);}
}

function keyTable(rows, emptyMsg){
  if(!rows || !rows.length) return `<p class="mu c" style="padding:12px 0">${emptyMsg||"ไม่มีข้อมูล"}</p>`;
  return `<div style="overflow-x:auto">
    <table style="width:100%;border-collapse:collapse;font-size:13px">
      <thead>
        <tr style="text-align:left;color:var(--mu);border-bottom:1px solid var(--line)">
          <th style="padding:8px 6px">#</th>
          <th style="padding:8px 6px">คีย์</th>
          <th style="padding:8px 6px">สถานะ</th>
          <th style="padding:8px 6px">ผู้ซื้อ</th>
          <th style="padding:8px 6px">วันที่ขาย</th>
        </tr>
      </thead>
      <tbody>
        ${rows.map(function(k,i){
          var st=k.used
            ? '<span style="color:#ff8a8a;background:#ff6b6b22;border:1px solid #ff6b6b44;padding:2px 8px;border-radius:99px;font-size:11px">ขายแล้ว</span>'
            : '<span style="color:#3dd68c;background:#1a3a2822;border:1px solid #3dd68c44;padding:2px 8px;border-radius:99px;font-size:11px">ว่าง</span>';
          return `<tr style="border-bottom:1px solid var(--line)">
            <td style="padding:8px 6px;color:var(--mu)">${i+1}</td>
            <td style="padding:8px 6px;font-family:monospace;word-break:break-all">${esc(k.code)}</td>
            <td style="padding:8px 6px">${st}</td>
            <td style="padding:8px 6px">${k.used?esc(k.buyer||"-"):"-"}</td>
            <td style="padding:8px 6px;white-space:nowrap">${k.used?fmtDate(k.sold_at):"-"}</td>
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
  if(!prof || !prof.is_admin){
    $("#app").innerHTML=`<h2 class="sec">แอดมิน</h2><div class="box c"><p>บัญชีนี้ยังไม่มีสิทธิ์แอดมิน</p><button class="btn" onclick="location.hash='home'">กลับหน้าแรก</button></div>`;
    return;
  }

  const [{data:stats,error:e1},{data:keys,error:e2}]=await Promise.all([
    SB.rpc("ys_key_stats"),
    SB.rpc("ys_list_keys", {p_product: __adminProduct})
  ]);
  if(e1){ $("#app").innerHTML=`<h2 class="sec">แอดมิน · เติมคีย์</h2><div class="box c mu">${esc(e1.message)}</div>`; return; }
  if(e2){ $("#app").innerHTML=`<h2 class="sec">แอดมิน · เติมคีย์</h2><div class="box c mu">${esc(e2.message)}</div>`; return; }

  var list=keys||[];
  if(__adminFilter==="avail") list=list.filter(function(k){return !k.used;});
  if(__adminFilter==="sold") list=list.filter(function(k){return k.used;});

  // group by product
  var byProd={};
  list.forEach(function(k){
    if(!byProd[k.product_id]) byProd[k.product_id]={name:k.product_name, rows:[]};
    byProd[k.product_id].rows.push(k);
  });

  var chips=(stats||[]).map(function(s){
    var on=__adminProduct===s.product_id?"on":"";
    return `<button class="${on}" data-act="admfilter" data-pid="${s.product_id}">${esc(s.name)} (${s.available}/${s.total})</button>`;
  }).join("");

  var statusChips=`
    <button class="${__adminFilter==="all"?"on":""}" data-act="admfilter" data-f="all">ทั้งหมด</button>
    <button class="${__adminFilter==="avail"?"on":""}" data-act="admfilter" data-f="avail">ว่าง</button>
    <button class="${__adminFilter==="sold"?"on":""}" data-act="admfilter" data-f="sold">ขายแล้ว</button>`;

  var sections=Object.keys(byProd).map(function(pid){
    var g=byProd[pid];
    var avail=g.rows.filter(function(x){return !x.used;}).length;
    var sold=g.rows.filter(function(x){return x.used;}).length;
    return `<div class="box">
      <div class="row">
        <b>${esc(g.name)}</b>
        <span style="font-size:13px"><span style="color:#3dd68c">ว่าง ${avail}</span> · <span style="color:#ff8a8a">ขายแล้ว ${sold}</span></span>
      </div>
      <div class="row" style="margin:8px 0 10px;gap:8px">
        <button class="btn o" style="margin:0;width:auto;padding:8px 14px" data-act="fillkeys" data-id="${pid}" data-n="${esc(g.name)}">เติมคีย์</button>
      </div>
      ${keyTable(g.rows,"ไม่มีคีย์ในตัวกรองนี้")}
    </div>`;
  }).join("")||'<div class="box c mu">ยังไม่มีคีย์</div>';

  // if filter by product but no keys, still show fill button
  if(!Object.keys(byProd).length && __adminProduct){
    var st=(stats||[]).find(function(s){return s.product_id===__adminProduct;});
    sections=`<div class="box">
      <div class="row"><b>${esc(st&&st.name||"สินค้า")}</b></div>
      <div class="row" style="margin:8px 0 10px;gap:8px">
        <button class="btn o" style="margin:0;width:auto;padding:8px 14px" data-act="fillkeys" data-id="${__adminProduct}" data-n="${esc(st&&st.name||"")}">เติมคีย์</button>
      </div>
      <p class="mu c">ยังไม่มีคีย์</p>
    </div>`;
  }

  // summary boxes
  var sumAvail=(stats||[]).reduce(function(a,s){return a+(s.available||0);},0);
  var sumUsed=(stats||[]).reduce(function(a,s){return a+(s.used||0);},0);
  var sumTotal=(stats||[]).reduce(function(a,s){return a+(s.total||0);},0);

  $("#app").innerHTML=`
    <h2 class="sec">แอดมิน · เติมคีย์</h2>
    <div class="box">
      <div class="row"><span class="mu">ว่าง</span><b style="color:#3dd68c">${sumAvail}</b></div>
      <div class="row"><span class="mu">ขายแล้ว</span><b style="color:#ff8a8a">${sumUsed}</b></div>
      <div class="row"><span class="mu">ทั้งหมด</span><b>${sumTotal}</b></div>
      <small class="mu">ลูกค้าซื้อได้เฉพาะคีย์ที่สถานะว่าง · คีย์ที่ขายแล้วจะไม่ถูกขายซ้ำ</small>
    </div>
    <div class="chips">${statusChips}</div>
    <div class="chips"><button class="${__adminProduct===null?"on":""}" data-act="admfilter" data-pid="">ทุกสินค้า</button>${chips}</div>
    ${sections}`;

  document.querySelectorAll("nav a[data-r]").forEach(function(a){a.classList.remove("on");});
}

async function openFillKeys(id,name){
  modal(`<div class="cm-hd"><h3>เติมคีย์ · ${esc(name)}</h3><button class="ic" data-act="x">${ic("close")}</button></div>
    <small class="mu">วางคีย์ทีละบรรทัด · คีย์ซ้ำจะถูกข้ามอัตโนมัติ</small>
    <textarea id="kc" rows="10" style="width:100%;margin:8px 0;padding:12px;border-radius:12px;border:1px solid var(--line);background:var(--in);color:var(--tx);font-family:monospace;font-size:13px;resize:vertical" placeholder="KEY-XXXX-1\nKEY-XXXX-2"></textarea>
    <div class="cm-btns">
      <button class="btn o" data-act="x">ยกเลิก</button>
      <button class="btn" data-act="savekeys" data-id="${id}">บันทึกคีย์</button>
    </div>`);
}

async function saveKeys(id){
  const raw=($("#kc")?.value||"").split(/\r?\n/).map(function(s){return s.trim();}).filter(Boolean);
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
    a.innerHTML=(typeof ic==="function"?ic("box"):"")+" แอดมิน · เติมคีย์";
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
    if(act==="fillkeys"){ e.preventDefault(); openFillKeys(+t.dataset.id, t.dataset.n); }
    if(act==="savekeys"){ e.preventDefault(); saveKeys(+t.dataset.id); }
    if(act==="admfilter"){
      e.preventDefault();
      if(t.dataset.f){ __adminFilter=t.dataset.f; }
      if(t.dataset.pid!==undefined){
        __adminProduct = t.dataset.pid==="" ? null : +t.dataset.pid;
      }
      admin();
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
