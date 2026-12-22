/* YODstore auto topup - PromptPay QR + TrueMoney logo */
(function(){
  var PAY_TM_PHONE="0839319627";
  var PAY_TM_NAME="ธีรเทพ อินทร์ใส";
  var QR_IMG=window.__YOD_PP_QR||"";

  function bahtLocal(n){
    if(typeof baht==="function") return baht(n);
    return Number(n||0).toLocaleString("th-TH")+" บาท";
  }

  function tmHeader(title, sub){
    return '<div style="display:flex;gap:12px;align-items:center;margin-bottom:12px">'+
      '<img src="tm.PNG" alt="TrueMoney" width="48" height="48" style="border-radius:12px;background:#fff;object-fit:contain">'+
      '<div><div style="font-weight:700;font-size:16px">'+title+'</div>'+
      '<div class="mu" style="font-size:12px">'+sub+'</div></div></div>';
  }

  function renderPayPanel(){
    var m=window.__payMethod||"truemoney";
    var el=document.getElementById("pay-panel");
    if(!el) return;
    document.querySelectorAll('[data-act="paym"]').forEach(function(x){
      x.classList.toggle("on", x.dataset.m===m);
    });

    if(m==="envelope"){
      el.innerHTML=
        tmHeader("ซองอังเปา TrueMoney","วางลิงก์ซอง · ยอดเข้าอัตโนมัติ")+
        '<input id="lk" placeholder="https://gift.truemoney.com/campaign/?v=...">'+
        '<button class="btn" style="margin-top:10px" data-act="topup">ยืนยันรับซอง</button>';
      return;
    }

    if(m==="promptpay"){
      el.innerHTML=
        '<div style="text-align:center;margin-bottom:12px">'+
          '<b style="display:block;margin-bottom:8px">สแกน QR พร้อมเพย์</b>'+
          (QR_IMG
            ? '<img src="'+QR_IMG+'" alt="PromptPay QR" style="width:min(280px,100%);border-radius:12px;background:#fff;padding:8px">'
            : '<div class="mu">กำลังโหลด QR...</div>')+
          '<div style="margin-top:8px"><b>'+PAY_TM_NAME+'</b></div>'+
          '<small class="mu">สแกนแล้วโอน → แนบสลิปด้านล่าง · ไม่ใช้เบอร์</small>'+
        '</div>'+
        '<small class="mu">ขั้นต่ำ 10 บาท · เครดิตเข้าทันทีหลังแนบสลิป</small>'+
        '<input id="tp-amt" type="number" min="10" step="1" placeholder="จำนวนเงินที่โอน (บาท)" style="margin-top:8px">'+
        '<label class="mu" style="display:block;margin:10px 0 6px">แนบสลิปโอนเงิน</label>'+
        '<input id="tp-slip" type="file" accept="image/*" style="width:100%;color:var(--tx)">'+
        '<textarea id="tp-note" rows="2" placeholder="หมายเหตุ (ถ้ามี)" style="width:100%;margin-top:10px;padding:12px;border-radius:12px;border:1px solid var(--line);background:var(--in);color:var(--tx)"></textarea>'+
        '<button class="btn" style="margin-top:12px" data-act="reqtopup">ยืนยันเติมเงิน</button>';
      return;
    }

    el.innerHTML=
      tmHeader("โอน TrueMoney","เบอร์ "+PAY_TM_PHONE+" · แนบสลิป")+
      '<div style="margin-bottom:12px">'+
        '<div class="row"><span class="mu">ชื่อบัญชี</span><b>'+PAY_TM_NAME+'</b></div>'+
        '<div class="row"><span class="mu">เบอร์ TrueMoney</span><b style="color:var(--g);font-size:18px">'+PAY_TM_PHONE+'</b></div>'+
        '<button class="btn o" style="margin-top:8px;width:auto;padding:8px 14px" data-act="copy" data-v="'+PAY_TM_PHONE+'">คัดลอกเบอร์</button>'+
      '</div>'+
      '<small class="mu">โอนแล้วแนบสลิป · ขั้นต่ำ 10 บาท · เข้าทันที</small>'+
      '<input id="tp-amt" type="number" min="10" step="1" placeholder="จำนวนเงินที่โอน (บาท)" style="margin-top:8px">'+
      '<label class="mu" style="display:block;margin:10px 0 6px">แนบสลิปโอนเงิน</label>'+
      '<input id="tp-slip" type="file" accept="image/*" style="width:100%;color:var(--tx)">'+
      '<textarea id="tp-note" rows="2" placeholder="หมายเหตุ (ถ้ามี)" style="width:100%;margin-top:10px;padding:12px;border-radius:12px;border:1px solid var(--line);background:var(--in);color:var(--tx)"></textarea>'+
      '<button class="btn" style="margin-top:12px" data-act="reqtopup">ยืนยันเติมเงิน</button>';
  }
  window.renderPayPanel=renderPayPanel;

  async function submitTopupRequest(){
    var m=window.__payMethod||"truemoney";
    var amt=Number((document.getElementById("tp-amt")||{}).value||0);
    var note=((document.getElementById("tp-note")||{}).value||"").trim();
    var fileEl=document.getElementById("tp-slip");
    var file=fileEl&&fileEl.files&&fileEl.files[0];
    if(!amt||amt<10) return toast("ยอดขั้นต่ำ 10 บาท");
    if(!file) return toast("กรุณาแนบสลิป");
    if(typeof me==="undefined"||!me) return toast("กรุณาเข้าสู่ระบบ");
    var btn=document.querySelector('[data-act="reqtopup"]');
    if(btn){btn.disabled=true;btn.innerHTML='<span class="spin spin-sm"></span>กำลังตรวจสอบสลิป...';}
    try{
      var ext=(file.name.split(".").pop()||"jpg").toLowerCase();
      if(["jpeg","jpg","png","webp","heic"].indexOf(ext)<0) ext="jpg";
      var path=me.id+"/"+Date.now()+"."+ext;
      var up=await SB.storage.from("slips").upload(path, file, {contentType:file.type||"image/jpeg", upsert:false});
      if(up.error) throw up.error;
      var res=await SB.rpc("ys_auto_topup_slip",{p_amount:amt,p_method:m,p_slip_path:path,p_note:note||null});
      if(res.error) throw res.error;
      var data=res.data||{};
      toast("เติมเงินสำเร็จ +"+bahtLocal(data.amount||amt));
      if(typeof refresh==="function") await refresh();
      else if(typeof topup==="function") await topup();
    }catch(err){
      toast((err&&err.message)||String(err));
      if(btn){btn.disabled=false;btn.textContent="ยืนยันเติมเงิน";}
    }
  }
  window.submitTopupRequest=submitTopupRequest;

  function patchTopupUI(){
    if(typeof topup!=="function") return;
    topup=async function(){
      var hist=[];
      try{
        var r=await SB.from("ys_topups").select("*").order("created_at",{ascending:false}).limit(20);
        hist=r.data||[];
      }catch(e){}
      var bal=(typeof prof!=="undefined"&&prof&&prof.balance!=null)?prof.balance:0;
      var histHtml=hist.length?hist.map(function(t){
        var st=t.status||"approved";
        var stLabel=st==="pending"?"รอตรวจสอบ":st==="rejected"?"ปฏิเสธ":"สำเร็จ";
        var stColor=st==="pending"?"#ffc107":st==="rejected"?"#ff6b6b":"#3dd68c";
        var method=t.method==="promptpay"?"พร้อมเพย์":t.method==="truemoney"?"โอนทรูมันนี่":(t.method==="envelope"||!t.method)?"ซองอังเปา":t.method;
        return '<div class="box row"><div><small class="mu">'+new Date(t.created_at).toLocaleString("th-TH")+'</small><div style="font-size:12px;color:#a87a86">'+method+' · <span style="color:'+stColor+'">'+stLabel+'</span></div></div><b style="color:'+stColor+'">+'+bahtLocal(t.amount)+'</b></div>';
      }).join(""):'<p class="mu c">ยังไม่มีรายการ</p>';

      $("#app").innerHTML=
        '<h2 class="sec">เติมเงินเข้าสู่ระบบ</h2>'+
        '<div class="box"><small>ยอดเงินคงเหลือ</small><div class="bal">'+bahtLocal(bal)+'</div></div>'+
        '<div class="box">'+
          '<div class="row" style="margin-bottom:10px"><b>เลือกช่องทาง</b></div>'+
          '<div class="vars" style="grid-template-columns:1fr">'+
            '<div class="var on" data-act="paym" data-m="truemoney">'+
              '<div style="display:flex;gap:10px;align-items:center">'+
                '<img src="tm.PNG" width="36" height="36" style="border-radius:8px;background:#fff;object-fit:contain">'+
                '<div><div class="vl">โอน TrueMoney (เบอร์)</div><div class="vs">'+PAY_TM_PHONE+' · แนบสลิป · เข้าทันที</div></div>'+
              '</div>'+
            '</div>'+
            '<div class="var" data-act="paym" data-m="promptpay"><div class="vl">พร้อมเพย์ (สแกน QR)</div><div class="vs">สแกน QR · แนบสลิป · เข้าทันที</div></div>'+
            '<div class="var" data-act="paym" data-m="envelope">'+
              '<div style="display:flex;gap:10px;align-items:center">'+
                '<img src="tm.PNG" width="36" height="36" style="border-radius:8px;background:#fff;object-fit:contain">'+
                '<div><div class="vl">ซองอังเปา TrueMoney</div><div class="vs">วางลิงก์ซอง · เข้าอัตโนมัติ</div></div>'+
              '</div>'+
            '</div>'+
          '</div>'+
        '</div>'+
        '<div class="box" id="pay-panel"></div>'+
        '<h2 class="sec">ประวัติการเติมเงิน</h2>'+histHtml;

      window.__payMethod="truemoney";
      renderPayPanel();
    };
  }

  document.addEventListener("click", function(e){
    var t=e.target.closest && e.target.closest("[data-act]");
    if(!t) return;
    var act=t.getAttribute("data-act");
    if(act==="paym"){
      e.preventDefault();
      window.__payMethod=t.dataset.m||"truemoney";
      renderPayPanel();
      return;
    }
    if(act==="reqtopup"){
      e.preventDefault();
      submitTopupRequest();
      return;
    }
  }, true);

  var tries=0;
  var timer=setInterval(function(){
    tries++;
    if(typeof topup==="function" && typeof SB!=="undefined"){
      clearInterval(timer);
      patchTopupUI();
    }else if(tries>80) clearInterval(timer);
  },100);
})();
