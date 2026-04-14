import { RENK } from "../constants";

const ITEMS = [
  { id:"ana",    icon:"🏠", label:"Ana" },
  { id:"yaris",  icon:"⚡", label:"Yarış" },
  { id:"lider",  icon:"🏆", label:"Liderlik" },
  { id:"istat",  icon:"📊", label:"İstatistik" },
  { id:"profil", icon:"👤", label:"Profil" },
];

export default function BottomNav({ ekran, setE }) {
  return (
    <div style={{
      position:"fixed", bottom:0, left:"50%", transform:"translateX(-50%)",
      width:"100%", maxWidth:480,
      background:`linear-gradient(to top, ${RENK.bg} 80%, transparent)`,
      borderTop:`1px solid ${RENK.border}`,
      display:"flex", justifyContent:"space-around",
      padding:"10px 0", paddingBottom:"calc(12px + env(safe-area-inset-bottom))",
      zIndex:100, backdropFilter:"blur(12px)",
    }}>
      {ITEMS.map(({ id, icon, label }) => {
        const aktif = ekran === id;
        return (
          <button key={id} onClick={() => setE(id)} style={{
            display:"flex", flexDirection:"column", alignItems:"center", gap:2,
            background:"none", border:"none", padding:"2px 10px",
            color: aktif ? RENK.altin : RENK.text3,
            transition:"color .2s",
          }}>
            <span style={{ fontSize:20 }}>{icon}</span>
            <span style={{ fontSize:9, fontWeight: aktif ? 700 : 400 }}>{label}</span>
            {aktif && <div style={{ width:4, height:4, borderRadius:"50%", background:RENK.altin, marginTop:1 }}/>}
          </button>
        );
      })}
    </div>
  );
}
