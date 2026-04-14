import { useState, useEffect } from "react";
import { collection, query, orderBy, limit, getDocs } from "firebase/firestore";
import { db } from "../firebase";
import { useAuth } from "../contexts/AuthContext";
import { RENK } from "../constants";
import BottomNav from "../components/BottomNav";

const PERIYOTLAR = [
  { id:"yildiz", label:"⭐ Tüm Zamanlar" },
  { id:"puan",   label:"🏅 Bu Ay" },
];

export default function Liderlik({ setE }) {
  const { user } = useAuth();
  const [periyot, setPeriyot] = useState("yildiz");
  const [liste, setListe]     = useState([]);
  const [yuk, setYuk]         = useState(true);

  useEffect(() => {
    async function yukle() {
      setYuk(true);
      try {
        const q = query(collection(db,"uyeler"), orderBy(periyot,"desc"), limit(50));
        const snap = await getDocs(q);
        setListe(snap.docs.map(d=>({id:d.id,...d.data()})));
      } catch(e){ console.log(e); }
      setYuk(false);
    }
    yukle();
  }, [periyot]);

  const MADALYALAR = ["🥇","🥈","🥉"];

  return (
    <div style={{ width:"100%",maxWidth:480,minHeight:"100vh",paddingBottom:90 }}>
      <div style={{ padding:"16px 16px 12px" }}>
        <h2 style={{ fontSize:20,fontWeight:900,margin:0 }}>🏆 Liderlik Tablosu</h2>
        <div style={{ fontSize:11,color:RENK.text2,marginTop:4 }}>En başarılı kullanıcılar</div>
      </div>

      {/* PERİYOT */}
      <div style={{ display:"flex",gap:6,padding:"0 14px 14px",overflowX:"auto" }}>
        {PERIYOTLAR.map(p=>(
          <button key={p.id} onClick={()=>setPeriyot(p.id)} style={{
            padding:"8px 14px",background:periyot===p.id?`linear-gradient(135deg,${RENK.altin},${RENK.altin2})`:RENK.bg2,
            border:`1px solid ${periyot===p.id?RENK.altin:RENK.border}`,
            borderRadius:10,color:periyot===p.id?"#0a0e1a":RENK.text2,fontWeight:700,fontSize:12,whiteSpace:"nowrap",
          }}>{p.label}</button>
        ))}
      </div>

      {yuk && <div style={{ textAlign:"center",color:RENK.text3,padding:32 }}>⏳ Yükleniyor…</div>}

      {/* İLK 3 */}
      {!yuk && liste.length>=3 && (
        <div style={{ display:"flex",alignItems:"flex-end",justifyContent:"center",gap:8,padding:"0 14px 20px" }}>
          {[liste[1],liste[0],liste[2]].map((u,i)=>{
            const gercekSira = i===0?2:i===1?1:3;
            const boyutlar = [88,110,80];
            return (
              <div key={u.id} style={{ flex:1,textAlign:"center" }}>
                <div style={{ fontSize:i===1?32:24,marginBottom:4 }}>{MADALYALAR[gercekSira-1]}</div>
                <div style={{
                  width:"100%",background:i===1?`linear-gradient(135deg,${RENK.altin}33,${RENK.bg2})`:RENK.bg2,
                  border:`1px solid ${i===1?RENK.altin:RENK.border}`,
                  borderRadius:"14px 14px 0 0",padding:"12px 8px",
                  height:boyutlar[i],display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"flex-end",
                }}>
                  <div style={{ width:36,height:36,borderRadius:"50%",background:i===1?`linear-gradient(135deg,${RENK.altin},${RENK.altin2})`:RENK.bg3,display:"flex",alignItems:"center",justifyContent:"center",fontWeight:800,fontSize:14,color:i===1?"#0a0e1a":"white",marginBottom:6 }}>
                    {(u.ad||"?")[0].toUpperCase()}
                  </div>
                  <div style={{ fontSize:11,fontWeight:700,color:i===1?RENK.altin:RENK.text,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap",maxWidth:"100%" }}>{u.ad||"?"}</div>
                  <div style={{ fontSize:10,color:RENK.text3,marginTop:2 }}>{u.unvanLabel||""}</div>
                  <div style={{ fontSize:14,fontWeight:900,color:i===1?RENK.altin:RENK.text2,marginTop:4 }}>
                    {periyot==="yildiz"?`⭐ ${u.yildiz||0}`:` ${u.puan||0} puan`}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* LİSTE */}
      <div style={{ padding:"0 14px" }}>
        {!yuk && !liste.length && (
          <div style={{ textAlign:"center",color:RENK.text3,padding:32,background:RENK.bg2,borderRadius:16,fontSize:12 }}>
            Henüz veri yok. Yarışlara katılarak puan kazanın!
          </div>
        )}
        {liste.slice(3).map((u,i)=>{
          const sira = i+4;
          const benBu = u.id===user?.uid;
          return (
            <div key={u.id} style={{
              display:"flex",alignItems:"center",gap:12,padding:"12px 14px",
              background:benBu?RENK.altin+"11":RENK.bg2,
              border:`1px solid ${benBu?RENK.altin:RENK.border}`,
              borderRadius:13,marginBottom:7,
              animation:`fadeUp .3s ease ${i*30}ms both`,
            }}>
              <div style={{ width:28,height:28,borderRadius:"50%",background:RENK.bg3,display:"flex",alignItems:"center",justifyContent:"center",fontSize:12,fontWeight:800,color:RENK.text2,flexShrink:0 }}>{sira}</div>
              <div style={{ width:36,height:36,borderRadius:"50%",background:benBu?`linear-gradient(135deg,${RENK.altin},${RENK.altin2})`:RENK.bg3,display:"flex",alignItems:"center",justifyContent:"center",fontWeight:800,fontSize:14,color:benBu?"#0a0e1a":RENK.text,flexShrink:0 }}>
                {(u.ad||"?")[0].toUpperCase()}
              </div>
              <div style={{ flex:1 }}>
                <div style={{ fontSize:13,fontWeight:700 }}>{u.ad||"?"}{benBu?" (Sen)":""}</div>
                <div style={{ fontSize:10,color:RENK.text3 }}>{u.unvanLabel||""}</div>
              </div>
              <div style={{ textAlign:"right" }}>
                <div style={{ fontSize:14,fontWeight:800,color:RENK.altin }}>
                  {periyot==="yildiz"?`⭐ ${u.yildiz||0}`:` ${u.puan||0}`}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <BottomNav ekran="lider" setE={setE}/>
    </div>
  );
}
