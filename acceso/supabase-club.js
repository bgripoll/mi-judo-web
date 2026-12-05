"use strict";

const configuracionSupabase = Object.freeze({
  url: "https://dplrudrsfhggqtzzkpbn.supabase.co",
  clave: "sb_publishable_kcivRxrnf337bErXytfI3Q_TGGMgLjs"
});
const clienteClub = supabase.createClient(configuracionSupabase.url, configuracionSupabase.clave, {
  auth:{detectSessionInUrl:false, storageKey:"mi-judo-supabase-auth-v1"}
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
