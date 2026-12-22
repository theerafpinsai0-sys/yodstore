var __adminBusy=false;
var __adminProduct=null;
var __adminVariant=null;
var __adminTab="all";
var __vStock={};
function fmtDate(s){if(!s)return"-";try{return new Date(s).toLocaleString("th-TH",{dateStyle:"short",timeStyle:"short"});}catch(e){return String(s);}}
function stockOf(pid,label){var n=__vStock[pid+"|"+label];return typeof n==="number"?n:0;}
async function refreshVariantStock(){try{var r=await SB.rpc("ys_public_stock");__vStock={};(r.data||[]).forEach(function(row){__vStock[row.product_id+"|"+row.variant]=Number(row.available)||0;});}catch(e){}}
function ensureExcelStyle(){var s=document.getElementById("xl-style");if(s&&s.textContent&&s.textContent.indexOf("runLight")>=0)return;if(!s){s=document.createElement("style");s.id="xl-style";document.head.appendChild(s);}s.textContent=".key{border:1px solid #ff2d55}.cat,.p{position:relative;overflow:hidden;box-shadow:0 0 16px #ff2d5544}";}
async function admin(){if(!me){location.hash="auth";return;}try{var r=await SB.from("ys_profiles").select("*").eq("id",me.id).maybeSingle();if(r.data)prof=r.data;}catch(e){}if(!prof||!prof.is_admin){$("#app").innerHTML="<h2 class=sec>แอดมิน</h2><div class=box c><p>ไม่มีสิทธิ์แอดมิน</p></div>";return;}var st=await SB.rpc("ys_key_stats");var list=st.data||[];if(!__adminProduct){var map={};list.forEach(function(s){if(!map[s.product_id])map[s.product_id]={id:s.product_id,name:s.name,avail:0,sold:0};map[s.product_id].avail+=Number(s.available)||0;map[s.product_id].sold+=Number(s.used)||0;});var cards=Object.keys(map).map(function(pid){var p=map[pid];return "<div class=box data-act=adm-pick-prod data-id="+p.id+" style=cursor:pointer><b>"+esc(p.name)+"</b> พร้อม "+p.avail+"</div>";}).join("");$("#app").innerHTML="<h2 class=sec>แอดมิน · คีย์</h2>"+cards;return;}if(!__adminVariant){var vs=list.filter(function(s){return s.product_id===__adminProduct;});$("#app").innerHTML="<h2 class=sec>แอดมิน</h2><button class='btn o' data-act=adm-back-prod>← กลับ</button>"+vs.map(function(s){return "<div class=box data-act=adm-pick-var data-v='"+esc(s.variant)+"' style=cursor:pointer><b>"+esc(s.variant)+"</b> "+s.available+"</div>";}).join("");return;}var kr=await SB.rpc("ys_list_keys",{p_product:__adminProduct,p_variant:__adminVariant});var keys=kr.data||[];$("#app").innerHTML="<h2 class=sec>คีย์</h2><button class='btn o' data-act=adm-back-var>← กลับ</button><button class=btn data-act=fillkeys data-id="+__adminProduct+" data-n=x data-v='"+esc(__adminVariant)+"'>+ เติมคีย์</button><pre style=white-space:pre-wrap>"+keys.map(function(k){return k.code+(k.used?" [ขายแล้ว]":"");}).join("\n")+"</pre>";}
async function adminWithLoad(){if(typeof showLoad==="function")showLoad();try{await admin();}finally{if(typeof hideLoad==="function")hideLoad();}}
async function goAdmin(e){if(e){try{e.preventDefault();e.stopPropagation();}catch(err){}}if(__adminBusy)return;__adminBusy=true;try{history.replaceState(null,"","#admin");await adminWithLoad();}finally{__adminBusy=false;}}
async function openFillKeys(id,name,variant){var v=variant||__adminVariant||"12 ชั่วโมง";modal("<div class=cm-hd><h3>เติมคีย์</h3><button class=ic data-act=x>x</button></div><textarea id=kc rows=10 style='width:100%'></textarea><button class=btn data-act=savekeys data-id="+id+" data-v='"+esc(v)+"'>บันทึก</button>");}
async function saveKeys(id,variant){var raw=($("#kc")?.value||"").split(/\r?\n/).map(function(s){return s.trim();}).filter(Boolean);if(!raw.length)return toast("ไม่มีคีย์");var r=await SB.rpc("ys_add_keys",{p_product:id,p_codes:raw,p_variant:variant||__adminVariant});if(r.error)return toast(r.error.message);$("#m").classList.remove("on");toast("เพิ่ม "+r.data+" คีย์");await adminWithLoad();}
function patchProductStock(){
  if(typeof product!=="function")return;
  product=function(){
    var p=prods.find(function(x){return x.id===selProd;});
    if(!p){location.hash="shop";return;}
    var v=VARIANTS.find(function(x){return x.id===selVar;})||VARIANTS[0];
    var price=Number(p.price)*v.priceMul;
    var total=price*qty;
    var cur=stockOf(p.id,v.label);
    if(qty>cur&&cur>0)qty=cur;
    if(qty<1)qty=1;
    var can=cur>0&&qty<=cur;
    var totalAvail=0,totalSold=Number(p.sold)||0;
    VARIANTS.forEach(function(x){totalAvail+=stockOf(p.id,x.label);});
    $("#app").innerHTML=
      '<div class="bc"><a href="#shop">สินค้า</a><span class="sep">›</span><span style="color:var(--tx)">'+esc(p.name)+'</span></div>'+
      '<div class="pd-img" style="--c:'+esc(p.color||'')+'">'+(typeof COVERS!=="undefined"&&COVERS[p.category]?'<img src="'+COVERS[p.category]+'" alt="'+esc(p.name)+'">':'<b>SAMPLE</b><span>'+esc(p.category||'')+' · '+esc(p.name)+'</span>')+'</div>'+
      '<div class="box"><h3 style="margin-bottom:4px">'+esc(p.name)+'</h3><small class="mu">รายละเอียดสินค้า</small><p style="margin:8px 0 0;font-size:14px;color:var(--mu)">สินค้าดิจิทัล ส่งมอบอัตโนมัติหลังชำระเงิน</p></div>'+
      '<div class="box">'+
        '<div class="row" style="margin-bottom:4px"><h3 style="font-size:16px">เลือกตัวเลือก</h3><small class="mu">'+VARIANTS.length+' ตัวเลือก</small></div>'+
        '<div class="vars">'+VARIANTS.map(function(x){
          var st=stockOf(p.id,x.label);
          return '<div class="var '+(selVar===x.id?"on":"")+'" data-act="var" data-v="'+x.id+'">'+ 
            '<div class="vl">'+x.label+'</div>'+
            '<div class="vp">'+baht(Number(p.price)*x.priceMul)+'</div>'+
            '<div class="vs">เหลือ '+st+' ชิ้น</div></div>';
        }).join("")+'</div>'+
        '<div class="qty"><span class="mu">จำนวน</span><div class="ctl"><button data-act="qty" data-d="-1">−</button><span>'+qty+'</span><button data-act="qty" data-d="1">+</button></div></div>'+
        '<div class="row" style="margin-top:10px"><div><small class="mu">ราคารวมทั้งสิ้น</small><div style="font-size:13px;color:var(--mu)">'+qty+' ชิ้น × '+baht(price)+'</div></div><span style="font-size:24px">'+baht(total)+'</span></div>'+
        '<button class="btn" data-act="buy" data-id="'+p.id+'" '+(can?"":"disabled")+' style="margin-top:12px">'+(can?"ซื้อสินค้า":"สินค้าหมด")+'</button>'+
      '</div>'+
      '<div class="box"><h3 style="font-size:15px;margin-bottom:8px">ข้อมูลสินค้า</h3>'+
        '<div class="info-row"><span class="l">หมวดหมู่</span><b>'+esc(p.category||'')+'</b></div>'+
        '<div class="info-row"><span class="l">สถานะ</span><span class="badge">'+(totalAvail?"พร้อมขาย":"หมด")+'</span></div>'+
        '<div class="info-row"><span class="l">คงเหลือ</span><b>'+totalAvail+' ชิ้น</b></div>'+
        '<div class="info-row"><span class="l">ขายไปแล้ว</span><b>'+totalSold+' ชิ้น</b></div>'+
        '<div class="info-row"><span class="l">ประเภท</span><b>ส่งอัตโนมัติ</b></div>'+
      '</div>';
  };
  if(typeof confirmBuy==="function"){
    confirmBuy=async function(id){
      var btn=document.querySelector("[data-act=ok]");
      if(btn){btn.disabled=true;btn.innerHTML='<span class="spin spin-sm"></span>กำลังซื้อ...';}
      var v=VARIANTS.find(function(x){return x.id===selVar;})||VARIANTS[0];
      var q=Math.max(1,qty|0);
      var res;
      if(typeof SB.rpc==="function"){
        if(q>1){
          res=await SB.rpc("ys_buy_qty",{p_product:id,p_variant:v.label,p_mul:v.priceMul,p_qty:q});
        }else{
          res=await SB.rpc("ys_buy",{p_product:id,p_variant:v.label,p_mul:v.priceMul});
        }
      }
      if(res&&res.error){try{$("#m").classList.remove("on");}catch(e){}return toast(res.error.message);}
      var codes=Array.isArray(res.data)?res.data:[res.data];
      modal(
        '<div class="cm-hd"><h3 style="color:var(--g)">ซื้อสำเร็จ</h3><button class="ic" data-act="x">x</button></div>'+
        '<div class="ys-check" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M5 13l4 4L19 7"/></svg></div>'+
        '<small class="mu" style="display:block;text-align:center;margin-bottom:10px">'+esc(v.label)+(q>1?' × '+q:'')+' · รหัสสินค้าของคุณ</small>'+
        codes.map(function(c){return '<div class="key">'+esc(c)+'</div><button class="btn" data-act="copy" data-v="'+esc(c)+'">คัดลอกรหัส</button>';}).join("")+
        '<div class="cm-btns"><button class="btn o" data-act="x">ปิด</button></div>');
      await refreshVariantStock();
      if(typeof refresh==="function")refresh();
    };
  }
}

