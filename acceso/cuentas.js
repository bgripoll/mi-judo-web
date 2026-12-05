"use strict";

const rolesClub = {
  alumno:"Alumno", familiar:"Familiar", profesor:"Profesor",
  administrador:"Administrador", superadministrador:"Superadministrador"
};
const claveCuentasClub = "mi-judo-cuentas-demo-v1";
const cuentasClubIniciales = [
  {id:"direccion",nombre:"Dirección del club",roles:["superadministrador"],autorizada:true},
  {id:"gestion",nombre:"Gestión del club",roles:["administrador"],autorizada:true},
  {id:"daniel",nombre:"Daniel López Ruiz",roles:["profesor","alumno"],autorizada:true},
  {id:"alex",nombre:"Álex García Martín",roles:["alumno"],autorizada:true},
  {id:"familia",nombre:"Familia García Martín",roles:["familiar"],autorizada:false}
];
function cuentasClub(){
  try {
    const guardadas=JSON.parse(localStorage.getItem(claveCuentasClub));
    if(!Array.isArray(guardadas))return cuentasClubIniciales;
    return cuentasClubIniciales.map(cuenta=>guardadas.find(item=>item.id===cuenta.id)||cuenta);
  } catch {
    return cuentasClubIniciales;
  }
}

const claveSesionClub = "mi-judo-sesion-demo-v1";
const claveDemoClub = "JuGoka-demo";
function correoDemoClub(id){
  return id+"@ju-goka.example";
}
function iniciarSesionClub(correo, clave){
  const cuenta=cuentasClub().find(item=>correoDemoClub(item.id)===correo.trim().toLowerCase());
  if(!cuenta||clave!==claveDemoClub)return {error:"El correo o la contraseña de prueba son incorrectos."};
  if(!cuenta.autorizada)return {error:"Esta cuenta de prueba está pendiente de autorización."};
  sessionStorage.setItem(claveSesionClub,cuenta.id);
  return {cuenta};
}
function sesionClub(){
  if(window.miJudoSesionReal)return null;
  try {
    const id=sessionStorage.getItem(claveSesionClub);
    return cuentasClub().find(cuenta=>cuenta.id===id&&cuenta.autorizada)||null;
  } catch {
    return null;
  }
}
function cerrarSesionClub(){
  sessionStorage.removeItem(claveSesionClub);
}
function tieneRolClub(rol){
  return Boolean(sesionClub()?.roles.includes(rol));
}
function puedeGestionarClub(){
  return tieneRolClub("administrador")||tieneRolClub("superadministrador");
}
function puedeAbrirDocencia(){
  return puedeGestionarClub()||tieneRolClub("profesor");
}
