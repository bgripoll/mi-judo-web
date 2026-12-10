"use strict";

const formInvitacion=document.getElementById("form-invitacion");
const avisoInvitacion=document.getElementById("aviso-invitacion");

async function abrirInvitacionClub(){
  try {
    if(tipoEnlaceClub!=="invite"||!tokenEnlaceClub)throw Error();
    const sesion=await clienteClub.auth.getSession();
    if(sesion.error||sesion.data.session?.access_token!==tokenEnlaceClub)throw Error();
    const {data,error}=await clienteClub.rpc("mi_judo_ver_mi_invitacion");
    if(error||!data)throw Error();
    formInvitacion.elements.nombre.value=data.nombre;
    document.getElementById("contacto-invitacion").hidden=data.rol!=="alumno";
    formInvitacion.elements.telefono.disabled=data.rol!=="alumno";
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
    if(comprobacion.error||!comprobacion.data)throw Error("La invitación ya no está disponible.");
    const cambio=await clienteClub.auth.updateUser({password:campos.clave.value});
    if(cambio.error)throw cambio.error;
    const alta=await clienteClub.rpc("mi_judo_finalizar_invitacion",{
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