/* ===== Micro UX: press · skeleton · success check ===== */
function ysEnsureMicroCss(){
  if(document.getElementById("ys-micro-css")) return;
  var st=document.createElement("style");
  st.id="ys-micro-css";
  st.textContent=
    ".btn,.btn.o,button.btn,nav a,[data-act],.var,.p,.cat{transition:transform .12s ease,box-shadow .15s ease,filter .15s ease}"+ 
    ".btn:active:not(:disabled),.btn.o:active:not(:disabled),button.btn:active:not(:disabled),nav a:active,[data-act]:active,.var:active,.p:active{transform:scale(.95)}"+ 
    ".btn:not(:disabled):hover{filter:brightness(1.06)}"+ 
    "@keyframes ys-shimmer{0%{background-position:200% 0}100%{background-position:-200% 0}}"+ 
    ".ys-skel{background:linear-gradient(90deg,rgba(255,255,255,.05) 0%,rgba(255,255,255,.13) 45%,rgba(255,255,255,.05) 90%);background-size:200% 100%;animation:ys-shimmer 1.15s ease-in-out infinite;border-radius:10px}"+ 
    ".ys-skel-panel{width:min(320px,86vw);padding:8px}"+ 
    ".ys-skel-line{height:12px;margin:10px 0}"+ 
    ".ys-skel-card{height:72px;margin:12px 0;border-radius:14px}"+ 
    ".ys-skel-avatar{width:42px;height:42px;border-radius:50%;margin-bottom:10px}"+ 
    "#ld.ys-skel-on{display:flex;align-items:center;justify-content:center;background:rgba(8,2,14,.55);backdrop-filter:blur(2px)}"+ 
    "#ld.ys-skel-on .spin{display:none!important}"+ 
    "@keyframes ys-pop{0%{transform:scale(0);opacity:0}65%{transform:scale(1.12)}100%{transform:scale(1);opacity:1}}"+ 
    "@keyframes ys-draw{to{stroke-dashoffset:0}}"+ 
    ".ys-check{width:58px;height:58px;border-radius:50%;background:#22c55e;display:flex;align-items:center;justify-content:center;margin:6px auto 10px;box-shadow:0 0 0 6px rgba(34,197,94,.18);animation:ys-pop .34s ease}"+ 
    ".ys-check svg{width:30px;height:30px;stroke:#fff;fill:none;stroke-width:2.8;stroke-linecap:round;stroke-linejoin:round}"+ 
    ".ys-check path{stroke-dasharray:48;stroke-dashoffset:48;animation:ys-draw .38s ease .12s forwards}";
  document.head.appendChild(st);
}

