import { useEffect, useState } from "react";
import { RENK } from "../constants";

export default function Splash() {
  const [anim, setAnim] = useState(0);

  useEffect(() => {
    const t1 = setTimeout(() => setAnim(1), 300);
    const t2 = setTimeout(() => setAnim(2), 900);
    const t3 = setTimeout(() => setAnim(3), 1600);
    return () => { clearTimeout(t1); clearTimeout(t2); clearTimeout(t3); };
  }, []);

  return (
    <div style={{
      minHeight:"100vh", display:"flex", flexDirection:"column",
      alignItems:"center", justifyContent:"center",
      background:`radial-gradient(ellipse at 50% 40%, #1a1400 0%, ${RENK.bg} 70%)`,
      gap:0, overflow:"hidden", position:"relative",
    }}>
      {/* Arka plan halkaları */}
      {[1,2,3].map(i => (
        <div key={i} style={{
          position:"absolute", borderRadius:"50%",
          border:`1px solid ${RENK.altin}${i===1?"33":i===2?"22":"11"}`,
          width: 100 + i*120, height: 100 + i*120,
          animation:`pulse ${1.5+i*0.3}s ease-in-out infinite`,
          animationDelay:`${i*0.2}s`,
        }}/>
      ))}

      {/* LOGO - Terazi ikonu */}
      <div style={{
        opacity: anim>=1 ? 1 : 0,
        transform: anim>=1 ? "scale(1) translateY(0)" : "scale(0.5) translateY(20px)",
        transition:"all .6s cubic-bezier(0.34,1.56,0.64,1)",
        marginBottom:24, position:"relative", zIndex:1,
      }}>
        <svg width="90" height="90" viewBox="0 0 90 90">
          <defs>
            <linearGradient id="g1" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#c9a84c"/>
              <stop offset="100%" stopColor="#e8c86a"/>
            </linearGradient>
          </defs>
          {/* Terazi gövdesi */}
          <rect x="43" y="15" width="4" height="45" rx="2" fill="url(#g1)"/>
          {/* Üst çubuk */}
          <rect x="18" y="20" width="54" height="4" rx="2" fill="url(#g1)"/>
          {/* Sol kefe */}
          <ellipse cx="22" cy="40" rx="14" ry="10" fill="none" stroke="url(#g1)" strokeWidth="2.5"/>
          <line x1="22" y1="24" x2="22" y2="30" stroke="url(#g1)" strokeWidth="2"/>
          {/* Sağ kefe */}
          <ellipse cx="68" cy="40" rx="14" ry="10" fill="none" stroke="url(#g1)" strokeWidth="2.5"/>
          <line x1="68" y1="24" x2="68" y2="30" stroke="url(#g1)" strokeWidth="2"/>
          {/* Taban */}
          <rect x="33" y="60" width="24" height="5" rx="2.5" fill="url(#g1)"/>
          {/* Soru işaretleri kefelerde */}
          <text x="18" y="44" textAnchor="middle" fill="#0a0e1a" fontSize="11" fontWeight="900">?</text>
          <text x="64" y="44" textAnchor="middle" fill="#0a0e1a" fontSize="11" fontWeight="900">!</text>
        </svg>
      </div>

      {/* Başlık */}
      <div style={{
        textAlign:"center", zIndex:1,
        opacity: anim>=2 ? 1 : 0,
        transform: anim>=2 ? "translateY(0)" : "translateY(16px)",
        transition:"all .5s ease .1s",
      }}>
        <div style={{
          fontSize:30, fontWeight:900, letterSpacing:"0.04em",
          background:`linear-gradient(135deg, ${RENK.altin}, ${RENK.altin2})`,
          WebkitBackgroundClip:"text", WebkitTextFillColor:"transparent",
          lineHeight:1.1, marginBottom:6,
        }}>Sorularım ve Ben</div>
        <div style={{ fontSize:12, color:RENK.text2, letterSpacing:"0.12em" }}>
          ⚖️ ADALET BAKANLIĞI
        </div>
        <div style={{ fontSize:11, color:RENK.text3, marginTop:3, letterSpacing:"0.08em" }}>
          GÖREVDE YÜKSELME SINAVI
        </div>
      </div>

      {/* Yükleniyor */}
      <div style={{
        marginTop:48, zIndex:1,
        opacity: anim>=3 ? 1 : 0,
        transition:"opacity .4s ease",
      }}>
        <div style={{
          width:36, height:36,
          border:`3px solid ${RENK.bg3}`,
          borderTop:`3px solid ${RENK.altin}`,
          borderRadius:"50%",
          animation:"spin .8s linear infinite",
        }}/>
      </div>

      {/* Alt yazı */}
      <div style={{
        position:"absolute", bottom:"max(28px,env(safe-area-inset-bottom))",
        fontSize:10, color:RENK.text3, letterSpacing:"0.06em",
        opacity: anim>=3 ? 0.6 : 0, transition:"opacity .4s ease",
      }}>
        Hukuku Sen Öğren, Makamı Sen Al
      </div>
    </div>
  );
}
