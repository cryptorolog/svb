import { RENK } from "../constants";
import { useAuth } from "../contexts/AuthContext";
import BottomNav from "../components/BottomNav";

export default function Istatistik({ setE }) {
  const { profil } = useAuth();
  const istat = (() => { try { return JSON.parse(localStorage.getItem("svb_istat")||'{"d":0,"y":0,"k":{}}'); } catch { return {d:0,y:0,k:{}}; } })();
  const toplam = istat.d+istat.y;
  const oran = toplam>0?Math.round((istat.d/toplam)*100):0;
  const konular = Object.entries(istat.k||{});

  return (
    <div style={{ width:"100%",maxWidth:480,minHeight:"100vh",paddingBottom:90 }}>
      <div style={{ padding:"16px 16px 12px" }}>
        <h2 style={{ fontSize:20,fontWeight:900,margin:0 }}>📊 İstatistikler</h2>
      </div>

      {/* GENEL */}
      <div style={{ margin:"0 14px 14px",background:`linear-gradient(135deg,#0d1f3c,${RENK.bg2})`,border:`1px solid ${RENK.altin}33`,borderRadius:20,padding:"20px",display:"flex",alignItems:"center",gap:20 }}>
        <div style={{ position:"relative",width:110,height:110,flexShrink:0 }}>
          <svg viewBox="0 0 100 100" width="110" height="110">
            <circle cx="50" cy="50" r="40" fill="none" stroke={RENK.bg3} strokeWidth="12"/>
            <circle cx="50" cy="50" r="40" fill="none" stroke={RENK.altin} strokeWidth="12"
              strokeDasharray={`${oran*2.51} 251`} strokeLinecap="round" transform="rotate(-90 50 50)"/>
          </svg>
          <div style={{ position:"absolute",top:"50%",left:"50%",transform:"translate(-50%,-50%)",fontSize:18,fontWeight:900,color:RENK.altin }}>%{oran}</div>
        </div>
        <div>
          <div style={{ fontSize:18,fontWeight:800,marginBottom:6 }}>Genel Başarı</div>
          <div style={{ fontSize:13,color:RENK.text2 }}>{toplam} soru çözüldü</div>
          <div style={{ fontSize:11,color:RENK.text3,marginTop:4 }}>✅ {istat.d} doğru · ❌ {istat.y} yanlış</div>
          <div style={{ fontSize:11,color:RENK.altin,marginTop:4 }}>⭐ {profil?.yildiz||0} yıldız kazanıldı</div>
        </div>
      </div>

      {/* KONULAR */}
      <div style={{ padding:"0 14px" }}>
        <div style={{ fontSize:10,fontWeight:700,color:RENK.text3,letterSpacing:"0.1em",textTransform:"uppercase",marginBottom:10 }}>
          Konulara Göre
        </div>
        {!konular.length && (
          <div style={{ textAlign:"center",color:RENK.text3,padding:24,background:RENK.bg2,borderRadius:16,fontSize:12 }}>
            Henüz soru çözmediniz.
          </div>
        )}
        {konular.map(([k,ks])=>{
          const kt=(ks.d||0)+(ks.y||0);
          const ko=kt>0?Math.round(((ks.d||0)/kt)*100):0;
          const col=ko>=70?"#10b981":ko>=40?"#f59e0b":"#ef4444";
          return (
            <div key={k} style={{ background:RENK.bg2,border:`1px solid ${RENK.border}`,borderRadius:14,padding:"13px 14px",marginBottom:8 }}>
              <div style={{ display:"flex",justifyContent:"space-between",marginBottom:6 }}>
                <span style={{ fontSize:13,fontWeight:600 }}>{k}</span>
                <span style={{ fontSize:12,color:col,fontWeight:800 }}>%{ko}</span>
              </div>
              <div style={{ height:5,background:RENK.bg3,borderRadius:100,overflow:"hidden",marginBottom:5 }}>
                <div style={{ height:"100%",background:col,borderRadius:100,width:`${ko}%`,transition:"width .6s" }}/>
              </div>
              <div style={{ fontSize:10,color:RENK.text3 }}>{ks.d||0} doğru · {ks.y||0} yanlış · {kt} toplam</div>
            </div>
          );
        })}
      </div>

      <BottomNav ekran="istat" setE={setE}/>
    </div>
  );
}
