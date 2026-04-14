import { useState, useEffect } from "react";
import { AuthProvider, useAuth } from "./contexts/AuthContext";
import { RENK } from "./constants";
import Splash    from "./pages/Splash";
import Giris     from "./pages/Giris";
import Ana       from "./pages/Ana";
import Soru      from "./pages/Soru";
import HataKutu  from "./pages/HataKutu";
import Istatistik from "./pages/Istatistik";
import Profil    from "./pages/Profil";
import Yaris     from "./pages/Yaris";
import Liderlik  from "./pages/Liderlik";
import Admin     from "./pages/Admin";

function Inner() {
  const { user, loading } = useAuth();
  const [ekran, setE]  = useState("splash");
  const [soruP, setSoruP] = useState(null);
  const [toast, setToast] = useState(null);

  function bildir(msg, tip = "info") {
    setToast({ msg, tip });
    setTimeout(() => setToast(null), 3000);
  }
  function soruBaslat(p) { setSoruP(p); setE("soru"); }

  useEffect(() => {
    if (!loading) setE(user ? "ana" : "giris");
  }, [loading, user]);

  const nav = { setE, soruBaslat, bildir };

  return (
    <div style={{ minHeight:"100vh", background:RENK.bg, color:RENK.text, fontFamily:"'Outfit',-apple-system,sans-serif", display:"flex", flexDirection:"column", alignItems:"center" }}>
      <style>{`
        @keyframes spin{to{transform:rotate(360deg)}}
        @keyframes fadeUp{from{opacity:0;transform:translateY(18px)}to{opacity:1;transform:translateY(0)}}
        @keyframes fadeIn{from{opacity:0}to{opacity:1}}
        @keyframes pulse{0%,100%{opacity:1}50%{opacity:.4}}
        @keyframes shimmer{0%{background-position:-200% 0}100%{background-position:200% 0}}
        @keyframes cardIn{from{opacity:0;transform:scale(.92) translateY(20px)}to{opacity:1;transform:scale(1) translateY(0)}}
        @keyframes swipeR{to{transform:translateX(130%) rotate(12deg);opacity:0}}
        @keyframes swipeL{to{transform:translateX(-130%) rotate(-12deg);opacity:0}}
        @keyframes starPop{0%{transform:scale(0)}60%{transform:scale(1.4)}100%{transform:scale(1)}}
        *{box-sizing:border-box;-webkit-tap-highlight-color:transparent;}
        button{cursor:pointer;font-family:inherit;}
        button:active{transform:scale(0.96);}
        input,select,textarea{font-family:inherit;}
        select option{background:${RENK.bg2};}
        input[type=checkbox]{display:none;}
        ::-webkit-scrollbar{width:3px;}
        ::-webkit-scrollbar-thumb{background:${RENK.bg3};border-radius:2px;}
      `}</style>

      {toast && (
        <div style={{
          position:"fixed", top:"max(16px,env(safe-area-inset-top))", left:"50%",
          transform:"translateX(-50%)", zIndex:9999,
          background: toast.tip==="hata"?"#dc2626":toast.tip==="basari"?"#059669":RENK.mavi,
          color:"white", padding:"10px 22px", borderRadius:100,
          fontSize:13, fontWeight:700, whiteSpace:"nowrap", maxWidth:"90vw",
          boxShadow:"0 4px 24px rgba(0,0,0,.5)", animation:"fadeIn .2s ease",
        }}>{toast.msg}</div>
      )}

      {loading || ekran==="splash" ? <Splash/> :
       !user            ? <Giris {...nav}/> :
       ekran==="ana"    ? <Ana {...nav}/> :
       ekran==="soru"   ? <Soru {...nav} params={soruP}/> :
       ekran==="hata"   ? <HataKutu {...nav}/> :
       ekran==="istat"  ? <Istatistik {...nav}/> :
       ekran==="profil" ? <Profil {...nav}/> :
       ekran==="yaris"  ? <Yaris {...nav}/> :
       ekran==="lider"  ? <Liderlik {...nav}/> :
       ekran==="admin"  ? <Admin {...nav}/> :
       <Ana {...nav}/>}
    </div>
  );
}

export default function App() {
  return <AuthProvider><Inner/></AuthProvider>;
}