function ysSkelHtml(){
  return '<div class="ys-skel-panel">'+
    '<div class="ys-skel ys-skel-avatar"></div>'+
    '<div class="ys-skel ys-skel-line" style="width:48%"></div>'+
    '<div class="ys-skel ys-skel-card"></div>'+
    '<div class="ys-skel ys-skel-line"></div>'+
    '<div class="ys-skel ys-skel-line" style="width:72%"></div>'+
    '<div class="ys-skel ys-skel-line" style="width:56%"></div>'+
  '</div>';
}

var __ysRouteLock=false;
var __ysLoadTimer=null;
function ysShowLoad(){
  ysEnsureMicroCss();
  var ld=document.getElementById("ld");
  if(ld){
    if(!ld.querySelector(".ys-skel-panel")){
      var hold=document.createElement("div");
      hold.className="ys-skel-hold";
      hold.innerHTML=ysSkelHtml();
      ld.appendChild(hold);
    }
    ld.classList.add("ys-skel-on");
  }
  if(typeof showLoad==="function") showLoad();
  if(__ysLoadTimer) clearTimeout(__ysLoadTimer);
  __ysLoadTimer=setTimeout(ysHideLoad, 700);
}
function ysHideLoad(){
  if(__ysLoadTimer){clearTimeout(__ysLoadTimer);__ysLoadTimer=null;}
  if(typeof hideLoad==="function") hideLoad();
  var ld=document.getElementById("ld");
  if(ld) ld.classList.remove("ys-skel-on");
}
function installPageTransitions(){
  ysEnsureMicroCss();

  if(typeof route==="function" && !route.__ysPatched){
    var _route=route;
    route=async function(){
      if(__ysRouteLock){
        try{return await _route.apply(this,arguments);}catch(e){}
        return;
      }
      __ysRouteLock=true;
      var t0=Date.now();
      ysShowLoad();
      try{
        await _route.apply(this,arguments);
      }finally{
        var left=Math.max(0, 160-(Date.now()-t0));
        setTimeout(function(){
          ysHideLoad();
          __ysRouteLock=false;
        }, left);
      }
    };
    route.__ysPatched=true;
  }

  if(!window.__ysNavFx){
    window.__ysNavFx=true;
    document.addEventListener("click",function(e){
      var a=e.target.closest&&e.target.closest("nav a[href^='#'], a.mi[href^='#']");
      if(!a) return;
      var href=a.getAttribute("href")||"";
      if(!href||href.charAt(0)!=="#") return;
      var next=href.slice(1)||"home";
      var cur=(location.hash||"#home").slice(1);
      if(next===cur) return;
      ysShowLoad();
    },true);
  }
}

