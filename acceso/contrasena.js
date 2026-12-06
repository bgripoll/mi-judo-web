"use strict";

const formClave=document.getElementById("form-contrasena");
const avisoClave=document.getElementById("aviso-contrasena");
const esInvitacion=tipoEnlaceClub==="invite";

async function comprobarEnlaceClub(){
  try {
    if(!["recovery","invite"].includes(tipoEnlaceClub)||!tokenEnlaceClub){
      avisoClave.textContent="Abre el enlace que has recibido por correo.";
      return;
    }
    const {data,error}=await clienteClub.auth.getSession();
    if(error||data.session?.access_token!==tokenEnlaceClub)throw Error();
    const usuario=await clienteClub.auth.getUser();
    if(usuario.error||!usuario.data.user)throw Error();
    formClave.hidden=false;
    avisoClave.textContent="";
  } catch {
    avisoClave.textContent="El enlace no es válido o ha caducado. Solicita uno nuevo.";
  }
}
formClave.addEventListener("submit",async e=>{
  e.preventDefault();
  const campos=formClave.elements;
  if(campos.clave.value!==campos.repeticion.value){
    avisoClave.textContent="Las contraseñas no coinciden.";
    return;
  }
  const boton=formClave.querySelector("button");
  boton.disabled=true;
  try {
    const {error}=await clienteClub.auth.updateUser({password:campos.clave.value});
    if(error)throw error;
    if(esInvitacion){
      const activacion=await clienteClub.rpc("mi_judo_aceptar_invitacion");
      if(activacion.error)throw activacion.error;
      if(!activacion.data){
        avisoClave.textContent="La contraseña se guardó, pero la invitación no está disponible. Si ya fue aceptada, inicia sesión. Si no, contacta con el club.";
        return;
      }
    }
    await clienteClub.auth.signOut({scope:"local"});
    formClave.reset();
    formClave.hidden=true;
    avisoClave.textContent="Contraseña guardada. Ya puedes iniciar sesión.";
  } catch(error){
    avisoClave.textContent=error.message||"No se pudo completar la operación.";
  } finally { boton.disabled=false; }
});
comprobarEnlaceClub();
