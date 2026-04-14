import { useState, useRef } from "react";
import { RENK, DEMO_LIMIT } from "../constants";
import { useAuth } from "../contexts/AuthContext";

function getGunluk() {
  const b = new Date().toDateString();
  try { const g=JSON.parse(localStorage.getItem("svb_gunluk")||'{"t":"","n":0}'); return g.t===b?g.n:0; } catch { return 0; }
}
function setGunluk(n) {
  localStorage.setItem("svb_gunluk", JSON.stringify({ t:new Date().toDateString(), n }));
}

export default function Soru({ setE, bildir, params }) {
  const { profil } = useAuth();
  const [idx, setIdx]     = useState(0);
  const [secilen, setSec] = useState(null);
  const [animDir, setDir] = useState(null); // "r" | "l"
  const [dogru, setDogru] = useState(null);
  const [done, setDone]   = useState(false);
  const [stats, setStats] = useState({ d:0, y:0 });
  const startX = useRef(0);
  const cardRef = useRef();

  const sorular = params?.sorular || [];
  const soru = sorular[idx];

  function kaydedIstat(k, isDogru) {
    const s = (() => { try { return JSON.parse(localStorage.getItem("svb_istat")||'{"d":0,"y":0,"k":{}}'); } catch { return {d:0,y:0,k:{}}; } })();
    if (isDogru) s.d=(s.d||0)+1; else s.y=(s.y||0)+1;
    if (!s.k) s.k={};
    if (!s.k[k]) s.k[k]={d:0,y:0};
    if (isDogru) s.k[k].d++; else s.k[k].y++;
    localStorage.setItem("svb_istat", JSON.stringify(s));
  }

  function sonrakiSoru(isDogru, soruObj) {
    const konu = soruObj.ders || soruObj.konu || "Genel";
    kaydedIstat(konu, isDogru);
    setGunluk(getGunluk()+1);
    setStats(s=>({ d:s.d+(isDogru?1:0), y:s.y+(isDogru?0:1) }));

    // Hata kutusu
    const hata = JSON.parse(localStorage.getItem("svb_hata")||"[]");
    if (isDogru) localStorage.setItem("svb_hata", JSON.stringify(hata.filter(id=>id!==soruObj.id)));
    else if (!hata.includes(soruObj.id)) localStorage.setItem("svb_hata", JSON.stringify([...hata, soruObj.id]));

    // Çözülen
    const coz = JSON.parse(localStorage.getItem("svb_cozulen")||"[]");
    if (!coz.includes(soruObj.id)) localStorage.setItem("svb_cozulen", JSON.stringify([...coz, soruObj.id]));
  }

  function cevapVer(sik) {
    if (secilen || animDir) return;
    const isDogru = sik === soru.dogru;
    setSec(sik);
    setDogru(isDogru);

    setTimeout(() => {
      sonrakiSoru(isDogru, soru);
      setDir(isDogru ? "r" : "l");

      setTimeout(() => {
        setDir(null); setSec(null); setDogru(null);
        if (idx+1 >= sorular.length) {
          setDone(true);
        } else {
          if (!profil?.premium && getGunluk() >= DEMO_LIMIT) {
            bildir(`Günlük ${DEMO_LIMIT} soru limitine ulaştınız!`, "hata");
            setE("ana"); return;
          }
          setIdx(i=>i+1);
        }
      }, 400);
    }, 800);
  }

  if (done) {
    const total = stats.d + stats.y;
    const oran = total>0?Math.round((stats.d/total)*100):0;
    return (
      <div style={{ width:"100%",maxWidth:480,minHeight:"100vh",display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",padding:24,gap:20 }}>
        <div style={{ fontSize:56 }}>🏅</div>
        <div style={{ fontSize:22,fontWeight:900,textAlign:"center" }}>Oturum Tamamlandı!</div>
        <div style={{ background:RENK.bg2,borderRadius:20,padding:24,width:"100%",textAlign:"center" }}>
          <div style={{ display:"flex",justifyContent:"space-around",marginBottom:16 }}>
            <div><div style={{ fontSize:32,fontWeight:900,color:"#10b981" }}>{stats.d}</div><div style={{ fontSize:11,color:RENK.text3 }}>Doğru</div></div>
            <div><div style={{ fontSize:32,fontWeight:900,color:"#ef4444" }}>{stats.y}</div><div style={{ fontSize:11,color:RENK.text3 }}>Yanlış</div></div>
            <div><div style={{ fontSize:32,fontWeight:900,color:RENK.altin }}>%{oran}</div><div style={{ fontSize:11,color:RENK.text3 }}>Başarı</div></div>
          </div>
          <div style={{ height:8,background:RENK.bg3,borderRadius:100,overflow:"hidden" }}>
            <div style={{ height:"100%",background:`linear-gradient(90deg,${RENK.altin},${RENK.altin2})`,borderRadius:100,width:`${oran}%`,transition:"width .6s" }}/>
          </div>
        </div>
        <div style={{ display:"flex",flexDirection:"column",gap:10,width:"100%" }}>
          <button onClick={()=>setE("hata")} style={{ padding:"13px",background:`linear-gradient(135deg,#3b0000,${RENK.bg2})`,border:"1px solid #7f1d1d",borderRadius:12,color:"white",fontWeight:700 }}>📦 Hata Kutusunu Çöz</button>
          <button onClick={()=>setE("ana")} style={{ padding:"13px",background:`linear-gradient(135deg,${RENK.altin},${RENK.altin2})`,border:"none",borderRadius:12,color:"#0a0e1a",fontWeight:800 }}>Ana Sayfaya Dön</button>
        </div>
      </div>
    );
  }

  if (!soru) return (
    <div style={{ display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",minHeight:"100vh",gap:16 }}>
      <div style={{ fontSize:32 }}>📭</div>
      <div style={{ color:RENK.text2 }}>Soru bulunamadı</div>
      <button onClick={()=>setE("ana")} style={{ background:`linear-gradient(135deg,${RENK.altin},${RENK.altin2})`,border:"none",borderRadius:11,padding:"12px 24px",color:"#0a0e1a",fontWeight:800 }}>Geri Dön</button>
    </div>
  );

  return (
    <div style={{ width:"100%",maxWidth:480,minHeight:"100vh",display:"flex",flexDirection:"column",padding:"0 14px 24px",userSelect:"none" }}>

      {/* HEADER */}
      <div style={{ display:"flex",alignItems:"center",gap:10,padding:"14px 0 12px" }}>
        <button onClick={()=>setE("ana")} style={{ background:RENK.bg2,border:"none",borderRadius:9,padding:"8px 14px",color:RENK.text,fontSize:16 }}>←</button>
        <div style={{ flex:1 }}>
          <div style={{ fontSize:11,color:RENK.text3,marginBottom:4,fontWeight:600 }}>
            {params?.baslik} · {idx+1}/{sorular.length}
            {params?.mod==="hata" && <span style={{ color:"#f87171",marginLeft:8 }}>📦 Hata Modu</span>}
          </div>
          <div style={{ height:4,background:RENK.bg3,borderRadius:100,overflow:"hidden" }}>
            <div style={{ height:"100%",background:`linear-gradient(90deg,${RENK.altin},${RENK.altin2})`,borderRadius:100,width:`${((idx+1)/sorular.length)*100}%`,transition:"width .3s" }}/>
          </div>
        </div>
        <div style={{ display:"flex",gap:10,fontSize:12 }}>
          <span style={{ color:"#10b981",fontWeight:700 }}>✅{stats.d}</span>
          <span style={{ color:"#ef4444",fontWeight:700 }}>❌{stats.y}</span>
        </div>
      </div>

      {/* KART */}
      <div
        ref={cardRef}
        style={{
          background:RENK.bg2, border:`1px solid ${RENK.border}`,
          borderRadius:24, padding:"24px 20px",
          flex:1, display:"flex", flexDirection:"column", gap:18,
          transition:"transform .35s ease, opacity .35s ease",
          ...(animDir==="r"?{ transform:"translateX(130%) rotate(12deg)", opacity:0 }:{}),
          ...(animDir==="l"?{ transform:"translateX(-130%) rotate(-12deg)", opacity:0 }:{}),
          animation: !animDir && !secilen ? "cardIn .4s ease" : "none",
        }}
      >
        {/* Konu etiketi */}
        <div style={{ display:"flex",justifyContent:"space-between",alignItems:"center" }}>
          <div style={{ fontSize:10,fontWeight:700,color:RENK.altin,letterSpacing:"0.08em",textTransform:"uppercase" }}>
            {soru.sinav&&<span style={{ color:RENK.text3 }}>{soru.sinav} · </span>}{soru.ders||soru.konu}
          </div>
          <div style={{ fontSize:10,color:RENK.text3 }}>#{idx+1}</div>
        </div>

        {/* Görsel */}
        {soru.gorsel_url && <img src={soru.gorsel_url} alt="" style={{ width:"100%",borderRadius:12,maxHeight:180,objectFit:"contain" }}/>}

        {/* Soru */}
        <div style={{ fontSize:16,lineHeight:1.7,color:RENK.text,fontWeight:500 }}>{soru.soru}</div>

        {/* Şıklar */}
        <div style={{ display:"flex",flexDirection:"column",gap:9 }}>
          {["a","b","c","d","e"].filter(s=>soru[s]).map(sik=>{
            let bg=RENK.bg, brd=RENK.border, col=RENK.text, opa=1;
            if (secilen) {
              if (sik===soru.dogru)  { bg="#022c22"; brd="#10b981"; }
              else if (sik===secilen){ bg="#2d0a0a"; brd="#ef4444"; }
              else                   { opa=0.3; }
            }
            return (
              <button key={sik} onClick={()=>cevapVer(sik)} style={{
                display:"flex",alignItems:"flex-start",gap:12,
                padding:"12px 14px",background:bg,border:`1.5px solid ${brd}`,
                borderRadius:13,color:col,textAlign:"left",opacity:opa,
                transition:"all .15s",
              }}>
                <span style={{ background:RENK.bg3,borderRadius:8,padding:"3px 8px",fontWeight:800,fontSize:11,color:sik===soru.dogru&&secilen?"#10b981":RENK.altin,minWidth:28,textAlign:"center",marginTop:1,flexShrink:0 }}>
                  {sik.toUpperCase()}
                </span>
                <span style={{ fontSize:14,lineHeight:1.5 }}>{soru[sik]}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* SONUÇ BANT */}
      {secilen ? (
        <div style={{ margin:"12px 0 0",borderRadius:14,padding:"13px 18px",fontSize:14,fontWeight:700,textAlign:"center",border:"1px solid",
          background:dogru?"#022c22":"#2d0a0a",borderColor:dogru?"#10b981":"#ef4444",
          animation:"fadeIn .3s ease",
        }}>
          {dogru ? "✅ Doğru Bildiniz! +10 puan" : `❌ Doğru: ${soru.dogru?.toUpperCase()}) ${soru[soru.dogru]}`}
        </div>
      ) : (
        <div style={{ display:"flex",justifyContent:"space-between",padding:"10px 4px",fontSize:12 }}>
          <span style={{ color:"#ef4444",fontWeight:600 }}>← Yanlış</span>
          <span style={{ color:RENK.text3,fontSize:10 }}>şık seçerek yanıtla</span>
          <span style={{ color:"#10b981",fontWeight:600 }}>Doğru →</span>
        </div>
      )}
    </div>
  );
}
