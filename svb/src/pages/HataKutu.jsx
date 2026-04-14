import { useState, useEffect } from "react";
import { collection, getDocs, limit, query } from "firebase/firestore";
import { db } from "../firebase";
import { RENK } from "../constants";
import BottomNav from "../components/BottomNav";

export default function HataKutu({ setE, soruBaslat, bildir }) {
  const [sorular, setSorular] = useState([]);
  const [yuk, setYuk] = useState(true);
  const hataIds = JSON.parse(localStorage.getItem("svb_hata")||"[]");

  useEffect(() => {
    async function yukle() {
      if (!hataIds.length) { setYuk(false); return; }
      try {
        const snap = await getDocs(query(collection(db,"sorular"),limit(500)));
        const tum = snap.docs.map(d=>({id:d.id,...d.data()}));
        setSorular(tum.filter(s=>hataIds.includes(s.id)));
      } catch {}
      setYuk(false);
    }
    yukle();
  }, []);

  function coz() {
    if (!sorular.length) { bildir("Soru bulunamadı","hata"); return; }
    soruBaslat({ sorular:[...sorular].sort(()=>Math.random()-.5), mod:"hata", baslik:"Hata Kutusu" });
  }

  function sifirla() {
    localStorage.removeItem("svb_hata");
    setSorular([]);
    bildir("Hata kutusu temizlendi 🎉","basari");
  }

  return (
    <div style={{ width:"100%",maxWidth:480,minHeight:"100vh",paddingBottom:90 }}>
      <div style={{ display:"flex",alignItems:"center",gap:12,padding:"16px 16px 12px" }}>
        <button onClick={()=>setE("ana")} style={{ background:RENK.bg2,border:"none",borderRadius:9,padding:"8px 14px",color:RENK.text,fontSize:16 }}>←</button>
        <h2 style={{ fontSize:18,fontWeight:800,margin:0 }}>📦 Hata Kutusu</h2>
        <span style={{ marginLeft:"auto",fontSize:13,color:RENK.altin,fontWeight:700 }}>{hataIds.length} soru</span>
      </div>

      {yuk && <div style={{ textAlign:"center",color:RENK.text3,padding:32 }}>⏳ Yükleniyor…</div>}

      {!yuk && !hataIds.length && (
        <div style={{ textAlign:"center",padding:48,color:RENK.text3 }}>
          <div style={{ fontSize:48,marginBottom:12 }}>🎉</div>
          <div style={{ fontSize:16,fontWeight:700,marginBottom:6 }}>Hata kutunuz boş!</div>
          <div style={{ fontSize:12 }}>Tüm soruları doğru çözdünüz.</div>
        </div>
      )}

      {!yuk && hataIds.length>0 && (
        <>
          <div style={{ display:"flex",gap:8,padding:"0 14px 14px" }}>
            <button onClick={coz} style={{ flex:2,padding:"13px",background:`linear-gradient(135deg,${RENK.altin},${RENK.altin2})`,border:"none",borderRadius:12,color:"#0a0e1a",fontWeight:800,fontSize:14 }}>
              🔄 Tümünü Tekrar Çöz
            </button>
            <button onClick={sifirla} style={{ flex:1,padding:"13px",background:RENK.bg2,border:"1px solid #7f1d1d",borderRadius:12,color:"#f87171",fontWeight:700,fontSize:13 }}>
              🗑️ Sıfırla
            </button>
          </div>

          <div style={{ padding:"0 14px" }}>
            {sorular.map((s,i)=>(
              <div key={s.id} style={{ background:RENK.bg2,border:`1px solid ${RENK.border}`,borderRadius:14,padding:"14px 16px",marginBottom:8,borderLeft:`3px solid #ef4444` }}>
                <div style={{ fontSize:9,color:RENK.altin,fontWeight:700,marginBottom:4 }}>{s.ders||s.konu}</div>
                <div style={{ fontSize:13,fontWeight:600,lineHeight:1.5 }}>{i+1}. {s.soru}</div>
                <div style={{ fontSize:11,color:"#10b981",marginTop:6 }}>
                  ✓ Doğru: {s.dogru?.toUpperCase()}) {s[s.dogru]}
                </div>
              </div>
            ))}
            {hataIds.length > sorular.length && (
              <div style={{ fontSize:11,color:RENK.text3,textAlign:"center",padding:12 }}>
                {hataIds.length - sorular.length} soru bu cihazda bulunamadı
              </div>
            )}
          </div>
        </>
      )}

      <BottomNav ekran="hata" setE={setE}/>
    </div>
  );
}
