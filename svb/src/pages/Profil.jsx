import { useState } from "react";
import { useAuth } from "../contexts/AuthContext";
import { RENK, DEMO_LIMIT, UNVANLAR } from "../constants";
import BottomNav from "../components/BottomNav";

export default function Profil({ setE, bildir }) {
  const { user, profil, cikisYap, profilGuncelle } = useAuth();
  const [aktKod, setAK] = useState("");
  const [aktMsg, setAM] = useState("");
  const [soru, setSoru] = useState({ soru:"",a:"",b:"",c:"",d:"",e:"",dogru:"a",konu:"" });
  const [soruMsg, setSMsg] = useState("");
  const [tab, setTab] = useState("profil");

  async function aktivasyonUygula() {
    if (aktKod.trim().length>=6) {
      await profilGuncelle({ premium:true });
      setAM("✅ Premium aktif! Sınırsız erişim kazandınız.");
      bildir("Premium aktif! 🎉","basari");
    } else { setAM("❌ Geçersiz kod. Ödeme sonrası gönderilen kodu girin."); }
  }

  async function soruGonder() {
    if (!soru.soru||!soru.a||!soru.b||!soru.c||!soru.d) { setSMsg("Soru ve A,B,C,D şıkları zorunlu!"); return; }
    try {
      const { addDoc, collection, serverTimestamp } = await import("firebase/firestore");
      const { db } = await import("../firebase");
      await addDoc(collection(db,"kullanici_sorular"),{
        ...soru, ekleyenUid:user.uid, ekleyenAd:profil?.ad||"?",
        ekleyenUnvan:profil?.unvanLabel||"", durum:"bekliyor",
        olusturuldu:serverTimestamp(),
      });
      setSMsg("✅ Sorunuz admin onayına gönderildi!");
      setSoru({soru:"",a:"",b:"",c:"",d:"",e:"",dogru:"a",konu:""});
    } catch(e) { setSMsg("❌ "+e.message); }
  }

  const INP = { width:"100%",padding:"11px 13px",background:RENK.bg,border:`1px solid ${RENK.border}`,borderRadius:10,color:RENK.text,fontSize:13,outline:"none",marginBottom:8 };

  return (
    <div style={{ width:"100%",maxWidth:480,minHeight:"100vh",paddingBottom:90 }}>

      {/* TABS */}
      <div style={{ display:"flex",gap:5,padding:"16px 14px 12px",overflowX:"auto" }}>
        {[["profil","👤 Profil"],["soru","➕ Soru Ekle"],["premium","⭐ Premium"]].map(([t,l])=>(
          <button key={t} onClick={()=>setTab(t)} style={{
            padding:"8px 14px",background:tab===t?`linear-gradient(135deg,${RENK.altin},${RENK.altin2})`:RENK.bg2,
            border:`1px solid ${tab===t?RENK.altin:RENK.border}`,
            borderRadius:10,color:tab===t?"#0a0e1a":RENK.text2,fontWeight:700,fontSize:12,whiteSpace:"nowrap",
          }}>{l}</button>
        ))}
      </div>

      {/* PROFİL */}
      {tab==="profil" && (
        <div style={{ padding:"0 14px" }}>
          <div style={{ background:RENK.bg2,borderRadius:20,padding:22,textAlign:"center",marginBottom:14 }}>
            <div style={{ width:72,height:72,borderRadius:"50%",background:`linear-gradient(135deg,${RENK.altin},${RENK.altin2})`,fontSize:28,fontWeight:900,display:"flex",alignItems:"center",justifyContent:"center",margin:"0 auto 12px",color:"#0a0e1a" }}>
              {(profil?.ad||"?")[0].toUpperCase()}
            </div>
            <div style={{ fontSize:20,fontWeight:800,marginBottom:3 }}>{profil?.ad}</div>
            <div style={{ fontSize:12,color:RENK.altin,marginBottom:3 }}>{profil?.unvanLabel||"—"}</div>
            <div style={{ fontSize:11,color:RENK.text3,marginBottom:10 }}>{user?.email}</div>
            <div style={{ display:"flex",justifyContent:"center",gap:16,marginBottom:12 }}>
              <div style={{ textAlign:"center" }}><div style={{ fontSize:20,fontWeight:800,color:RENK.altin }}>⭐{profil?.yildiz||0}</div><div style={{ fontSize:9,color:RENK.text3 }}>Yıldız</div></div>
              <div style={{ textAlign:"center" }}><div style={{ fontSize:20,fontWeight:800 }}>{profil?.puan||0}</div><div style={{ fontSize:9,color:RENK.text3 }}>Puan</div></div>
            </div>
            {profil?.premium
              ? <div style={{ display:"inline-block",background:`linear-gradient(135deg,${RENK.altin},${RENK.altin2})`,color:"#0a0e1a",padding:"5px 16px",borderRadius:100,fontWeight:800,fontSize:12 }}>⭐ Premium — Sınırsız</div>
              : <div style={{ display:"inline-block",background:RENK.bg3,color:RENK.text2,padding:"5px 16px",borderRadius:100,fontSize:12 }}>🔒 Ücretsiz · {DEMO_LIMIT} soru/gün</div>
            }
          </div>

          <div style={{ display:"flex",flexDirection:"column",gap:8 }}>
            <button onClick={()=>{localStorage.removeItem("svb_istat");bildir("İstatistikler sıfırlandı.","basari");}} style={{ padding:"12px",background:"transparent",border:`1px solid ${RENK.border}`,borderRadius:11,color:RENK.text2,fontSize:13,fontWeight:600 }}>🔄 İstatistikleri Sıfırla</button>
            <button onClick={()=>{localStorage.removeItem("svb_hata");bildir("Hata kutusu temizlendi.","basari");}} style={{ padding:"12px",background:"transparent",border:"1px solid #7f1d1d",borderRadius:11,color:"#f87171",fontSize:13,fontWeight:600 }}>🗑️ Hata Kutusunu Temizle</button>
            <button onClick={cikisYap} style={{ padding:"12px",background:"transparent",border:`1px solid ${RENK.border}`,borderRadius:11,color:RENK.text3,fontSize:13 }}>🚪 Çıkış Yap</button>
          </div>
        </div>
      )}

      {/* SORU EKLE */}
      {tab==="soru" && (
        <div style={{ padding:"0 14px" }}>
          <div style={{ background:RENK.bg2,borderRadius:16,padding:16,marginBottom:12 }}>
            <div style={{ fontSize:14,fontWeight:800,marginBottom:4 }}>➕ Soru Ekle</div>
            <div style={{ fontSize:11,color:RENK.text2,marginBottom:12,lineHeight:1.6 }}>
              Kendi alanınızdan soru ekleyin. Admin onayından sonra havuza eklenir ve "Kullanıcı Soruları" başlığında görünür.
            </div>
            {[["konu","Konu"],["soru","Soru Metni *"],["a","A Şıkkı *"],["b","B Şıkkı *"],["c","C Şıkkı *"],["d","D Şıkkı *"],["e","E Şıkkı (opsiyonel)"]].map(([k,l])=>(
              <div key={k}>
                <label style={{ fontSize:10,color:RENK.text3,fontWeight:600,display:"block",marginBottom:3 }}>{l}</label>
                <input style={INP} value={soru[k]} onChange={e=>setSoru(s=>({...s,[k]:e.target.value}))}/>
              </div>
            ))}
            <label style={{ fontSize:10,color:RENK.text3,fontWeight:600,display:"block",marginBottom:3 }}>Doğru Cevap</label>
            <select style={{ ...INP,cursor:"pointer" }} value={soru.dogru} onChange={e=>setSoru(s=>({...s,dogru:e.target.value}))}>
              {["a","b","c","d","e"].map(v=><option key={v} value={v}>{v.toUpperCase()}</option>)}
            </select>
            <button onClick={soruGonder} style={{ width:"100%",padding:"12px",background:`linear-gradient(135deg,${RENK.altin},${RENK.altin2})`,border:"none",borderRadius:11,color:"#0a0e1a",fontWeight:800,fontSize:14 }}>Soruyu Gönder</button>
            {soruMsg && <div style={{ textAlign:"center",fontSize:12,marginTop:8,color:soruMsg.startsWith("✅")?"#10b981":"#ef4444" }}>{soruMsg}</div>}
          </div>
        </div>
      )}

      {/* PREMIUM */}
      {tab==="premium" && (
        <div style={{ padding:"0 14px" }}>
          {profil?.premium ? (
            <div style={{ background:`linear-gradient(135deg,${RENK.altin}22,${RENK.bg2})`,border:`1px solid ${RENK.altin}44`,borderRadius:20,padding:28,textAlign:"center" }}>
              <div style={{ fontSize:48,marginBottom:12 }}>⭐</div>
              <div style={{ fontSize:20,fontWeight:800,color:RENK.altin,marginBottom:6 }}>Premium Üyesiniz!</div>
              <div style={{ fontSize:13,color:RENK.text2,lineHeight:1.7 }}>Sınırsız soru çözebilir,<br/>tüm içeriklere erişebilirsiniz.</div>
            </div>
          ) : (
            <>
              <div style={{ background:RENK.bg2,borderRadius:16,padding:20,marginBottom:12 }}>
                <div style={{ fontSize:15,fontWeight:800,marginBottom:12 }}>🔑 Premium'a Geç</div>
                <div style={{ display:"flex",flexDirection:"column",gap:8,marginBottom:16 }}>
                  {[`✅ Günlük ${DEMO_LIMIT} soru yerine sınırsız soru`,"✅ Tüm konulara erişim","✅ Hata kutusunu sınırsız kullan","✅ Online yarışta öncelik","✅ Liderlik tablosunda özel rozet"].map(m=>(
                    <div key={m} style={{ fontSize:13,color:RENK.text2 }}>{m}</div>
                  ))}
                </div>
                <div style={{ background:RENK.bg,borderRadius:12,padding:"14px",marginBottom:12 }}>
                  <div style={{ fontSize:10,color:RENK.text3,marginBottom:3 }}>ÖDEME (IBAN)</div>
                  <div style={{ fontSize:13,fontWeight:700,color:RENK.altin,letterSpacing:"0.04em" }}>TR12 3456 7890 1234 5678 9012 34</div>
                  <div style={{ fontSize:10,color:RENK.text3,marginTop:6 }}>Açıklama: SVB {user?.email}</div>
                </div>
                <div style={{ fontSize:11,color:RENK.text3,marginBottom:12,lineHeight:1.5 }}>
                  Ödeme sonrası size aktivasyon kodu gönderilecektir.
                </div>
                <input style={INP} placeholder="Aktivasyon kodunuzu girin" value={aktKod} onChange={e=>setAK(e.target.value)}/>
                <button onClick={aktivasyonUygula} style={{ width:"100%",padding:"13px",background:`linear-gradient(135deg,${RENK.altin},${RENK.altin2})`,border:"none",borderRadius:11,color:"#0a0e1a",fontWeight:800,fontSize:14 }}>
                  Kodu Uygula
                </button>
                {aktMsg && <div style={{ textAlign:"center",fontSize:12,marginTop:8,color:aktMsg.startsWith("✅")?"#10b981":"#ef4444" }}>{aktMsg}</div>}
              </div>
            </>
          )}
        </div>
      )}

      <BottomNav ekran="profil" setE={setE}/>
    </div>
  );
}
