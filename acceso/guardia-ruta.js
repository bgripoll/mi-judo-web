"use strict";

const espacioClub=document.body.dataset.espacioClub||"entrada";
const espaciosClub={
  alumno:{url:"alumno/index.html",nombre:"Mi estudio",roles:["alumno"]},
  profesor:{url:"profesor/index.html",nombre:"Mis alumnos",roles:["profesor"]},
  admin:{url:"admin/index.html",nombre:"Gestión del club",roles:["administrador","superadministrador"]},
  familiar:{url:"familiar/index.html",nombre:"Espacio familiar",roles:["familiar"]}
};
function espaciosAutorizadosClub(perfil){
  return Object.entries(espaciosClub).filter(([espacio,dato])=>
    dato.roles.some(rol=>perfil.roles.includes(rol))&&(espacio!=="alumno"||Boolean(perfil.ficha)));
}
function comprobarEspacioClub(perfil){
  const permitidos=espaciosAutorizadosClub(perfil);
  if(permitidos.some(([id])=>id===espacioClub))return true;
  if(permitidos.length)location.replace(new URL(permitidos[0][1].url,document.baseURI));
  else document.getElementById("page-explorar").textContent="Tu cuenta está autorizada. El club aún debe vincular tu ficha.";
  return false;
}
function mostrarEspaciosClub(perfil){
  const enlaces=document.getElementById("espacios-club");
  for(const [id,espacio] of espaciosAutorizadosClub(perfil)){
    const enlace=document.createElement("a");
    enlace.href=espacio.url;
    enlace.className="text-button";
    enlace.textContent=espacio.nombre;
    if(id===espacioClub)enlace.setAttribute("aria-current","page");
    enlaces.append(enlace);
  }
}
