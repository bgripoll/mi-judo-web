"use strict";

const formularioLogin=document.getElementById("form-acceso-club");
const avisoLogin=document.getElementById("aviso-acceso");
const botonLogin=formularioLogin.querySelector("button[type=submit]");

formularioLogin.addEventListener("submit",async evento=>{
  evento.preventDefault();
  botonLogin.disabled=true;
  avisoLogin.textContent="Comprobando acceso…";
  try {
    const {error}=await clienteClub.auth.signInWithPassword({
      email:formularioLogin.elements.email.value.trim(),
      password:formularioLogin.elements.clave.value
    });
    if(error){
      avisoLogin.textContent="No se ha podido iniciar sesión. Revisa el correo y la contraseña de tu cuenta del club.";
      return;
    }
    const perfil=await cuentaSupabaseClub();
    if(!perfil){
      await clienteClub.auth.signOut({scope:"local"});
      avisoLogin.textContent="Tu cuenta aún no tiene acceso al club. Abre tu invitación o contacta con administración.";
      return;
    }
    location.replace("../index.html");
  } catch {
    avisoLogin.textContent="No se ha podido comprobar el acceso. Inténtalo de nuevo.";
  } finally {
    formularioLogin.elements.clave.value="";
    botonLogin.disabled=false;
  }
});

const formularioRecuperacion=document.getElementById("form-recuperacion");
const avisoRecuperacion=document.getElementById("aviso-recuperacion");
formularioRecuperacion.addEventListener("submit",async e=>{
  e.preventDefault();
  const boton=formularioRecuperacion.querySelector("button");
  boton.disabled=true;
  try {
    const {error}=await clienteClub.auth.resetPasswordForEmail(formularioRecuperacion.elements.email.value.trim(),{
      redirectTo:new URL("contrasena.html",location.href).href
    });
    if(error)throw error;
    avisoRecuperacion.textContent="Si el correo está registrado, recibirás un enlace para elegir tu contraseña.";
  } catch {
    avisoRecuperacion.textContent="No se ha podido solicitar el correo. Inténtalo más tarde.";
  } finally { boton.disabled=false; }
});
