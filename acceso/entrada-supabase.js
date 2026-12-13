"use strict";

const zonaEntradaClub=document.getElementById("page-explorar");
const scriptsComunes=["acceso/cuentas.js","acceso-estudio.js","app.js","admin/contenidos.js","profesor/datos.js","admin/licencias.js","admin/gestion-supabase.js"];
const scriptsAdministracion=["admin/herramientas.js","admin/panel.js","admin/avisos.js","admin/renovaciones.js","admin/socios.js","admin/economia.js","admin/bonificaciones.js","admin/cuotas.js","admin/cobros.js","admin/tesoreria.js","admin/informes.js","admin/actividades.js"];

function cargarScriptClub(ruta){
  return new Promise((resolver,rechazar)=>{
    const script=document.createElement("script");
    script.src=ruta+"?v=2.31.7";
    script.onload=resolver;
    script.onerror=rechazar;
    document.body.append(script);
  });
}
function confirmarSalidaFichaClub(){
  if(document.querySelector("[data-editor-examen][aria-busy=true]"))return false;
  const borrador=document.querySelector('[data-editor-examen] form, [data-borradores-docente="true"]');
  return !borrador||window.confirm("Hay exámenes en curso. ¿Quieres salir y descartar los borradores?");
}
function conectarMenuCuentaClub(dentro,permitidos){
  const menu=document.querySelector("[data-menu-cuenta]");
  const abrir=menu.querySelector("summary");
  const perfil=menu.querySelector("[data-mi-perfil]");
  const cambiar=menu.querySelector("[data-cambiar-rol]");
  const salir=menu.querySelector("[data-salir-club]");
  const aviso=document.getElementById("aviso-sesion-club");
  menu.hidden=false;
  perfil.hidden=!dentro;
  cambiar.hidden=!dentro||permitidos.length<2;
  document.addEventListener("click",evento=>{
    if(menu.open&&!menu.contains(evento.target))menu.open=false;
  });
  menu.addEventListener("keydown",evento=>{
    if(evento.key==="Escape"&&menu.open){
      evento.preventDefault();
      menu.open=false;
      abrir.focus();
    }
  });
  perfil.addEventListener("click",evento=>{
    if(!confirmarSalidaFichaClub()){
      evento.stopPropagation();
      return;
    }
    menu.open=false;
    abrir.focus();
  });
  async function salirDelEspacio(cerrarSesion){
    if(!confirmarSalidaFichaClub())return;
    await sincronizarProgresoClub();
    if(sincronizacionClub?.pendiente){
      aviso.textContent="Hay cambios de progreso pendientes. Sincronízalos antes de salir.";
      return;
    }
    if(cerrarSesion){
      const {error}=await clienteClub.auth.signOut({scope:"local"});
      if(error){
        aviso.textContent="No se ha podido cerrar la sesión. Inténtalo de nuevo.";
        return;
      }
    }
    if(cerrarSesion)location.replace(new URL("acceso/index.html",document.baseURI));
    else location.assign(new URL("index.html",document.baseURI));
  }
  cambiar.addEventListener("click",evento=>{
    evento.preventDefault();
    salirDelEspacio(false);
  });
  salir.addEventListener("click",()=>salirDelEspacio(true));
}
async function abrirMiJudo(){
  try {
    const perfil=await cuentaSupabaseClub();
    if(!perfil){
      location.replace(new URL("acceso/index.html",document.baseURI));
      return;
    }
    const permitidos=espaciosAutorizadosClub(perfil);
    const dentro=comprobarEspacioClub(permitidos);
    if(dentro||espacioClub==="entrada"||!permitidos.length)conectarMenuCuentaClub(dentro,permitidos);
    window.addEventListener("pageshow",evento=>{if(evento.persisted)location.reload();});
    if(!dentro)return;
    if(espacioClub==="familiar")await prepararVistaFamiliar(perfil,true);
    if(espacioClub==="profesor"||espacioClub==="admin"){
      perfil.fichaPersonal=perfil.ficha;
      perfil.ficha=null;
    }
    if(espacioClub==="familiar"&&!perfil.vistaFamiliar)perfil.ficha=null;
    window.miJudoSesionReal=perfil;
    await Promise.all([
      cargarContenidosCompartidos(),
      espacioClub==="alumno"?iniciarSincronizacionClub(perfil.cuenta.usuario):Promise.resolve()
    ]);
    document.querySelectorAll("[data-resolver-progreso]").forEach(boton=>boton.addEventListener("click",()=>
      resolverProgresoClub(boton.dataset.resolverProgreso==="local")));
    for(const ruta of scriptsComunes)await cargarScriptClub(ruta);
    if(espacioClub==="admin")for(const ruta of scriptsAdministracion)await cargarScriptClub(ruta);
    if(["alumno","profesor"].includes(espacioClub))await cargarScriptClub("acceso/citas-examen.js");
    if(["alumno","profesor"].includes(espacioClub))await cargarScriptClub("acceso/tareas.js");
    if(espacioClub==="profesor") {
      await cargarScriptClub("profesor/citas.js");
      await cargarScriptClub("profesor/examenes.js");
      await cargarScriptClub("profesor/panel.js");
      await cargarScriptClub("profesor/tareas.js");
    }
    if(espacioClub==="alumno"){
      await cargarScriptClub("alumno/panel.js");
      await Promise.all([panelAlumno.cargar(),cargarScriptClub("alumno/estudio.js"),cargarScriptClub("alumno/fichas.js"),cargarScriptClub("alumno/tatami.js"),cargarScriptClub("alumno/perfil.js"),cargarScriptClub("alumno/avisos.js"),cargarScriptClub("alumno/examenes.js")]);
    }
    await cargarScriptClub("catalogo.js");
    if(espacioClub==="alumno"){
      window.addEventListener("focus",()=>panelAlumno.actualizarInicio());
      setInterval(()=>{if(!document.hidden)panelAlumno.actualizarInicio();},60000);
    }
    if(espacioClub==="alumno")window.addEventListener("focus",()=>{
      const zona=document.querySelector("[data-citas-alumno]");
      if(zona&&!zona.querySelector("button:disabled, input:disabled"))pintarCitasAlumno(zona);
    });
    if(espacioClub==="admin"){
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
