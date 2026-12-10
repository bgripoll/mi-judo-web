"use strict";

const configuracionSupabase = Object.freeze({
  url: "https://dplrudrsfhggqtzzkpbn.supabase.co",
  clave: "sb_publishable_kcivRxrnf337bErXytfI3Q_TGGMgLjs"
});
const paginaClaveClub=location.pathname.endsWith("/contrasena.html");
const paginaInvitacionClub=location.pathname.endsWith("/invitacion.html");
const paginaEnlaceClub=paginaClaveClub||paginaInvitacionClub;
const fragmentoClub=paginaEnlaceClub?new URLSearchParams(location.hash.slice(1)):null;
const tipoEnlaceClub=fragmentoClub?.get("type");
const tokenEnlaceClub=fragmentoClub?.get("access_token");
const claveSesionWebClub="mi-judo-supabase-auth-v2";
try { localStorage.removeItem("mi-judo-supabase-auth-v1"); } catch {}
const almacenamientoSesionWeb={
  getItem:clave=>sessionStorage.getItem(clave),
  setItem:(clave,valor)=>sessionStorage.setItem(clave,valor),
  removeItem:clave=>sessionStorage.removeItem(clave)
};
const clienteClub = supabase.createClient(configuracionSupabase.url, configuracionSupabase.clave, {
  auth:{
    detectSessionInUrl:Boolean(tokenEnlaceClub&&((paginaClaveClub&&tipoEnlaceClub==="recovery")||(paginaInvitacionClub&&tipoEnlaceClub==="invite"))),
    storageKey:paginaEnlaceClub?"mi-judo-supabase-cambio-v1":claveSesionWebClub,
    storage:paginaEnlaceClub?undefined:almacenamientoSesionWeb,
    persistSession:!paginaEnlaceClub
  }
});

async function cuentaSupabaseClub(){
  const {data:{user}, error} = await clienteClub.auth.getUser();
  if(error || !user)return null;
  const [cuenta, roles, ficha] = await Promise.all([
    clienteClub.from("cuentas_club").select("usuario,nombre,autorizada").eq("usuario",user.id).maybeSingle(),
    clienteClub.from("roles_club").select("rol").eq("usuario",user.id),
    clienteClub.from("alumnos_club").select("id,nombre,apellidos,nacimiento,alcance").eq("usuario",user.id).maybeSingle()
  ]);
  if(cuenta.error||roles.error||ficha.error)throw Error("No se han podido comprobar los permisos del club.");
  if(!cuenta.data?.autorizada||!roles.data.length)return null;
  return {cuenta:cuenta.data,roles:roles.data.map(r=>r.rol),ficha:ficha.data};
}

async function prepararVistaFamiliar(perfil,forzar=false){
  if(!perfil.roles.includes("familiar"))return;
  const {data:vinculos,error}=await clienteClub.from("vinculos_familiares").select("alumno").eq("familiar",perfil.cuenta.usuario);
  if(error)throw error;
  if(!vinculos.length)return;
  const {data:fichas,error:errorFichas}=await clienteClub.from("alumnos_club")
    .select("id,nombre,apellidos,nacimiento,alcance").in("id",vinculos.map(v=>v.alumno)).order("nombre");
  if(errorFichas)throw errorFichas;
  perfil.fichaPropia=perfil.ficha;
  perfil.fichasFamiliares=fichas.filter(f=>f.id!==perfil.fichaPropia?.id);
  const solicitada=new URLSearchParams(location.search).get("ficha");
  const elegida=perfil.fichasFamiliares.find(f=>f.id===solicitada)
    || ((forzar||!perfil.fichaPropia)?perfil.fichasFamiliares[0]:null);
  if(elegida){
    perfil.ficha=elegida;
    perfil.vistaFamiliar=true;
  }
}
