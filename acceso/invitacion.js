"use strict";

const formInvitacion=document.getElementById("form-invitacion");
const avisoInvitacion=document.getElementById("aviso-invitacion");

let invitacionActual;
async function abrirInvitacionClub(){
  try {
    if(tipoEnlaceClub!=="invite"||!tokenEnlaceClub)throw Error();
    const sesion=await clienteClub.auth.getSession();
    if(sesion.error||sesion.data.session?.access_token!==tokenEnlaceClub)throw Error();
    const {data,error}=await clienteClub.rpc("mi_judo_ver_mi_invitacion");
    if(error||!data)throw Error();
    invitacionActual=data;
    const c=formInvitacion.elements;
    c.nombre.value=data.rol==="familiar"?"":data.nombre;
    if(data.rol==="familiar"){
      c.nombre.parentElement.firstChild.textContent="Nombre y apellidos del familiar";
      c.nombre.pattern=".+ .+";
    }
    document.getElementById("contacto-invitacion").hidden=c.telefono.disabled=data.rol==="profesor";
    c.telefono.required=data.rol==="familiar"||data.pendiente;
    c.telefono.minLength=6;
    if(!c.telefono.required)document.getElementById("etiqueta-telefono").textContent+=" (opcional)";
    const bloque=document.getElementById("datos-alumno");
    bloque.hidden=bloque.disabled=!data.pendiente;
    document.getElementById("nombre-alumno").textContent=data.alumno||"";
    c.fecha.max=new Date().toISOString().slice(0,10);
    formInvitacion.hidden=false;
    avisoInvitacion.textContent="Confirma tus datos y elige una contraseña.";
  } catch {
    avisoInvitacion.textContent="La invitación no está disponible. Puede haber caducado, estar cancelada o haber sido utilizada. Contacta con el club.";
  }
}
formInvitacion.addEventListener("submit",async evento=>{
  evento.preventDefault();
  const campos=formInvitacion.elements;
  if(campos.clave.value!==campos.repeticion.value){
    avisoInvitacion.textContent="Las contraseñas no coinciden.";
    return;
  }
  const boton=formInvitacion.querySelector("button");
  boton.disabled=true;
  try {
    const comprobacion=await clienteClub.rpc("mi_judo_ver_mi_invitacion");
    if(comprobacion.error||!comprobacion.data||comprobacion.data.id!==invitacionActual.id)throw Error("La invitación ya no está disponible.");
    if(campos.telefono.required&&!/^[+0-9 ().-]+$/.test(campos.telefono.value))throw Error("Comprueba el teléfono.");
    if(invitacionActual.pendiente&&invitacionActual.rol==="familiar"){
      const limite=new Date();limite.setFullYear(limite.getFullYear()-18);
      if(campos.fecha.value<=limite.toISOString().slice(0,10))throw Error("La fecha debe corresponder a un menor.");
    }
    const cambio=await clienteClub.auth.updateUser({password:campos.clave.value});
    if(cambio.error&&cambio.error.code!=="same_password")throw cambio.error;
    const alta=await clienteClub.rpc("mi_judo_finalizar_invitacion",{
      invitacion:invitacionActual.id,fecha:invitacionActual.pendiente?campos.fecha.value:null,
      dni:invitacionActual.pendiente?campos.dni.value.trim():null,
      nombre_confirmado:campos.nombre.value.trim(),telefono:campos.telefono.disabled?null:campos.telefono.value.trim()
    });
    if(alta.error)throw alta.error;
    if(!alta.data)throw Error("No se pudo activar la cuenta. Contacta con el club.");
    formInvitacion.reset();
    formInvitacion.hidden=true;
    avisoInvitacion.textContent="Cuenta activada. Ya puedes iniciar sesión.";
    await clienteClub.auth.signOut({scope:"local"});
  } catch(error){
    avisoInvitacion.textContent=error.message||"No se pudo activar el acceso.";
  } finally {boton.disabled=false;}
});
abrirInvitacionClub();
