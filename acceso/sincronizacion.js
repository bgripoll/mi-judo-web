"use strict";

const clavesProgresoClub = [
  "mi-judo-progreso-v1","mi-judo-repaso-oral-v1","mi-judo-fallos-v1","mi-judo-mejores-tests",
  "mi-judo-practica-v1","mi-judo-plan-v1","mi-judo-ultimo-grado"
];
let sincronizacionClub=null;
const contenidosCompartidos=new Map();
const idContenidoCompartido=(seccion,id)=>seccion+":"+id;

async function cargarContenidosCompartidos(){
  const {data,error}=await clienteClub.from("contenidos_club").select("seccion,entrada,datos,revision");
  if(error)throw error;
  contenidosCompartidos.clear();
  for(const fila of data)contenidosCompartidos.set(idContenidoCompartido(fila.seccion,fila.entrada),fila);
}
function contenidoCompartido(seccion,id){
  return contenidosCompartidos.get(idContenidoCompartido(seccion,id))?.datos??null;
}
async function publicarContenidoCompartido(seccion,id,datos,revision){
  const clave=idContenidoCompartido(seccion,id);
  const {data,error}=await clienteClub.rpc("mi_judo_publicar_contenido",{
    tipo:seccion,ficha:id,datos_nuevos:datos,revision_anterior:revision??contenidosCompartidos.get(clave)?.revision??0
  });
  if(error)throw error;
  if(data===null)throw Error("Otra persona ha modificado este contenido. Recarga la página antes de editarlo de nuevo.");
  contenidosCompartidos.set(clave,{datos,revision:data});
}
const revisionContenido=(seccion,id)=>contenidosCompartidos.get(idContenidoCompartido(seccion,id))?.revision??0;

function progresoLimpio(progreso){
  return Object.fromEntries(clavesProgresoClub.filter(clave=>typeof progreso?.[clave]==="string")
    .map(clave=>[clave,progreso[clave]]));
}
function guardarPendientesClub(){
  const estado=sincronizacionClub;
  if(!estado)return;
  try {
    if(!estado.pendiente)localStorage.removeItem(estado.clave);
  } catch {
    // Conserva una copia en memoria si no hay almacenamiento local.
  }
}
function estadoProgresoClub(texto,conflicto=false){
  const aviso=document.getElementById("estado-progreso-club");
  if(aviso)aviso.textContent=texto;
  const opciones=document.getElementById("resolver-progreso-club");
  if(opciones)opciones.hidden=!conflicto;
}
async function leerProgresoServidor(usuario){
  const {data,error}=await clienteClub.from("progreso_club").select("datos,revision").eq("usuario",usuario).maybeSingle();
  if(error)throw error;
  return {datos:progresoLimpio(data?.datos),revision:data?.revision??0};
}
async function iniciarSincronizacionClub(usuario){
  const remoto=await leerProgresoServidor(usuario);
  const clave="mi-judo-pendiente:"+usuario;
  let local;
  try { local=JSON.parse(localStorage.getItem(clave)); } catch {}
  if(!local&&!remoto.revision){
    const previo={};
    try {
      for(const nombre of clavesProgresoClub){
        const valor=localStorage.getItem("mi-judo-cuenta:"+usuario+":"+nombre);
        if(valor!==null)previo[nombre]=valor;
      }
    } catch {}
    if(Object.keys(previo).length)local={revision:0,datos:previo};
  }
  sincronizacionClub={
    clave,usuario,revision:local?.revision??remoto.revision,
    datos:local?progresoLimpio(local.datos):remoto.datos,
    pendiente:Boolean(local),conflicto:Boolean(local&&local.revision!==remoto.revision),enviando:null,temporizador:null
  };
  if(sincronizacionClub.conflicto)estadoProgresoClub("Otro dispositivo ha actualizado tu progreso. Elige qué copia conservar.",true);
  else if(local)programarGuardadoClub();
  else estadoProgresoClub("");
}
function guardarProgresoLocal(clave,valor){
  const estado=sincronizacionClub;
  if(!estado||!clavesProgresoClub.includes(clave))return;
  if((estado.datos[clave]??null)===valor)return;
  if(valor===null)delete estado.datos[clave];
  else estado.datos[clave]=valor;
  estado.pendiente=true;
  guardarPendientesClub();
  if(!estado.conflicto)programarGuardadoClub();
}
function programarGuardadoClub(){
  const estado=sincronizacionClub;
  if(!estado?.pendiente||estado.conflicto)return;
  clearTimeout(estado.temporizador);
  estadoProgresoClub("Cambios pendientes de sincronizar…");
  estado.temporizador=setTimeout(sincronizarProgresoClub,500);
}
async function sincronizarProgresoClub(){
  const estado=sincronizacionClub;
  if(!estado?.pendiente||estado.conflicto)return;
  if(estado.enviando)return estado.enviando;
  const copia=JSON.stringify(estado.datos);
  estado.enviando=(async()=>{
    try {
      const {data,error}=await clienteClub.rpc("mi_judo_guardar_progreso",{
        datos_nuevos:JSON.parse(copia),revision_anterior:estado.revision
      });
      if(error)throw error;
      if(data===null){
        estado.conflicto=true;
        estadoProgresoClub("Otro dispositivo ha actualizado tu progreso. Elige qué copia conservar.",true);
        return;
      }
      estado.revision=data;
      if(typeof tatamiAlumno!=="undefined"&&tatamiAlumno.sinConfirmar.size){
        const confirmado=JSON.parse(copia)["mi-judo-plan-v1"];
        if(confirmado){
          for(const fila of JSON.parse(confirmado).archivoTatami||[])tatamiAlumno.sinConfirmar.delete(fila.sesion);
          plan.archivoTatami=[...tatamiAlumno.sinConfirmar.values()];
        }
      }
      estado.pendiente=JSON.stringify(estado.datos)!==copia;
      guardarPendientesClub();
      if(estado.pendiente)programarGuardadoClub();
      else estadoProgresoClub("");
    } catch {
      estadoProgresoClub("Progreso pendiente de sincronizar en este dispositivo.");
    } finally {estado.enviando=null;}
  })();
  return estado.enviando;
}
async function resolverProgresoClub(conservarLocal){
  const estado=sincronizacionClub;
  try {
    const remoto=await leerProgresoServidor(estado.usuario);
    if(!conservarLocal){
      localStorage.removeItem(estado.clave);
      estado.pendiente=false;
      location.reload();
      return;
    }
    estado.revision=remoto.revision;
    estado.conflicto=false;
    guardarPendientesClub();
    await sincronizarProgresoClub();
  } catch {
    estadoProgresoClub("No se pudo resolver el conflicto. Inténtalo de nuevo.",true);
  }
}
window.addEventListener("online",sincronizarProgresoClub);
document.addEventListener("visibilitychange",()=>{
  if(document.visibilityState==="hidden")sincronizarProgresoClub();
});

window.addEventListener("beforeunload",evento=>{
  if(!sincronizacionClub?.pendiente)return;
  evento.preventDefault();
  evento.returnValue="";
});
