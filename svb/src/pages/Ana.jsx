import { useState, useEffect } from "react";
import { collection, query, where, getDocs, limit } from "firebase/firestore";
import { ref, onValue } from "firebase/database";
import { db, rtdb } from "../firebase";
import { useAuth } from "../contexts/AuthContext";
import { RENK, SINAV_TARIHI, DEMO_LIMIT } from "../constants";
import BottomNav from "../components/BottomNav";

function gunFarki(d) { return Math.max(0, Math.ceil((new Date(d)-new Date())/86400000)); }
function getGunluk() {
  const b = new Date().toDateString();
  try { const g = JSON.parse(localStorage.getItem("svb_gunluk")||'{"t":"","n":0}'); return g.t===b?g.n:0; } catch { return 0; }
}

export default function Ana({ setE, soruBaslat, bildir }) {
  const { profil } = useAuth();
  const [sorular, setSorular] = useState([]);
  const [konular, setKonular] = useState([]);
  const [online, setOnline] = useState(0);
  const [yukleniyor, setYuk] = useState(true);
  const [acilAc, setAcilAc] = useState(false);
  const gunluk = getGunluk();
  const istat = (() => { try { return JSON.parse(localStorage.getItem("svb_istat")||'{"d":0,"y":0,"k":{}}'); } catch { return {d:0,y:0,k:{}}; } })();
  const hata = JSON.parse(localStorage.getItem("svb_hata")||"[]");
  const gun = gunFarki(SINAV_TARIHI);
  const toplam = istat.d+istat.y;
  const oran = toplam>0?Math.round((istat.d/toplam)*100):0;

  useEffect(() => {
    async function yukle() {
      try {
        let q = query(collection(db,"sorular"), where("unvanlar","array-contains",profil?.unvan||""), limit(500));
        let snap = await getDocs(q);
        if (snap.empty) { q=query(collection(db,"sorular"),limit(500)); snap=await getDocs(q); }
        const data = snap.docs.map((d,i)=>({id:d.id,...d.data(),idx:i}));
        setSorular(data);
        setKonular([...new Set(data.map(s=>s.ders||s.konu).filter(Boolean))]);
      } catch(e){ console.log(e); }
      setYuk(false);
    }
    yukle();
    return onValue(ref(rtdb,"online"),s=>setOnline(s.exists()?Object.keys(s.val()).length:0));
  }, [profil?.unvan]);

  function konuBaslat(konu) {
    if (!profil?.premium && gunluk>=DEMO_LIMIT) { bildir(`Günlük ${DEMO_LIMIT} soru limitine ulaştınız! Premium'a geçin.`,"hata"); return; }
    const liste = sorular.filter(s=>(s.ders||s.konu)===konu);
    const cozulen = JSON.parse(localStorage.getItem("svb_cozulen")||"[]");
    const kalan = liste.filter(s=>!cozulen.includes(s.id));
    soruBaslat({ sorular:[...(kalan.length?kalan:liste)].sort(()=>Math.random()-.5), mod:"normal", baslik:konu });
  }

  function rastgele() {
    if (!profil?.premium && gunluk>=DEMO_LIMIT) { bildir("Günlük limit doldu!","hata"); return; }
    soruBaslat({ sorular:[...sorular].sort(()=>Math.random()-.5).slice(0,profil?.premium?50:DEMO_LIMIT-gunluk), mod:"normal", baslik:"Rastgele" });
  }

  function hataBaslat() {
    if (!hata.length) { bildir("Hata kutunuz boş! 🎉","basari"); return; }
    const hs = sorular.filter(s=>hata.includes(s.id));
    soruBaslat({ sorular:[...hs].sort(()=>Math.random()-.5), mod:"hata", baslik:"Hata Kutusu" });
  }

  return (
    <div style={{ width:"100%", maxWidth:480, minHeight:"100vh", paddingBottom:90 }}>

      {/* HEADER */}
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", padding:"16px 16px 10px" }}>
        <div>
          <div style={{ fontSize:18, fontWeight:900, background:`linear-gradient(135deg,${RENK.altin},${RENK.altin2})`, WebkitBackgroundClip:"text", WebkitTextFillColor:"transparent" }}>
            Sorularım ve Ben
          </div>
          <div style={{ fontSize:9, color:RENK.text3, marginTop:1 }}>{profil?.unvanLabel||"Adalet Bakanlığı GYS"}</div>
        </div>
        <div style={{ display:"flex", alignItems:"center", gap:8 }}>
          <div style={{ fontSize:10, color:RENK.text3, background:RENK.bg2, padding:"4px 8px", borderRadius:100 }}>🟢 {online}</div>
          {profil?.premium && <span style={{ fontSize:9, background:`linear-gradient(135deg,${RENK.altin},${RENK.altin2})`, color:"#0a0e1a", padding:"3px 8px", borderRadius:100, fontWeight:800 }}>⭐ PRO</span>}
          {profil?.admin && <button onClick={()=>setE("admin")} style={{ background:"#4c1d95", border:"none", borderRadius:8, padding:"5px 10px", color:"#c4b5fd", fontSize:11, fontWeight:700 }}>⚙️</button>}
          <button onClick={()=>setE("profil")} style={{ width:32, height:32, borderRadius:"50%", background:`linear-gradient(135deg,${RENK.altin},${RENK.altin2})`, border:"none", color:"#0a0e1a", fontWeight:900, fontSize:13 }}>
            {(profil?.ad||"?")[0].toUpperCase()}
          </button>
        </div>
      </div>

      {/* SAYAÇ */}
      <div style={{ margin:"0 14px 12px", background:`linear-gradient(135deg,#0d1f3c,${RENK.bg2})`, border:`1px solid ${RENK.altin}33`, borderRadius:20, padding:"18px 20px", display:"flex", justifyContent:"space-between", alignItems:"center" }}>
        <div>
          <div style={{ fontSize:44, fontWeight:900, color:RENK.altin, lineHeight:1 }}>{gun}</div>
          <div style={{ fontSize:10, color:RENK.text2, marginTop:3 }}>Sınava kalan gün</div>
          <div style={{ fontSize:9, color:RENK.text3, marginTop:2 }}>15 Ekim 2025</div>
        </div>
        <div style={{ textAlign:"right" }}>
          <div style={{ display:"flex", gap:12, marginBottom:8 }}>
            <div style={{ textAlign:"center" }}>
              <div style={{ fontSize:20, fontWeight:800, color:"#10b981" }}>{istat.d}</div>
              <div style={{ fontSize:9, color:RENK.text3 }}>Doğru</div>
            </div>
            <div style={{ textAlign:"center" }}>
              <div style={{ fontSize:20, fontWeight:800, color:"#ef4444" }}>{istat.y}</div>
              <div style={{ fontSize:9, color:RENK.text3 }}>Yanlış</div>
            </div>
            <div style={{ textAlign:"center" }}>
              <div style={{ fontSize:20, fontWeight:800, color:RENK.altin }}>%{oran}</div>
              <div style={{ fontSize:9, color:RENK.text3 }}>Başarı</div>
            </div>
          </div>
          <div style={{ fontSize:9, color:RENK.text3 }}>⭐ {profil?.yildiz||0} yıldız</div>
        </div>
      </div>

      {/* GÜNLÜK LİMİT */}
      {!profil?.premium && (
        <div style={{ margin:"0 14px 10px", background:RENK.bg2, borderRadius:11, padding:"10px 14px" }}>
          <div style={{ display:"flex", justifyContent:"space-between", marginBottom:5 }}>
            <span style={{ fontSize:10, color:RENK.text2 }}>📅 Günlük soru: {gunluk} / {DEMO_LIMIT}</span>
            <span style={{ fontSize:10, color:RENK.altin, fontWeight:700 }}>{DEMO_LIMIT-gunluk} kaldı</span>
          </div>
          <div style={{ height:5, background:RENK.bg3, borderRadius:100, overflow:"hidden" }}>
            <div style={{ height:"100%", background:`linear-gradient(90deg,${RENK.altin},${RENK.altin2})`, borderRadius:100, width:`${(gunluk/DEMO_LIMIT)*100}%`, transition:"width .3s" }}/>
          </div>
        </div>
      )}

      {/* HIZLI AKSIYONLAR */}
      <div style={{ display:"flex", gap:8, margin:"0 14px 8px" }}>
        <button onClick={hataBaslat} style={{
          flex:1, background:`linear-gradient(135deg,#3b0000,${RENK.bg2})`,
          border:"1px solid #7f1d1d", borderRadius:14, padding:"13px 10px",
          color:"white", fontSize:12, fontWeight:700, display:"flex", alignItems:"center", justifyContent:"center", gap:6,
        }}>
          📦 Hata Kutusu
          {hata.length>0 && <span style={{ background:"#ef4444", borderRadius:"50%", width:18, height:18, fontSize:10, fontWeight:800, display:"flex", alignItems:"center", justifyContent:"center" }}>{hata.length}</span>}
        </button>
        <button onClick={rastgele} style={{
          flex:1, background:`linear-gradient(135deg,${RENK.altin}22,${RENK.bg2})`,
          border:`1px solid ${RENK.altin}44`, borderRadius:14, padding:"13px 10px",
          color:RENK.altin, fontSize:12, fontWeight:700,
        }}>🎲 Rastgele</button>
      </div>

      {/* YARIŞ VE ACİL */}
      <div style={{ display:"flex", gap:8, margin:"0 14px 12px" }}>
        <button onClick={()=>setE("yaris")} style={{
          flex:2, background:`linear-gradient(135deg,#0c2a6e,${RENK.bg2})`,
          border:"1px solid #1d4ed8", borderRadius:14, padding:"12px",
          color:"white", fontSize:12, fontWeight:700,
        }}>⚡ Online Yarış</button>
        <button onClick={()=>setAcilAc(true)} style={{
          flex:1, background:`linear-gradient(135deg,#7f1d1d,${RENK.bg2})`,
          border:"1px solid #dc2626", borderRadius:14, padding:"12px",
          color:"#fca5a5", fontSize:12, fontWeight:700,
          animation:"pulse 3s infinite",
        }}>🆘 Acil</button>
      </div>

      {/* KONULAR */}
      <div style={{ padding:"0 14px 8px" }}>
        <div style={{ fontSize:10, fontWeight:700, color:RENK.text3, letterSpacing:"0.1em", textTransform:"uppercase", marginBottom:10 }}>
          📚 Konu Bazlı Çalış · {sorular.length} soru
        </div>
        {yukleniyor && <div style={{ textAlign:"center", color:RENK.text3, padding:24, fontSize:12 }}>⏳ Sorular yükleniyor…</div>}
        {!yukleniyor && !sorular.length && (
          <div style={{ textAlign:"center", color:RENK.text3, padding:24, background:RENK.bg2, borderRadius:16, fontSize:12, lineHeight:1.8 }}>
            📭 Henüz soru eklenmemiş<br/>
            <span style={{ fontSize:10 }}>Admin panelinden PDF yükleyerek soru ekleyin</span>
          </div>
        )}
        <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:8 }}>
          {konular.map((k,i)=>{
            const ks = istat.k?.[k]; const kt = ks?(ks.d||0)+(ks.y||0):0;
            const ko = ks&&kt>0?Math.round(((ks.d||0)/kt)*100):null;
            const cnt = sorular.filter(s=>(s.ders||s.konu)===k).length;
            return (
              <button key={k} onClick={()=>konuBaslat(k)} style={{
                background:RENK.bg2, border:`1px solid ${RENK.border}`, borderRadius:14,
                padding:"14px 12px", textAlign:"left", position:"relative",
                animation:`fadeUp .4s ease ${i*40}ms both`,
              }}>
                <div style={{ fontSize:11, fontWeight:700, lineHeight:1.4, marginBottom:3, color:RENK.text }}>{k}</div>
                <div style={{ fontSize:9, color:RENK.text3 }}>{cnt} soru</div>
                {ko!==null && (
                  <div style={{ position:"absolute", top:8, right:10, fontSize:10, fontWeight:800, color:ko>=70?"#10b981":ko>=40?"#f59e0b":"#ef4444" }}>%{ko}</div>
                )}
                {ko!==null && (
                  <div style={{ height:2, background:RENK.bg3, borderRadius:100, marginTop:8, overflow:"hidden" }}>
                    <div style={{ height:"100%", background:ko>=70?"#10b981":ko>=40?"#f59e0b":"#ef4444", borderRadius:100, width:`${ko}%` }}/>
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </div>

      <BottomNav ekran="ana" setE={setE}/>

      {/* ACİL MODAL */}
      {acilAc && (
        <div style={{ position:"fixed",inset:0,background:"rgba(0,0,0,.85)",zIndex:1000,display:"flex",alignItems:"center",justifyContent:"center",padding:20 }} onClick={()=>setAcilAc(false)}>
          <div style={{ background:RENK.bg2,borderRadius:20,padding:24,maxWidth:340,width:"100%" }} onClick={e=>e.stopPropagation()}>
            <div style={{ fontSize:18,fontWeight:800,marginBottom:16,color:"#ef4444" }}>🆘 Acil Yardım</div>
            {[
              ["ALO 182 — Adalet Bakanlığı","182"],
              ["ALO 170 — Personel Şikayeti","170"],
              ["TBMM İnsan Hakları","0312 420 64 96"],
              ["Türkiye Barolar Birliği","0312 416 72 00"],
            ].map(([isim,tel])=>(
              <a key={tel} href={`tel:${tel}`} style={{ display:"flex",justifyContent:"space-between",alignItems:"center",background:RENK.bg3,borderRadius:11,padding:"12px 14px",marginBottom:8,color:RENK.text,textDecoration:"none" }}>
                <span style={{ fontSize:13 }}>{isim}</span>
                <span style={{ fontSize:13,fontWeight:800,color:"#10b981" }}>📞 {tel}</span>
              </a>
            ))}
            <button onClick={()=>setAcilAc(false)} style={{ width:"100%",padding:"12px",background:RENK.bg3,border:"none",borderRadius:11,color:RENK.text2,fontSize:14,marginTop:4 }}>Kapat</button>
          </div>
        </div>
      )}
    </div>
  );
}
