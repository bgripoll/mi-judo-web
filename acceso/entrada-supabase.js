"use strict";

const zonaEntradaClub=document.getElementById("page-explorar");
const scriptsEstudio=["acceso/cuentas.js","acceso-estudio.js","app.js","admin/contenidos.js","admin/panel.js","profesor/datos.js","admin/gestion.js","admin/gestion-supabase.js","catalogo.js"];

function cargarScriptClub(ruta){
  return new Promise((resolver,rechazar)=>{
    const script=document.createElement("script");
    script.src=ruta+"?v=2.2.1";
    script.onload=resolver;
    script.onerror=rechazar;
    document.body.append(script);
  });
}
async function abrirMiJudo(){
  try {
    const perfil=await cuentaSupabaseClub();
    if(!perfil){
      location.replace("acceso/index.html");
      return;
    }
    await prepararVistaFamiliar(perfil);
    window.miJudoSesionReal=perfil;
    document.querySelector("[data-entrar-club]").hidden=true;
    const salir=document.querySelector("[data-salir-club]");
    salir.hidden=false;
    salir.addEventListener("click",async()=>{
      await sincronizarProgresoClub();
      const {error}=await clienteClub.auth.signOut({scope:"local"});
      if(error){
        document.getElementById("aviso-sesion-club").textContent="No se ha podido cerrar la sesión. Inténtalo de nuevo.";
        return;
      }
      location.replace("acceso/index.html");
    });
    if(!perfil.ficha&&!perfil.roles.some(rol=>["administrador","superadministrador","profesor"].includes(rol))){
      zonaEntradaClub.textContent="Tu cuenta está autorizada. El club aún debe habilitar tu acceso al programa de estudio.";
      return;
    }
    await Promise.all([
      cargarContenidosCompartidos(),
      perfil.vistaFamiliar?Promise.resolve():iniciarSincronizacionClub(perfil.cuenta.usuario)
    ]);
    if(perfil.vistaFamiliar)estadoProgresoClub("Vista familiar. Las actividades de estudio de esta vista son temporales.");
    document.querySelectorAll("[data-resolver-progreso]").forEach(boton=>boton.addEventListener("click",()=>
      resolverProgresoClub(boton.dataset.resolverProgreso==="local")));
    for(const ruta of scriptsEstudio)await cargarScriptClub(ruta);
    const gestion=document.querySelector("[data-modo-admin]");
    if(puedeEnsenarSupabase()){
      gestion.hidden=false;
      if(puedeAdministrarSupabase()){
        actualizarPendientesClub();
        window.addEventListener("focus",actualizarPendientesClub);
        setInterval(()=>{if(!document.hidden)actualizarPendientesClub();},60000);
      } else gestion.textContent="Mis alumnos";
    }
    if("serviceWorker" in navigator && location.protocol.startsWith("http"))
      navigator.serviceWorker.register("./sw.js").catch(()=>{});
  } catch {
    zonaEntradaClub.textContent="No se ha podido verificar la sesión o cargar Mi Judo. Recarga la página para volver a intentarlo.";
  }
}
abrirMiJudo();
