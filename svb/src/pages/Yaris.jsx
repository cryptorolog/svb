import { useState, useEffect, useRef } from "react";
import { ref, onValue, set, push, update, get, remove } from "firebase/database";
import { doc, updateDoc, increment } from "firebase/firestore";
import { collection, getDocs, limit, query } from "firebase/firestore";
import { rtdb, db } from "../firebase";
import { useAuth } from "../contexts/AuthContext";
import { RENK } from "../constants";
import BottomNav from "../components/BottomNav";

export default function Yaris({ setE, bildir }) {
  const { user, profil } = useAuth();
  const [odalar, setOdalar]     = useState([]);
  const [odaAdi, setOdaAdi]     = useState("");
  const [soruSayisi, setSoruS]  = useState(5);
  const [anonim, setAnonim]     = useState(false);
  const [sorular, setSorular]   = useState([]);
  const [aktifOda, setAktifOda] = useState(null);
  const [oyun, setOyun]         = useState(null);
  const [soruIdx, setSIdx]      = useState(0);
  const [secilen, setSec]       = useState(null);
  const [sure, setSure]         = useState(15);
  const [yildizlar, setYildizlar] = useState({});
  const sureRef = useRef();

  const adim = anonim ? "Anonim" : (profil?.ad || "?");

  // Soru yükle
  useEffect(() => {
    getDocs(query(collection(db,"sorular"),limit(300))).then(snap=>{
      setSorular(snap.docs.map(d=>({id:d.id,...d.data()})));
    }).catch(()=>{});

    // Odaları dinle
    return onValue(ref(rtdb,"yarislar"), snap=>{
      if (snap.exists()) {
        const data = snap.val();
        setOdalar(Object.entries(data)
          .map(([id,v])=>({id,...v}))
          .filter(o=>o.durum==="bekliyor")
          .sort((a,b)=>b.olusturuldu-a.olusturuldu));
      } else setOdalar([]);
    });
  }, []);

  // Aktif oda dinle
  useEffect(() => {
    if (!aktifOda) return;
    return onValue(ref(rtdb,`yarislar/${aktifOda}`), snap=>{
      if (!snap.exists()) { setAktifOda(null); setOyun(null); return; }
      const data = snap.val();
      setOyun(data);
      if (data.soruIdx !== undefined) setSIdx(data.soruIdx);
    });
  }, [aktifOda]);

  // Süre sayacı
  useEffect(() => {
    if (!oyun || oyun.durum!=="oynuyor") return;
    setSure(15);
    clearInterval(sureRef.current);
    sureRef.current = setInterval(()=>{
      setSure(s=>{
        if (s<=1) { clearInterval(sureRef.current); if(!secilen) cevapVer(null); return 0; }
        return s-1;
      });
    },1000);
    return ()=>clearInterval(sureRef.current);
  }, [soruIdx, oyun?.durum]);

  async function odaOlustur() {
    if (!odaAdi.trim()) { bildir("Oda adı girin!","hata"); return; }
    if (!sorular.length) { bildir("Sorular henüz yüklenmedi","hata"); return; }
    const secilenSorular = [...sorular].sort(()=>Math.random()-.5).slice(0,soruSayisi);
    const yeniRef = await push(ref(rtdb,"yarislar"),{
      ad: odaAdi.trim(),
      kurucuId: user.uid,
      kurucuAd: adim,
      durum: "bekliyor",
      soruSayisi,
      sorular: secilenSorular.map(s=>({id:s.id,soru:s.soru,a:s.a,b:s.b,c:s.c,d:s.d,e:s.e||"",dogru:s.dogru})),
      oyuncular: { [user.uid]: { ad:adim, puan:0, hazir:false, anonim } },
      soruIdx: 0,
      sonuclar: {},
      olusturuldu: Date.now(),
    });
    setOdaAdi("");
    setAktifOda(yeniRef.key);
  }

  async function odaKatil(oda) {
    const oyuncular = oda.oyuncular||{};
    if (Object.keys(oyuncular).length>=2) { bildir("Oda dolu!","hata"); return; }
    await update(ref(rtdb,`yarislar/${oda.id}/oyuncular/${user.uid}`),{ ad:adim, puan:0, hazir:false, anonim });
    setAktifOda(oda.id);
  }

  async function hazirOl() {
    if (!aktifOda||!oyun) return;
    await update(ref(rtdb,`yarislar/${aktifOda}/oyuncular/${user.uid}`),{ hazir:true });
    const snap = await get(ref(rtdb,`yarislar/${aktifOda}/oyuncular`));
    if (snap.exists()) {
      const oys = snap.val();
      if (Object.keys(oys).length>=2 && Object.values(oys).every(o=>o.hazir)) {
        await update(ref(rtdb,`yarislar/${aktifOda}`),{ durum:"oynuyor" });
      }
    }
  }

  async function cevapVer(sik) {
    if (secilen || !aktifOda || !oyun || oyun.durum!=="oynuyor") return;
    setSec(sik||"bos");
    clearInterval(sureRef.current);
    const mevcutSoru = oyun.sorular?.[soruIdx];
    const isDogru = sik && sik===mevcutSoru?.dogru;
    const puanEkle = isDogru ? sure*10 : 0;

    await update(ref(rtdb,`yarislar/${aktifOda}/sonuclar/${soruIdx}/${user.uid}`),{ cevap:sik||"", dogru:isDogru, sure, zaman:Date.now() });
    if (puanEkle>0) {
      const mevcutPuan = oyun.oyuncular?.[user.uid]?.puan || 0;
      await update(ref(rtdb,`yarislar/${aktifOda}/oyuncular/${user.uid}`),{ puan:mevcutPuan+puanEkle });
      // Yıldız animasyonu
      setYildizlar(y=>({...y,[soruIdx]:isDogru}));
    }

    // 2 saniye sonra sonraki soruya geç
    setTimeout(async()=>{
      const snap = await get(ref(rtdb,`yarislar/${aktifOda}`));
      if (!snap.exists()) return;
      const data = snap.val();
      const oyuncuSayisi = Object.keys(data.oyuncular||{}).length;
      const cevapSayisi = Object.keys(data.sonuclar?.[soruIdx]||{}).length;

      if (cevapSayisi>=oyuncuSayisi || true) { // her zaman geç
        setSec(null);
        const sonraki = soruIdx+1;
        if (sonraki>=(data.sorular?.length||5)) {
          await update(ref(rtdb,`yarislar/${aktifOda}`),{ durum:"bitti" });
          // Yıldız ekle kazanana
          const oyuncular = data.oyuncular||{};
          const kazanan = Object.entries(oyuncular).sort((a,b)=>(b[1].puan||0)-(a[1].puan||0))[0];
          if (kazanan && kazanan[0]===user.uid && !anonim) {
            try { await updateDoc(doc(db,"uyeler",user.uid),{ yildiz:increment(1), puan:increment(oyuncular[user.uid]?.puan||0) }); } catch {}
          }
        } else {
          await update(ref(rtdb,`yarislar/${aktifOda}`),{ soruIdx:sonraki });
        }
      }
    },2000);
  }

  function odayiTerk() {
    setAktifOda(null); setOyun(null); setSec(null); setSIdx(0); setYildizlar({});
  }

  // ═══ SONUÇ EKRANI ═══
  if (aktifOda && oyun?.durum==="bitti") {
    const oyuncular = oyun.oyuncular||{};
    const sirali = Object.entries(oyuncular).sort((a,b)=>(b[1].puan||0)-(a[1].puan||0));
    const benimSiram = sirali.findIndex(([id])=>id===user.uid);
    return (
      <div style={{ width:"100%",maxWidth:480,minHeight:"100vh",display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",padding:24,gap:20 }}>
        <div style={{ fontSize:64,animation:"starPop .5s ease" }}>{benimSiram===0?"🏆":"🥈"}</div>
        <div style={{ fontSize:22,fontWeight:900,textAlign:"center",color:benimSiram===0?RENK.altin:RENK.text }}>{benimSiram===0?"Kazandınız! ⭐":"İyi Mücadele!"}</div>
        <div style={{ width:"100%",background:RENK.bg2,borderRadius:20,padding:20 }}>
          {sirali.map(([id,o],i)=>(
            <div key={id} style={{ display:"flex",alignItems:"center",gap:12,padding:"12px 0",borderBottom:i<sirali.length-1?`1px solid ${RENK.border}`:"none" }}>
              <div style={{ fontSize:22 }}>{i===0?"🥇":"🥈"}</div>
              <div style={{ flex:1 }}>
                <div style={{ fontWeight:700 }}>{o.ad}{id===user.uid?" (Sen)":""}</div>
                {o.anonim && <div style={{ fontSize:10,color:RENK.text3 }}>Anonim</div>}
              </div>
              <div style={{ fontSize:20,fontWeight:900,color:i===0?RENK.altin:RENK.text2 }}>{o.puan||0} puan</div>
            </div>
          ))}
        </div>
        <div style={{ display:"flex",gap:10,width:"100%" }}>
          <button onClick={()=>{ remove(ref(rtdb,`yarislar/${aktifOda}`)); odayiTerk(); }} style={{ flex:1,padding:"13px",background:`linear-gradient(135deg,${RENK.altin},${RENK.altin2})`,border:"none",borderRadius:12,color:"#0a0e1a",fontWeight:800 }}>Ana Sayfa</button>
        </div>
      </div>
    );
  }

  // ═══ OYUN EKRANI ═══
  if (aktifOda && oyun?.durum==="oynuyor") {
    const mevcutSoru = oyun.sorular?.[soruIdx];
    const oyuncular = oyun.oyuncular||{};
    const benimCevap = oyun.sonuclar?.[soruIdx]?.[user.uid];
    if (!mevcutSoru) return null;
    return (
      <div style={{ width:"100%",maxWidth:480,minHeight:"100vh",display:"flex",flexDirection:"column",padding:"0 14px 20px" }}>
        {/* SKORLAR */}
        <div style={{ display:"flex",gap:8,padding:"14px 0 10px" }}>
          {Object.entries(oyuncular).map(([id,o])=>(
            <div key={id} style={{ flex:1,background:id===user.uid?RENK.altin+"22":RENK.bg2,border:`1px solid ${id===user.uid?RENK.altin:RENK.border}`,borderRadius:12,padding:"10px",textAlign:"center" }}>
              <div style={{ fontSize:11,fontWeight:700,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap" }}>{o.ad}</div>
              <div style={{ fontSize:20,fontWeight:900,color:id===user.uid?RENK.altin:RENK.text2 }}>{o.puan||0}</div>
            </div>
          ))}
        </div>

        {/* SÜRE */}
        <div style={{ textAlign:"center",marginBottom:10 }}>
          <div style={{ fontSize:30,fontWeight:900,color:sure<=5?"#ef4444":RENK.altin,animation:sure<=5?"pulse .5s infinite":"none" }}>{sure}s</div>
          <div style={{ height:4,background:RENK.bg3,borderRadius:100,overflow:"hidden",marginTop:4 }}>
            <div style={{ height:"100%",background:sure<=5?"#ef4444":`linear-gradient(90deg,${RENK.altin},${RENK.altin2})`,borderRadius:100,width:`${(sure/15)*100}%`,transition:"width 1s linear" }}/>
          </div>
        </div>

        {/* KART */}
        <div style={{ background:RENK.bg2,border:`1px solid ${RENK.border}`,borderRadius:22,padding:"20px 16px",flex:1,display:"flex",flexDirection:"column",gap:14 }}>
          <div style={{ fontSize:9,color:RENK.altin,fontWeight:700 }}>Soru {soruIdx+1}/{oyun.sorular?.length}</div>
          <div style={{ fontSize:15,lineHeight:1.65,fontWeight:500 }}>{mevcutSoru.soru}</div>
          <div style={{ display:"flex",flexDirection:"column",gap:8 }}>
            {["a","b","c","d","e"].filter(s=>mevcutSoru[s]).map(sik=>{
              let bg=RENK.bg,brd=RENK.border,opa=1;
              if (benimCevap) {
                if (sik===mevcutSoru.dogru) { bg="#022c22"; brd="#10b981"; }
                else if (sik===benimCevap.cevap) { bg="#2d0a0a"; brd="#ef4444"; }
                else opa=0.3;
              }
              return (
                <button key={sik} onClick={()=>!benimCevap&&cevapVer(sik)} style={{ display:"flex",alignItems:"flex-start",gap:10,padding:"11px 13px",background:bg,border:`1.5px solid ${brd}`,borderRadius:11,color:RENK.text,textAlign:"left",opacity:opa,transition:"all .15s" }}>
                  <span style={{ background:RENK.bg3,borderRadius:6,padding:"2px 7px",fontWeight:800,fontSize:10,color:RENK.altin,minWidth:24,textAlign:"center" }}>{sik.toUpperCase()}</span>
                  <span style={{ fontSize:14,lineHeight:1.45 }}>{mevcutSoru[sik]}</span>
                </button>
              );
            })}
          </div>
          {benimCevap && (
            <div style={{ textAlign:"center",fontSize:13,fontWeight:700,color:benimCevap.dogru?"#10b981":"#ef4444" }}>
              {benimCevap.dogru?`✅ Doğru! +${benimCevap.sure*10} puan`:"❌ Yanlış"} · Rakip bekleniyor…
            </div>
          )}
        </div>
      </div>
    );
  }

  // ═══ BEKLEME EKRANI ═══
  if (aktifOda && oyun?.durum==="bekliyor") {
    const oyuncular = oyun.oyuncular||{};
    const benHazir = oyuncular[user.uid]?.hazir;
    return (
      <div style={{ width:"100%",maxWidth:480,minHeight:"100vh",display:"flex",flexDirection:"column",padding:20 }}>
        <button onClick={odayiTerk} style={{ alignSelf:"flex-start",background:RENK.bg2,border:"none",borderRadius:9,padding:"8px 14px",color:RENK.text,marginBottom:20 }}>← Çık</button>
        <div style={{ background:RENK.bg2,borderRadius:20,padding:24,textAlign:"center" }}>
          <div style={{ fontSize:20,fontWeight:800,marginBottom:4 }}>{oyun.ad}</div>
          <div style={{ fontSize:12,color:RENK.text2,marginBottom:20 }}>⚡ {oyun.soruSayisi} Soruluk Yarış · {Object.keys(oyuncular).length}/2 oyuncu</div>
          {Object.entries(oyuncular).map(([id,o])=>(
            <div key={id} style={{ display:"flex",justifyContent:"space-between",alignItems:"center",background:RENK.bg3,borderRadius:11,padding:"12px 16px",marginBottom:8 }}>
              <span style={{ fontWeight:600 }}>{o.ad}{id===user.uid?" (Sen)":""}</span>
              <span style={{ fontSize:12,color:o.hazir?"#10b981":RENK.text3 }}>{o.hazir?"✅ Hazır":"⏳ Bekliyor"}</span>
            </div>
          ))}
          <div style={{ fontSize:11,color:RENK.text3,margin:"12px 0 16px" }}>
            {Object.keys(oyuncular).length<2 ? "Rakip bekleniyor…" : "Tüm oyuncular hazır olunca başlar"}
          </div>
          {!benHazir ? (
            <button onClick={hazirOl} style={{ width:"100%",padding:"14px",background:`linear-gradient(135deg,${RENK.altin},${RENK.altin2})`,border:"none",borderRadius:12,color:"#0a0e1a",fontWeight:800,fontSize:15 }}>✅ Hazırım!</button>
          ) : (
            <div style={{ color:"#10b981",fontWeight:700,padding:"14px 0" }}>Rakip bekleniyor…</div>
          )}
        </div>
      </div>
    );
  }

  // ═══ LOBİ ═══
  return (
    <div style={{ width:"100%",maxWidth:480,minHeight:"100vh",paddingBottom:90 }}>
      <div style={{ padding:"16px 16px 12px" }}>
        <h2 style={{ fontSize:20,fontWeight:900,margin:0 }}>⚡ Online Yarış</h2>
        <div style={{ fontSize:11,color:RENK.text2,marginTop:4 }}>İki kişilik soru yarışması</div>
      </div>

      {/* ODA OLUŞTUR */}
      <div style={{ margin:"0 14px 14px",background:RENK.bg2,border:`1px solid ${RENK.border}`,borderRadius:16,padding:18 }}>
        <div style={{ fontSize:14,fontWeight:800,marginBottom:12 }}>➕ Yeni Oda Aç</div>

        <input style={{ width:"100%",padding:"11px 14px",background:RENK.bg,border:`1px solid ${RENK.border}`,borderRadius:10,color:RENK.text,fontSize:14,outline:"none",marginBottom:10 }}
          placeholder="Oda adı…" value={odaAdi} onChange={e=>setOdaAdi(e.target.value)}/>

        <div style={{ fontSize:11,color:RENK.text2,marginBottom:8 }}>Soru sayısı:</div>
        <div style={{ display:"flex",gap:8,marginBottom:12 }}>
          {[5,10].map(n=>(
            <button key={n} onClick={()=>setSoruS(n)} style={{
              flex:1,padding:"10px",background:soruSayisi===n?`linear-gradient(135deg,${RENK.altin},${RENK.altin2})`:RENK.bg,
              border:`1px solid ${soruSayisi===n?RENK.altin:RENK.border}`,
              borderRadius:10,color:soruSayisi===n?"#0a0e1a":RENK.text2,fontWeight:700,fontSize:14,
            }}>{n} Soru</button>
          ))}
        </div>

        <label style={{ display:"flex",alignItems:"center",gap:8,fontSize:13,color:RENK.text2,marginBottom:12,cursor:"pointer" }}>
          <div onClick={()=>setAnonim(a=>!a)} style={{
            width:22,height:22,borderRadius:6,
            background:anonim?`linear-gradient(135deg,${RENK.altin},${RENK.altin2})`:RENK.bg,
            border:`1.5px solid ${anonim?RENK.altin:RENK.border}`,
            display:"flex",alignItems:"center",justifyContent:"center",
            color:"#0a0e1a",fontSize:12,fontWeight:900,
          }}>{anonim?"✓":""}</div>
          Anonim katıl (adın görünmez)
        </label>

        <button onClick={odaOlustur} style={{ width:"100%",padding:"13px",background:`linear-gradient(135deg,${RENK.altin},${RENK.altin2})`,border:"none",borderRadius:11,color:"#0a0e1a",fontWeight:800,fontSize:14 }}>
          Oda Oluştur
        </button>
      </div>

      {/* AÇIK ODALAR */}
      <div style={{ padding:"0 14px" }}>
        <div style={{ fontSize:10,fontWeight:700,color:RENK.text3,letterSpacing:"0.1em",textTransform:"uppercase",marginBottom:10 }}>
          Açık Odalar ({odalar.length})
        </div>
        {!odalar.length && <div style={{ textAlign:"center",color:RENK.text3,padding:20,fontSize:12,background:RENK.bg2,borderRadius:14 }}>Açık oda yok. İlk siz açın!</div>}
        {odalar.filter(o=>!Object.keys(o.oyuncular||{}).includes(user.uid)).map(oda=>{
          const oyuncuSayisi = Object.keys(oda.oyuncular||{}).length;
          return (
            <div key={oda.id} style={{ background:RENK.bg2,border:`1px solid ${RENK.border}`,borderRadius:14,padding:"14px 16px",marginBottom:8,display:"flex",alignItems:"center",gap:12 }}>
              <div style={{ flex:1 }}>
                <div style={{ fontSize:14,fontWeight:700 }}>{oda.ad}</div>
                <div style={{ fontSize:11,color:RENK.text2,marginTop:2 }}>
                  {oda.kurucuAd} · {oda.soruSayisi} soru · {oyuncuSayisi}/2 oyuncu
                </div>
              </div>
              <button onClick={()=>odaKatil(oda)} disabled={oyuncuSayisi>=2} style={{
                padding:"9px 18px",background:oyuncuSayisi>=2?RENK.bg3:`linear-gradient(135deg,${RENK.altin},${RENK.altin2})`,
                border:"none",borderRadius:10,color:oyuncuSayisi>=2?RENK.text3:"#0a0e1a",fontWeight:800,fontSize:13,
              }}>
                {oyuncuSayisi>=2?"Dolu":"Katıl"}
              </button>
            </div>
          );
        })}
      </div>

      <BottomNav ekran="yaris" setE={setE}/>
    </div>
  );
}
