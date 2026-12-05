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
      avisoLogin.textContent="La cuenta todavía no tiene acceso autorizado al club.";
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
