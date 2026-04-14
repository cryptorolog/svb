import { useState, useEffect, useRef } from "react";
import { collection, getDocs, query, orderBy, doc, updateDoc, deleteDoc, addDoc, serverTimestamp, limit } from "firebase/firestore";
import { ref, onValue } from "firebase/database";
import { db, rtdb } from "../firebase";
import { useAuth } from "../contexts/AuthContext";
import { RENK, UNVANLAR, KONULAR } from "../constants";
import BottomNav from "../components/BottomNav";

export default function Admin({ setE, bildir }) {
  const { user, profil } = useAuth();
  const [tab, setTab] = useState("pdf");
  const [online, setOnline]         = useState([]);
  const [uyeler, setUyeler]         = useState([]);
  const [bekleyen, setBekleyen]     = useState([]);
  const [soruIstat, setSoruIstat]   = useState({});
  const [mesajModal, setMesaj]      = useState(null);
  const [mesajTxt, setMesajTxt]     = useState("");

  // PDF state
  const [pdfFile, setPdfFile]       = useState(null);
  const [pdfB64, setPdfB64]         = useState(null);
  const [pdfUnvanlar, setPdfUnvan]  = useState([]);
  const [pdfKonular, setPdfKonu]    = useState([]);
  const [pdfSinav, setPdfSinav]     = useState("Adalet Bak. GYS");
  const [pdfYuk, setPdfYuk]         = useState(false);
  const [pdfSonuc, setPdfSonuc]     = useState(null);
  const [pdfMsg, setPdfMsg]         = useState("");
  const [ekleMsg, setEkleMsg]       = useState("");
  const [secili, setSecili]         = useState(new Set());
  const fileRef = useRef();

  if (!profil?.admin) {
    return (
      <div style={{ display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",minHeight:"100vh",gap:16,padding:24 }}>
        <div style={{ fontSize:48 }}>🚫</div>
        <div style={{ fontSize:16,fontWeight:700,color:"#ef4444" }}>Admin yetkisi gerekli</div>
        <button onClick={()=>setE("ana")} style={{ background:`linear-gradient(135deg,${RENK.altin},${RENK.altin2})`,border:"none",borderRadius:11,padding:"12px 24px",color:"#0a0e1a",fontWeight:800 }}>Geri Dön</button>
      </div>
    );
  }

  useEffect(() => {
    const u1 = onValue(ref(rtdb,"online"), snap => setOnline(snap.exists()?Object.values(snap.val()):[]));
    async function yukle() {
      try {
        const s1 = await getDocs(query(collection(db,"kullanici_sorular"),limit(100)));
        setBekleyen(s1.docs.map(d=>({id:d.id,...d.data()})).filter(s=>s.durum==="bekliyor"));
      } catch {}
      try {
        const s2 = await getDocs(query(collection(db,"sorular"),limit(2000)));
        const ist = {};
        s2.docs.forEach(d=>{ const k=d.data().ders||d.data().konu||"Genel"; ist[k]=(ist[k]||0)+1; });
        setSoruIstat(ist);
      } catch {}
      try {
        const s3 = await getDocs(query(collection(db,"uyeler"),limit(200)));
        setUyeler(s3.docs.map(d=>({id:d.id,...d.data()})));
      } catch {}
    }
    yukle();
    return u1;
  }, []);

  function pdfSec(e) {
    const f = e.target.files[0]; if (!f) return;
    setPdfFile(f); setPdfSonuc(null); setPdfMsg(""); setEkleMsg(""); setSecili(new Set());
    const r = new FileReader();
    r.onload = ev => setPdfB64(ev.target.result.split(",")[1]);
    r.readAsDataURL(f);
  }

  function toggle(list, setList, val) {
    setList(list.includes(val)?list.filter(v=>v!==val):[...list,val]);
  }

  async function pdfdenUret() {
    if (!pdfB64) { bildir("PDF yükleyin!","hata"); return; }
    if (!pdfUnvanlar.length) { bildir("Ünvan seçin!","hata"); return; }
    if (!pdfKonular.length) { bildir("Konu seçin!","hata"); return; }
    setPdfYuk(true); setPdfSonuc(null);
    setPdfMsg("🤖 Claude PDF'i analiz ediyor… Bu işlem 1-3 dakika sürebilir.");
    try {
      const res = await fetch("/api/claude", {
        method:"POST",
        headers:{"Content-Type":"application/json"},
        body:JSON.stringify({
          model:"claude-sonnet-4-20250514",
          max_tokens:8000,
          messages:[{
            role:"user",
            content:[
              { type:"document", source:{ type:"base64", media_type:"application/pdf", data:pdfB64 } },
              { type:"text", text:
`Adalet Bakanlığı Görevde Yükselme Sınavı soru üreticisisin.
Sınav: ${pdfSinav}
Hedef ünvanlar: ${pdfUnvanlar.join(", ")}
Konu kategorileri: ${pdfKonular.join(", ")}

Bu PDF'i BAŞTAN SONA dikkatlice tara. Hiçbir madde, fıkra, bent, süre, tarih veya ismi atlama.
Her önemli bilgiden gerçek sınav zorluğunda A-E şıklı soru üret. En az 20 soru üret.

Kurallar:
- Her sorunun TEK doğru cevabı olsun
- Şıklar yanıltıcı ve birbirine yakın olsun
- "dogru" alanına sadece a/b/c/d/e yaz (küçük harf)
- "ders" alanına ilgili konuyu yaz

SADECE aşağıdaki JSON formatında yanıt ver, başka hiçbir şey yazma:
{"sorular":[{"sinav":"${pdfSinav}","ders":"KONU_ADI","soru":"Soru metni burada?","a":"Birinci şık","b":"İkinci şık","c":"Üçüncü şık","d":"Dördüncü şık","e":"Beşinci şık","dogru":"a"}]}`
              }
            ]
          }]
        })
      });
      const data = await res.json();
      if (data.error) throw new Error(data.error.message || JSON.stringify(data.error));
      const raw = (data.content||[]).map(b=>b.text||"").join("");
      const m = raw.match(/\{[\s\S]*\}/);
      if (!m) throw new Error("Geçerli JSON bulunamadı. Tekrar deneyin.");
      const parsed = JSON.parse(m[0]);
      if (!parsed.sorular?.length) throw new Error("Soru üretilemedi. PDF'in metin içerdiğinden emin olun.");
      setPdfSonuc(parsed.sorular);
      setSecili(new Set(parsed.sorular.map((_,i)=>i)));
      setPdfMsg(`✅ ${parsed.sorular.length} soru üretildi! Soruları inceleyip seçerek ekleyebilirsiniz.`);
    } catch(e) {
      setPdfMsg("❌ Hata: "+e.message);
    } finally {
      setPdfYuk(false);
    }
  }

  async function soruEkle() {
    if (!pdfSonuc||!secili.size) { bildir("En az bir soru seçin!","hata"); return; }
    setEkleMsg("Firebase'e ekleniyor…");
    try {
      const liste = pdfSonuc.filter((_,i)=>secili.has(i));
      for (const s of liste) {
        await addDoc(collection(db,"sorular"),{
          sinav: s.sinav||pdfSinav,
          unvanlar: pdfUnvanlar,
          ders: s.ders||pdfKonular[0]||"Genel",
          konu: s.ders||pdfKonular[0]||"Genel",
          soru: s.soru, a:s.a, b:s.b, c:s.c, d:s.d, e:s.e||"",
          dogru: s.dogru,
          ekleyenUid: user.uid,
          olusturuldu: serverTimestamp(),
        });
      }
      setEkleMsg(`✅ ${liste.length} soru başarıyla Firebase'e eklendi!`);
      setPdfSonuc(null); setPdfFile(null); setPdfB64(null); setSecili(new Set());
      bildir(`${liste.length} soru eklendi! 🎉`,"basari");
      // İstatistik güncelle
      const yeni = {...soruIstat};
      pdfKonular.forEach(k=>{ yeni[k]=(yeni[k]||0)+Math.round(liste.length/pdfKonular.length); });
      setSoruIstat(yeni);
    } catch(e) {
      setEkleMsg("❌ "+e.message);
    }
  }

  async function soruOnayla(s) {
    try {
      await addDoc(collection(db,"sorular"),{
        ders:s.konu||"Genel", konu:s.konu||"Genel",
        soru:s.soru, a:s.a, b:s.b, c:s.c, d:s.d, e:s.e||"",
        dogru:s.dogru, kaynak:"kullanici",
        ekleyenUid:s.ekleyenUid, ekleyenAd:s.ekleyenAd,
        olusturuldu:serverTimestamp(),
      });
      await deleteDoc(doc(db,"kullanici_sorular",s.id));
      setBekleyen(p=>p.filter(x=>x.id!==s.id));
      bildir("Soru onaylandı ve eklendi!","basari");
    } catch(e) { bildir("Hata: "+e.message,"hata"); }
  }

  async function soruReddet(s) {
    try {
      await deleteDoc(doc(db,"kullanici_sorular",s.id));
      setBekleyen(p=>p.filter(x=>x.id!==s.id));
      bildir("Soru reddedildi.","info");
    } catch(e) { bildir("Hata: "+e.message,"hata"); }
  }

  async function mesajGonder() {
    if (!mesajTxt.trim()||!mesajModal) return;
    try {
      await addDoc(collection(db,"mesajlar"),{
        aliciUid: mesajModal.uid||mesajModal.id,
        aliciAd: mesajModal.ad,
        gondereciUid: user.uid,
        gondereciAd: profil?.ad||"Admin",
        mesaj: mesajTxt, okundu:false,
        olusturuldu: serverTimestamp(),
      });
      bildir("Mesaj gönderildi!","basari");
      setMesaj(null); setMesajTxt("");
    } catch(e) { bildir("Hata: "+e.message,"hata"); }
  }

  async function yetkiDegistir(uye, alan) {
    try {
      await updateDoc(doc(db,"uyeler",uye.id),{ [alan]:!uye[alan] });
      setUyeler(p=>p.map(u=>u.id===uye.id?{...u,[alan]:!u[alan]}:u));
      bildir("Güncellendi!","basari");
    } catch(e) { bildir("Hata: "+e.message,"hata"); }
  }

  const TABS = [["pdf","📄 PDF→Soru"],["uyeler","👥 Üyeler"],["sorular","❓ Sorular"],["onay","✅ Onay"],["online","🟢 Online"]];
  const C = {
    kart: { background:RENK.bg2,border:`1px solid ${RENK.border}`,borderRadius:16,padding:16,marginBottom:12 },
    inp:  { width:"100%",padding:"11px 13px",background:RENK.bg,border:`1px solid ${RENK.border}`,borderRadius:10,color:RENK.text,fontSize:13,outline:"none",marginBottom:8 },
    btn:  { padding:"13px",background:`linear-gradient(135deg,${RENK.altin},${RENK.altin2})`,border:"none",borderRadius:11,color:"#0a0e1a",fontWeight:800,fontSize:14,width:"100%",marginBottom:8 },
    lbl:  { fontSize:10,color:RENK.text3,fontWeight:600,display:"block",marginBottom:5,marginTop:8 },
    chk:  (on) => ({ padding:"5px 10px",background:on?RENK.altin+"33":RENK.bg,border:`1px solid ${on?RENK.altin:RENK.border}`,borderRadius:7,fontSize:11,cursor:"pointer",userSelect:"none",color:on?RENK.altin:RENK.text2 }),
  };

  return (
    <div style={{ width:"100%",maxWidth:480,minHeight:"100vh",paddingBottom:90 }}>

      {/* HEADER */}
      <div style={{ display:"flex",alignItems:"center",gap:10,padding:"16px 16px 8px" }}>
        <button onClick={()=>setE("ana")} style={{ background:RENK.bg2,border:"none",borderRadius:9,padding:"8px 14px",color:RENK.text,fontSize:16 }}>←</button>
        <h2 style={{ fontSize:17,fontWeight:900,margin:0,color:RENK.altin }}>🔐 Admin Paneli</h2>
        <div style={{ marginLeft:"auto",fontSize:10,color:RENK.text3 }}>
          {Object.values(soruIstat).reduce((a,b)=>a+b,0)} soru · {uyeler.length} üye
        </div>
      </div>

      {/* TABS */}
      <div style={{ display:"flex",gap:5,padding:"0 14px 12px",overflowX:"auto" }}>
        {TABS.map(([t,l])=>(
          <button key={t} onClick={()=>setTab(t)} style={{
            padding:"7px 12px",
            background:tab===t?`linear-gradient(135deg,${RENK.altin},${RENK.altin2})`:RENK.bg2,
            border:`1px solid ${tab===t?RENK.altin:RENK.border}`,
            borderRadius:9,color:tab===t?"#0a0e1a":"white",
            fontSize:11,fontWeight:700,whiteSpace:"nowrap",
          }}>{l}</button>
        ))}
      </div>

      <div style={{ padding:"0 14px 20px" }}>

        {/* ═══ PDF → SORU ═══ */}
        {tab==="pdf" && (
          <>
            <div style={C.kart}>
              <div style={{ fontSize:15,fontWeight:800,marginBottom:6 }}>📄 PDF'den Yapay Zeka ile Soru Üret</div>
              <div style={{ fontSize:11,color:RENK.text2,marginBottom:14,lineHeight:1.7 }}>
                PDF yükleyin → ünvan ve konu seçin → Claude tüm içeriği tarar → soruları önizleyin → seçerek Firebase'e ekleyin
              </div>

              {/* PDF YÜKLE */}
              <div style={{
                border:`2px dashed ${pdfFile?RENK.altin:RENK.border}`,borderRadius:16,
                padding:"24px 16px",cursor:"pointer",textAlign:"center",
                background:pdfFile?RENK.altin+"11":"transparent",marginBottom:14,
                transition:"all .2s",
              }} onClick={()=>fileRef.current?.click()}>
                <input ref={fileRef} type="file" accept=".pdf" style={{ display:"none" }} onChange={pdfSec}/>
                {pdfFile?(
                  <>
                    <div style={{ fontSize:36,marginBottom:8 }}>📄</div>
                    <div style={{ fontSize:14,fontWeight:700,color:RENK.altin }}>{pdfFile.name}</div>
                    <div style={{ fontSize:11,color:RENK.text3,marginTop:4 }}>{(pdfFile.size/1024/1024).toFixed(2)} MB · Değiştirmek için tıkla</div>
                  </>
                ):(
                  <>
                    <div style={{ fontSize:40,marginBottom:10 }}>☁️</div>
                    <div style={{ fontSize:14,fontWeight:700,color:RENK.text2 }}>PDF Yüklemek için Tıklayın</div>
                    <div style={{ fontSize:12,color:RENK.text3,marginTop:4 }}>Kanun, yönetmelik, ders notu, kitap…</div>
                  </>
                )}
              </div>

              {/* SINAV ADI */}
              <label style={C.lbl}>Sınav Adı</label>
              <input style={C.inp} value={pdfSinav} onChange={e=>setPdfSinav(e.target.value)} placeholder="Adalet Bak. GYS"/>

              {/* ÜNVAN */}
              <label style={C.lbl}>Hedef Ünvanlar <span style={{ color:RENK.text3,fontWeight:400 }}>(çoklu seçim)</span></label>
              <div style={{ display:"flex",flexWrap:"wrap",gap:6,marginBottom:12 }}>
                {UNVANLAR.map(u=>(
                  <label key={u.id} style={C.chk(pdfUnvanlar.includes(u.id))}>
                    <input type="checkbox" style={{ display:"none" }} checked={pdfUnvanlar.includes(u.id)} onChange={()=>toggle(pdfUnvanlar,setPdfUnvan,u.id)}/>
                    {pdfUnvanlar.includes(u.id)?"✓ ":""}{u.label}
                  </label>
                ))}
              </div>

              {/* KONU */}
              <label style={C.lbl}>Konu Kategorileri <span style={{ color:RENK.text3,fontWeight:400 }}>(çoklu seçim)</span></label>
              <div style={{ display:"flex",flexWrap:"wrap",gap:6,marginBottom:14 }}>
                {KONULAR.map(k=>(
                  <label key={k} style={C.chk(pdfKonular.includes(k))}>
                    <input type="checkbox" style={{ display:"none" }} checked={pdfKonular.includes(k)} onChange={()=>toggle(pdfKonular,setPdfKonu,k)}/>
                    {pdfKonular.includes(k)?"✓ ":""}{k}
                  </label>
                ))}
              </div>

              <button style={{ ...C.btn,opacity:pdfYuk?.55:1 }} onClick={pdfdenUret} disabled={pdfYuk}>
                {pdfYuk?"⏳ Analiz ediliyor… (1-3 dk)":"🤖 Yapay Zeka ile Soru Üret"}
              </button>
              {pdfMsg && <div style={{ fontSize:12,lineHeight:1.5,color:pdfMsg.startsWith("✅")?"#10b981":pdfMsg.startsWith("❌")?"#ef4444":RENK.text2 }}>{pdfMsg}</div>}
            </div>

            {/* ÖNİZLEME */}
            {pdfSonuc?.length>0 && (
              <div style={C.kart}>
                <div style={{ display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:10 }}>
                  <div style={{ fontSize:14,fontWeight:800 }}>✅ {pdfSonuc.length} Soru Üretildi</div>
                  <div style={{ display:"flex",gap:6 }}>
                    <button onClick={()=>setSecili(new Set(pdfSonuc.map((_,i)=>i)))} style={{ padding:"5px 10px",background:RENK.bg3,border:"none",borderRadius:7,color:RENK.text2,fontSize:11 }}>Tümünü Seç</button>
                    <button onClick={()=>setSecili(new Set())} style={{ padding:"5px 10px",background:RENK.bg3,border:"none",borderRadius:7,color:RENK.text2,fontSize:11 }}>Temizle</button>
                  </div>
                </div>
                <div style={{ fontSize:11,color:RENK.text2,marginBottom:10 }}>{secili.size}/{pdfSonuc.length} soru seçili</div>

                <div style={{ maxHeight:420,overflowY:"auto",marginBottom:12 }}>
                  {pdfSonuc.map((s,i)=>(
                    <div key={i} onClick={()=>{ const y=new Set(secili); y.has(i)?y.delete(i):y.add(i); setSecili(y); }} style={{
                      background:secili.has(i)?RENK.altin+"22":RENK.bg,
                      border:`1px solid ${secili.has(i)?RENK.altin:RENK.border}`,
                      borderRadius:12,padding:"12px",marginBottom:8,cursor:"pointer",transition:"all .15s",
                    }}>
                      <div style={{ display:"flex",justifyContent:"space-between",marginBottom:5 }}>
                        <div style={{ fontSize:9,color:RENK.altin,fontWeight:700 }}>{s.ders}</div>
                        <div style={{ fontSize:10,color:secili.has(i)?RENK.altin:RENK.text3 }}>{secili.has(i)?"✓ Seçili":"Seç"}</div>
                      </div>
                      <div style={{ fontSize:12,fontWeight:600,marginBottom:6,lineHeight:1.4 }}>{i+1}. {s.soru}</div>
                      {["a","b","c","d","e"].filter(k=>s[k]).map(k=>(
                        <div key={k} style={{ fontSize:11,color:k===s.dogru?"#10b981":RENK.text2,marginTop:3,display:"flex",gap:6 }}>
                          <span style={{ background:RENK.bg2,borderRadius:4,padding:"1px 6px",fontSize:9,fontWeight:800,color:k===s.dogru?"#10b981":RENK.altin,minWidth:20,textAlign:"center" }}>{k.toUpperCase()}</span>
                          {s[k]}
                        </div>
                      ))}
                    </div>
                  ))}
                </div>

                <button style={C.btn} onClick={soruEkle} disabled={!secili.size}>
                  📤 Seçili {secili.size} Soruyu Firebase'e Ekle
                </button>
                {ekleMsg && <div style={{ fontSize:12,color:ekleMsg.startsWith("✅")?"#10b981":ekleMsg.startsWith("❌")?"#ef4444":RENK.text2 }}>{ekleMsg}</div>}
              </div>
            )}
          </>
        )}

        {/* ═══ ÜYELER ═══ */}
        {tab==="uyeler" && (
          <div style={C.kart}>
            <div style={{ fontSize:14,fontWeight:800,marginBottom:12 }}>👥 Kayıtlı Üyeler ({uyeler.length})</div>
            {!uyeler.length && <div style={{ color:RENK.text3,fontSize:12,textAlign:"center",padding:16 }}>Yükleniyor…</div>}
            {uyeler.map(u=>(
              <div key={u.id} style={{ display:"flex",alignItems:"center",gap:10,padding:"11px 0",borderBottom:`1px solid ${RENK.border}` }}>
                <div style={{ width:38,height:38,borderRadius:"50%",background:`linear-gradient(135deg,${RENK.altin},${RENK.altin2})`,display:"flex",alignItems:"center",justifyContent:"center",fontSize:14,fontWeight:800,color:"#0a0e1a",flexShrink:0 }}>
                  {(u.ad||"?")[0].toUpperCase()}
                </div>
                <div style={{ flex:1,minWidth:0 }}>
                  <div style={{ fontSize:13,fontWeight:700 }}>{u.ad}</div>
                  <div style={{ fontSize:10,color:RENK.text3,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap" }}>{u.email}</div>
                  <div style={{ fontSize:10,color:RENK.text2 }}>{u.unvanLabel||"—"} · ⭐{u.yildiz||0}</div>
                </div>
                <div style={{ display:"flex",flexDirection:"column",gap:4,alignItems:"flex-end" }}>
                  <div style={{ display:"flex",gap:3 }}>
                    {u.admin && <span style={{ fontSize:9,background:"#4c1d95",color:"#c4b5fd",padding:"2px 7px",borderRadius:100,fontWeight:700 }}>ADMİN</span>}
                    {u.premium && <span style={{ fontSize:9,background:`linear-gradient(135deg,${RENK.altin},${RENK.altin2})`,color:"#0a0e1a",padding:"2px 7px",borderRadius:100,fontWeight:700 }}>PRO</span>}
                  </div>
                  <div style={{ display:"flex",gap:4 }}>
                    <button onClick={()=>setMesaj(u)} style={{ fontSize:18,background:"none",border:"none",cursor:"pointer",padding:"2px" }}>💬</button>
                    <button onClick={()=>yetkiDegistir(u,"premium")} style={{ fontSize:9,background:u.premium?"#7f1d1d":"#065f46",border:"none",borderRadius:6,padding:"3px 7px",color:"white",fontWeight:700 }}>
                      {u.premium?"PRO Al":"PRO Ver"}
                    </button>
                    <button onClick={()=>yetkiDegistir(u,"admin")} style={{ fontSize:9,background:u.admin?"#4c1d95":RENK.bg3,border:`1px solid ${u.admin?"#7c3aed":RENK.border}`,borderRadius:6,padding:"3px 7px",color:u.admin?"#c4b5fd":RENK.text2,fontWeight:700 }}>
                      {u.admin?"Admin Al":"Admin Ver"}
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* ═══ SORULAR ═══ */}
        {tab==="sorular" && (
          <div style={C.kart}>
            <div style={{ fontSize:14,fontWeight:800,marginBottom:12 }}>
              ❓ Soru Havuzu — Toplam: {Object.values(soruIstat).reduce((a,b)=>a+b,0)}
            </div>
            {!Object.keys(soruIstat).length && (
              <div style={{ color:RENK.text3,fontSize:12,textAlign:"center",padding:20 }}>
                Henüz soru eklenmemiş. PDF sekmesinden ekleyin.
              </div>
            )}
            {Object.entries(soruIstat).sort((a,b)=>b[1]-a[1]).map(([k,n])=>(
              <div key={k} style={{ display:"flex",alignItems:"center",padding:"9px 0",borderBottom:`1px solid ${RENK.border}` }}>
                <span style={{ fontSize:12,flex:1 }}>{k}</span>
                <div style={{ display:"flex",alignItems:"center",gap:8 }}>
                  <div style={{ width:70,height:4,background:RENK.bg3,borderRadius:100,overflow:"hidden" }}>
                    <div style={{ height:"100%",background:`linear-gradient(90deg,${RENK.altin},${RENK.altin2})`,borderRadius:100,width:`${Math.min((n/Math.max(...Object.values(soruIstat),1))*100,100)}%` }}/>
                  </div>
                  <span style={{ fontSize:12,color:RENK.altin,fontWeight:700,minWidth:52,textAlign:"right" }}>{n} soru</span>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* ═══ ONAY ═══ */}
        {tab==="onay" && (
          <div style={C.kart}>
            <div style={{ fontSize:14,fontWeight:800,marginBottom:12 }}>
              ✅ Kullanıcı Soruları ({bekleyen.length} bekliyor)
            </div>
            {!bekleyen.length && (
              <div style={{ color:RENK.text3,fontSize:12,textAlign:"center",padding:20 }}>Onay bekleyen soru yok.</div>
            )}
            {bekleyen.map(s=>(
              <div key={s.id} style={{ background:RENK.bg,borderRadius:13,padding:"14px",marginBottom:10,borderLeft:`3px solid ${RENK.altin}` }}>
                <div style={{ display:"flex",justifyContent:"space-between",marginBottom:6 }}>
                  <div style={{ fontSize:10,color:RENK.altin,fontWeight:700 }}>{s.konu||"Genel"}</div>
                  <div style={{ fontSize:10,color:RENK.text3 }}>{s.ekleyenAd} · {s.ekleyenUnvan}</div>
                </div>
                <div style={{ fontSize:13,fontWeight:600,marginBottom:8,lineHeight:1.4 }}>{s.soru}</div>
                {["a","b","c","d","e"].filter(k=>s[k]).map(k=>(
                  <div key={k} style={{ fontSize:11,color:k===s.dogru?"#10b981":RENK.text2,marginTop:3,display:"flex",gap:6 }}>
                    <span style={{ background:RENK.bg2,borderRadius:4,padding:"1px 6px",fontSize:9,fontWeight:800,color:k===s.dogru?"#10b981":RENK.altin,minWidth:20,textAlign:"center" }}>{k.toUpperCase()}</span>
                    {s[k]}
                  </div>
                ))}
                <div style={{ display:"flex",gap:8,marginTop:12 }}>
                  <button onClick={()=>soruOnayla(s)} style={{ flex:1,padding:"9px",background:"#065f46",border:"none",borderRadius:9,color:"white",fontWeight:700,fontSize:12 }}>✅ Onayla</button>
                  <button onClick={()=>soruReddet(s)} style={{ flex:1,padding:"9px",background:"#7f1d1d",border:"none",borderRadius:9,color:"white",fontWeight:700,fontSize:12 }}>❌ Reddet</button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* ═══ ONLİNE ═══ */}
        {tab==="online" && (
          <div style={C.kart}>
            <div style={{ fontSize:14,fontWeight:800,marginBottom:12 }}>🟢 Şu An Online ({online.length})</div>
            {!online.length && <div style={{ color:RENK.text3,fontSize:12,textAlign:"center",padding:20 }}>Kimse çevrimiçi değil.</div>}
            {online.map(u=>(
              <div key={u.uid} style={{ display:"flex",alignItems:"center",gap:10,padding:"10px 0",borderBottom:`1px solid ${RENK.border}` }}>
                <div style={{ width:8,height:8,borderRadius:"50%",background:"#10b981",flexShrink:0 }}/>
                <div style={{ flex:1 }}>
                  <div style={{ fontSize:13,fontWeight:700 }}>{u.ad||"Misafir"}</div>
                  <div style={{ fontSize:10,color:RENK.text3 }}>{u.unvan||"—"}</div>
                </div>
                <button onClick={()=>setMesaj({ uid:u.uid, id:u.uid, ad:u.ad })} style={{ fontSize:20,background:"none",border:"none",cursor:"pointer" }}>💬</button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* MESAJ MODALİ */}
      {mesajModal && (
        <div style={{ position:"fixed",inset:0,background:"rgba(0,0,0,.85)",zIndex:1000,display:"flex",alignItems:"flex-end",justifyContent:"center" }} onClick={()=>setMesaj(null)}>
          <div style={{ background:RENK.bg2,borderRadius:"20px 20px 0 0",padding:24,width:"100%",maxWidth:480 }} onClick={e=>e.stopPropagation()}>
            <div style={{ fontSize:15,fontWeight:800,marginBottom:14 }}>💬 Mesaj → {mesajModal.ad}</div>
            <textarea style={{ width:"100%",padding:"12px 14px",background:RENK.bg,border:`1px solid ${RENK.border}`,borderRadius:12,color:RENK.text,fontSize:14,outline:"none",resize:"none",height:100,marginBottom:10 }}
              placeholder="Mesajınızı yazın…" value={mesajTxt} onChange={e=>setMesajTxt(e.target.value)}/>
            <div style={{ display:"flex",gap:8 }}>
              <button onClick={()=>setMesaj(null)} style={{ flex:1,padding:"12px",background:RENK.bg3,border:"none",borderRadius:11,color:RENK.text2,fontWeight:600 }}>İptal</button>
              <button onClick={mesajGonder} style={{ flex:2,padding:"12px",background:`linear-gradient(135deg,${RENK.altin},${RENK.altin2})`,border:"none",borderRadius:11,color:"#0a0e1a",fontWeight:800 }}>Gönder</button>
            </div>
          </div>
        </div>
      )}

      <BottomNav ekran="admin" setE={setE}/>
    </div>
  );
}
