import { createContext, useContext, useState, useEffect } from "react";
import { createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut, onAuthStateChanged } from "firebase/auth";
import { doc, setDoc, getDoc, serverTimestamp } from "firebase/firestore";
import { ref, set, onDisconnect } from "firebase/database";
import { auth, db, rtdb } from "../firebase";

const Ctx = createContext({});
export const useAuth = () => useContext(Ctx);

export function AuthProvider({ children }) {
  const [user, setUser]       = useState(null);
  const [profil, setProfil]   = useState(null);
  const [loading, setLoading] = useState(true);

  async function kayitOl(email, sifre, data) {
    const cred = await createUserWithEmailAndPassword(auth, email, sifre);
    const p = {
      uid: cred.user.uid, email,
      ad: data.ad, tel: data.tel || "",
      unvan: data.unvan, unvanLabel: data.unvanLabel,
      premium: false, admin: false,
      yildiz: 0, puan: 0,
      olusturuldu: serverTimestamp(),
    };
    await setDoc(doc(db, "uyeler", cred.user.uid), p);
    setProfil(p);
  }

  async function girisYap(email, sifre) {
    return signInWithEmailAndPassword(auth, email, sifre);
  }

  async function cikisYap() {
    if (user) await set(ref(rtdb, `online/${user.uid}`), null);
    return signOut(auth);
  }

  async function profilGuncelle(data) {
    if (!user) return;
    await setDoc(doc(db, "uyeler", user.uid), data, { merge: true });
    setProfil(p => ({ ...p, ...data }));
  }

  useEffect(() => {
    return onAuthStateChanged(auth, async u => {
      setUser(u);
      if (u) {
        const snap = await getDoc(doc(db, "uyeler", u.uid));
        if (snap.exists()) {
          const p = snap.data();
          setProfil(p);
          const onRef = ref(rtdb, `online/${u.uid}`);
          await set(onRef, { uid: u.uid, ad: p.ad, unvan: p.unvanLabel || "", giris: Date.now() });
          onDisconnect(onRef).remove();
        }
      } else {
        setProfil(null);
      }
      setLoading(false);
    });
  }, []);

  return (
    <Ctx.Provider value={{ user, profil, loading, kayitOl, girisYap, cikisYap, profilGuncelle }}>
      {children}
    </Ctx.Provider>
  );
}
