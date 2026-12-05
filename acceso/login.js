"use strict";

const formularioLogin=document.getElementById("form-acceso-club");
const avisoLogin=document.getElementById("aviso-acceso");
const destinoLogin=new URLSearchParams(location.search).get("destino");

document.getElementById("cuentas-prueba").replaceChildren(...cuentasClub().map(cuenta=>{
  const fila=document.createElement("li");
  const boton=document.createElement("button");
  const perfil=document.createElement("small");
  boton.type="button";
  boton.textContent=cuenta.nombre;
  perfil.textContent=cuenta.roles.map(rol=>rolesClub[rol]).join(" · ")+(cuenta.autorizada?"":" · Pendiente");
  boton.append(perfil);
  boton.addEventListener("click",()=>{
    formularioLogin.elements.email.value=correoDemoClub(cuenta.id);
    formularioLogin.elements.clave.value=claveDemoClub;
    formularioLogin.querySelector("button[type=submit]").focus();
  });
  fila.append(boton);
  return fila;
}));

formularioLogin.addEventListener("submit",evento=>{
  evento.preventDefault();
  try {
    const resultado=iniciarSesionClub(formularioLogin.elements.email.value,formularioLogin.elements.clave.value);
    if(resultado.error){
      avisoLogin.textContent=resultado.error;
      return;
    }
    location.replace(destinoLogin==="docencia"&&puedeAbrirDocencia()?"../profesor/index.html":"../index.html");
  } catch {
    avisoLogin.textContent="El navegador no ha podido guardar la sesión de prueba.";
  }
});
