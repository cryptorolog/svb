import { useState } from "react";
import { useAuth } from "../contexts/AuthContext";
import { UNVANLAR, RENK } from "../constants";

export default function Giris({ bildir }) {
  const { girisYap, kayitOl } = useAuth();
  const [mod, setMod]   = useState("giris");
  const [yukleniyor, setY] = useState(false);
  const [f, setF] = useState({ email:"", sifre:"", ad:"", tel:"", unvan:"" });
  const g = k => e => setF(p => ({ ...p, [k]: e.target.value }));

  async function gonder() {
    setY(true);
    try {
      if (mod === "giris") {
        await girisYap(f.email, f.sifre);
      } else {
        if (!f.ad || !f.email || !f.sifre || !f.unvan) { bildir("Tüm alanları doldurun!", "hata"); return; }
        const unvanObj = UNVANLAR.find(u => u.id === f.unvan);
        await kayitOl(f.email, f.sifre, { ad:f.ad, tel:f.tel, unvan:f.unvan, unvanLabel:unvanObj?.label || f.unvan });
        bildir("Hoş geldiniz! 🎉", "basari");
      }
    } catch (e) {
      const M = { "auth/invalid-credential":"E-posta veya şifre hatalı!", "auth/email-already-in-use":"Bu e-posta kayıtlı!", "auth/weak-password":"Şifre en az 6 karakter!" };
      bildir(M[e.code] || e.message, "hata");
    } finally { setY(false); }
  }

  const INP = { width:"100%", padding:"13px 16px", background:RENK.bg2, border:`1px solid ${RENK.border}`, borderRadius:12, color:RENK.text, fontSize:15, outline:"none" };
  const LBL = { fontSize:11, color:RENK.text2, fontWeight:600, marginBottom:5, display:"block" };

  return (
    <div style={{ width:"100%", maxWidth:420, padding:"48px 22px 40px", display:"flex", flexDirection:"column", gap:18 }}>

      {/* LOGO */}
      <div style={{ textAlign:"center", marginBottom:8 }}>
        <div style={{ display:"flex", alignItems:"center", justifyContent:"center", gap:10, marginBottom:10 }}>
          <svg width="44" height="44" viewBox="0 0 90 90">
            <defs><linearGradient id="g" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stopColor="#c9a84c"/><stop offset="100%" stopColor="#e8c86a"/></linearGradient></defs>
            <rect x="43" y="15" width="4" height="45" rx="2" fill="url(#g)"/>
            <rect x="18" y="20" width="54" height="4" rx="2" fill="url(#g)"/>
            <ellipse cx="22" cy="40" rx="14" ry="10" fill="none" stroke="url(#g)" strokeWidth="2.5"/>
            <line x1="22" y1="24" x2="22" y2="30" stroke="url(#g)" strokeWidth="2"/>
            <ellipse cx="68" cy="40" rx="14" ry="10" fill="none" stroke="url(#g)" strokeWidth="2.5"/>
            <line x1="68" y1="24" x2="68" y2="30" stroke="url(#g)" strokeWidth="2"/>
            <rect x="33" y="60" width="24" height="5" rx="2.5" fill="url(#g)"/>
          </svg>
          <div>
            <div style={{ fontSize:22, fontWeight:900, background:`linear-gradient(135deg,${RENK.altin},${RENK.altin2})`, WebkitBackgroundClip:"text", WebkitTextFillColor:"transparent" }}>Sorularım ve Ben</div>
            <div style={{ fontSize:10, color:RENK.text3, letterSpacing:"0.1em" }}>⚖️ ADALET BAKANLIĞI GYS</div>
          </div>
        </div>
      </div>

      {/* TABS */}
      <div style={{ display:"flex", background:RENK.bg2, borderRadius:12, padding:4, gap:4 }}>
        {[["giris","Giriş Yap"],["kayit","Kayıt Ol"]].map(([m,l]) => (
          <button key={m} onClick={() => setMod(m)} style={{
            flex:1, padding:"10px", border:"none", borderRadius:9, fontSize:14, fontWeight:700,
            background: mod===m ? `linear-gradient(135deg,${RENK.altin},${RENK.altin2})` : "transparent",
            color: mod===m ? "#0a0e1a" : RENK.text2, transition:"all .2s",
          }}>{l}</button>
        ))}
      </div>

      {/* FORM */}
      <div style={{ display:"flex", flexDirection:"column", gap:12 }}>
        {mod==="kayit" && (
          <>
            <div><label style={LBL}>Ad Soyad *</label><input style={INP} placeholder="Ahmet Yılmaz" value={f.ad} onChange={g("ad")}/></div>
          </>
        )}
        <div><label style={LBL}>E-posta *</label><input style={INP} type="email" placeholder="ornek@mail.com" value={f.email} onChange={g("email")}/></div>
        <div><label style={LBL}>Şifre *</label><input style={INP} type="password" placeholder="••••••••" value={f.sifre} onChange={g("sifre")} onKeyDown={e=>e.key==="Enter"&&gonder()}/></div>
        {mod==="kayit" && (
          <>
            <div><label style={LBL}>Telefon</label><input style={INP} type="tel" placeholder="05XX XXX XX XX" value={f.tel} onChange={g("tel")}/></div>
            <div>
              <label style={LBL}>Sınava Gireceğiniz Ünvan *</label>
              <select style={{ ...INP, cursor:"pointer" }} value={f.unvan} onChange={g("unvan")}>
                <option value="">Ünvan seçin</option>
                {UNVANLAR.map(u => <option key={u.id} value={u.id}>{u.label}</option>)}
              </select>
              <div style={{ fontSize:11, color:RENK.text3, marginTop:6, padding:"8px 12px", background:RENK.bg2, borderRadius:9, lineHeight:1.5 }}>
                ℹ️ Seçtiğiniz ünvana uygun sorular gösterilecektir
              </div>
            </div>
          </>
        )}

        <button onClick={gonder} disabled={yukleniyor} style={{
          padding:"14px", background:`linear-gradient(135deg,${RENK.altin},${RENK.altin2})`,
          color:"#0a0e1a", border:"none", borderRadius:12, fontSize:15, fontWeight:800,
          opacity:yukleniyor?0.6:1, marginTop:4,
        }}>
          {yukleniyor ? "⏳ Lütfen bekleyin…" : mod==="giris" ? "Giriş Yap" : "Kayıt Ol"}
        </button>
      </div>

      <div style={{ textAlign:"center", fontSize:10, color:RENK.text3 }}>Admin: admin@svb.app / admin123</div>
    </div>
  );
}
