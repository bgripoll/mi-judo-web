"use strict";

const zonaEntradaClub=document.getElementById("page-explorar");
const scriptsComunes=["acceso/cuentas.js","acceso-estudio.js","app.js","admin/contenidos.js","profesor/datos.js","admin/gestion-supabase.js"];
const scriptsAdministracion=["admin/panel.js","admin/gestion.js"];

function cargarScriptClub(ruta){
  return new Promise((resolver,rechazar)=>{
    const script=document.createElement("script");
    script.src=ruta+"?v=2.8.1";
    script.onload=resolver;
    script.onerror=rechazar;
    document.body.append(script);
  });
}
async function abrirMiJudo(){
  try {
    const perfil=await cuentaSupabaseClub();
    if(!perfil){
      location.replace(new URL("acceso/index.html",document.baseURI));
      return;
    }
    if(!comprobarEspacioClub(perfil))return;
    mostrarEspaciosClub(perfil);
    if(espacioClub==="familiar")await prepararVistaFamiliar(perfil,true);
    if(espacioClub==="profesor"||espacioClub==="admin")perfil.ficha=null;
    if(espacioClub==="familiar"&&!perfil.vistaFamiliar)perfil.ficha=null;
    window.miJudoSesionReal=perfil;
    document.querySelector("[data-entrar-club]").hidden=true;
    window.addEventListener("pageshow",evento=>{if(evento.persisted)location.reload();});
    const salir=document.querySelector("[data-salir-club]");
    salir.hidden=false;
    salir.addEventListener("click",async()=>{
      await sincronizarProgresoClub();
      if(sincronizacionClub?.pendiente){
        document.getElementById("aviso-sesion-club").textContent="Hay cambios pendientes. Sincronízalos antes de cerrar sesión.";
        return;
      }
      const {error}=await clienteClub.auth.signOut({scope:"local"});
      if(error){
        document.getElementById("aviso-sesion-club").textContent="No se ha podido cerrar la sesión. Inténtalo de nuevo.";
        return;
      }
      location.replace(new URL("acceso/index.html",document.baseURI));
    });
    if(espacioClub==="familiar"&&!perfil.ficha){
      zonaEntradaClub.textContent="El club todavía no ha vinculado ninguna ficha a tu cuenta familiar.";
      return;
    }
    await Promise.all([
      cargarContenidosCompartidos(),
      espacioClub==="alumno"?iniciarSincronizacionClub(perfil.cuenta.usuario):Promise.resolve()
    ]);
    document.querySelectorAll("[data-resolver-progreso]").forEach(boton=>boton.addEventListener("click",()=>
      resolverProgresoClub(boton.dataset.resolverProgreso==="local")));
    for(const ruta of scriptsComunes)await cargarScriptClub(ruta);
    if(espacioClub==="admin")for(const ruta of scriptsAdministracion)await cargarScriptClub(ruta);
    if(["alumno","profesor"].includes(espacioClub))await cargarScriptClub("acceso/citas-examen.js");
    if(espacioClub==="profesor") {
      await cargarScriptClub("profesor/citas.js");
      await cargarScriptClub("profesor/examenes.js");
    }
    await cargarScriptClub("catalogo.js");
    if(espacioClub==="alumno")window.addEventListener("focus",()=>{
      const zona=document.querySelector("[data-citas-alumno]");
      if(zona&&!zona.querySelector("button:disabled, input:disabled"))pintarCitasAlumno(zona);
    });
    if(espacioClub==="admin"){
      actualizarPendientesClub();
      window.addEventListener("focus",actualizarPendientesClub);
      setInterval(()=>{if(!document.hidden)actualizarPendientesClub();},60000);
    }
    if("serviceWorker" in navigator && location.protocol.startsWith("http"))
      navigator.serviceWorker.register(new URL("sw.js",document.baseURI)).catch(()=>{});
  } catch {
    zonaEntradaClub.textContent="No se ha podido verificar la sesión o cargar Mi Judo. Recarga la página para volver a intentarlo.";
  }
}
abrirMiJudo();