(function(){
document.addEventListener("click",function(e){var t=e.target.closest&&e.target.closest("[data-act],a[href='#admin']");if(!t)return;var act=t.getAttribute("data-act");var href=t.getAttribute("href")||"";if(act==="admin"||href==="#admin"){goAdmin(e);return;}if(act==="adm-pick-prod"){e.preventDefault();__adminProduct=+t.dataset.id;__adminVariant=null;adminWithLoad();return;}if(act==="adm-pick-var"){e.preventDefault();__adminVariant=t.dataset.v;adminWithLoad();return;}if(act==="adm-back-prod"){e.preventDefault();__adminProduct=null;__adminVariant=null;adminWithLoad();return;}if(act==="adm-back-var"){e.preventDefault();__adminVariant=null;adminWithLoad();return;}if(act==="fillkeys"){e.preventDefault();openFillKeys(+t.dataset.id,t.dataset.n,t.dataset.v);return;}if(act==="savekeys"){e.preventDefault();saveKeys(+t.dataset.id,t.dataset.v);return;}if(act==="out"){e.preventDefault();(async function(){try{await SB.auth.signOut();}catch(err){}location.hash="home";if(typeof refresh==="function")await refresh();else location.reload();})();return;}},true);
var tries=0;var timer=setInterval(function(){
  tries++;
  if(typeof product==="function"&&typeof VARIANTS!=="undefined"){
    clearInterval(timer);
    patchProductStock();
    refreshVariantStock();
    ysEnsureMicroCss();
    installPageTransitions();
  }else if(tries>80){
    clearInterval(timer);
    ysEnsureMicroCss();
    installPageTransitions();
  }
},100);
window.addEventListener("hashchange",function(){if((location.hash||"").slice(1)==="admin")goAdmin();},true);
})();
;(function(){
  function loadTopup(){
    var t=document.createElement("script");
    t.src="topup-page.js?v=7";
    document.body.appendChild(t);
  }
  var s=document.createElement("script");
  s.src="pp-qr.js?v=2";
  s.onload=loadTopup;
  s.onerror=loadTopup;
  document.body.appendChild(s);
})();
