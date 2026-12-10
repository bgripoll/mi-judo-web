"use strict";

const formClave=document.getElementById("form-contrasena");
const avisoClave=document.getElementById("aviso-contrasena");


async function comprobarEnlaceClub(){
  try {
    if(tipoEnlaceClub!=="recovery"||!tokenEnlaceClub){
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
    await clienteClub.auth.signOut({scope:"local"});
    formClave.reset();
    formClave.hidden=true;
    avisoClave.textContent="Contraseña guardada. Ya puedes iniciar sesión.";
  } catch(error){
    avisoClave.textContent=error.message||"No se pudo completar la operación.";
  } finally { boton.disabled=false; }
});
if(tipoEnlaceClub==="invite")location.replace("invitacion.html"+location.hash);
else comprobarEnlaceClub();
