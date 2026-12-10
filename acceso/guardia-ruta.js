"use strict";

const espacioClub=document.body.dataset.espacioClub||"entrada";
const espaciosClub={
  alumno:{url:"alumno/index.html",nombre:"Alumno",descripcion:"Estudia por cinturones y consulta tus exámenes.",roles:["alumno"]},
  profesor:{url:"profesor/index.html",nombre:"Profesor",descripcion:"Consulta tus alumnos y gestiona sus exámenes.",roles:["profesor"]},
  admin:{url:"admin/index.html",nombre:"Administración",descripcion:"Gestiona las cuentas, las fichas y el contenido del club.",roles:["administrador","superadministrador"]},
  familiar:{url:"familiar/index.html",nombre:"Familiar",descripcion:"Consulta las fichas vinculadas a tu cuenta.",roles:["familiar"]}
};
function espaciosAutorizadosClub(perfil){
  return Object.entries(espaciosClub).filter(([espacio,dato])=>
    dato.roles.some(rol=>perfil.roles.includes(rol))&&(espacio!=="alumno"||Boolean(perfil.ficha)));
}
function pintarSelectorRolClub(permitidos){
  const zona=document.getElementById("page-explorar");
  const selector=document.createElement("section");
  selector.className="selector-rol-club";
  const titulo=document.createElement("h1");
  titulo.textContent="Elige con qué rol quieres entrar";
  const enlaces=document.createElement("nav");
  enlaces.setAttribute("aria-label","Roles disponibles");
  for(const [,espacio] of permitidos){
    const enlace=document.createElement("a");
    enlace.href=espacio.url;
    const nombre=document.createElement("strong");
    nombre.textContent=espacio.nombre;
    const descripcion=document.createElement("small");
    descripcion.textContent=espacio.descripcion;
    enlace.append(nombre,descripcion);
    enlaces.append(enlace);
  }
  selector.append(titulo,enlaces);
  zona.replaceChildren(selector);
}
function comprobarEspacioClub(permitidos){
  if(permitidos.some(([id])=>id===espacioClub))return true;
  if(!permitidos.length)document.getElementById("page-explorar").textContent="Tu cuenta está autorizada. El club aún debe vincular tu ficha.";
  else if(permitidos.length===1)location.replace(new URL(permitidos[0][1].url,document.baseURI));
  else if(espacioClub==="entrada")pintarSelectorRolClub(permitidos);
  else location.replace(new URL("index.html",document.baseURI));
  return false;
}
