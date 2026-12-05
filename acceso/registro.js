"use strict";

const crearCuenta=document.getElementById("crear-cuenta");
const solicitud=document.getElementById("solicitud-alumno");
const estadoRegistro=document.getElementById("estado-registro");

async function estadoSolicitudClub(id){
  const {data,error}=await clienteClub.from("solicitudes_alumno").select("estado").eq("usuario",id).maybeSingle();
  if(error)throw error;
  return data?.estado||null;
}
function indicarEstado(estado){
  solicitud.hidden=true;
  estadoRegistro.textContent=estado==="pendiente"?"Solicitud pendiente de revisión por el club.":
    estado==="rechazada"?"El club ha rechazado la solicitud. Contacta con el club si necesitas revisarla.":
    "La solicitud se ha aprobado. Ya puedes iniciar sesión.";
}
async function abrirRegistro(){
  try {
    const {data:{user}}=await clienteClub.auth.getUser();
    if(!user?.email_confirmed_at){
      crearCuenta.hidden=false;
      estadoRegistro.textContent="";
      return;
    }
    const estado=await estadoSolicitudClub(user.id);
    if(estado){indicarEstado(estado);return;}
    if(await cuentaSupabaseClub()){
      estadoRegistro.textContent="Tu cuenta ya está autorizada por el club.";
      return;
    }
    estadoRegistro.textContent="Completa los datos que revisará el club.";
    solicitud.hidden=false;
  } catch {
    estadoRegistro.textContent="No se ha podido comprobar el estado de la solicitud. Inténtalo de nuevo.";
  }
}
function enviarFormulario(form,operar){
  form.addEventListener("submit",async e=>{
    e.preventDefault();
    const boton=form.querySelector("button");
    boton.disabled=true;
    try {
      await operar(Object.fromEntries(new FormData(form)));
    } catch(error){
      estadoRegistro.textContent=error.message||"No se pudo completar la operación.";
    } finally { boton.disabled=false; }
  });
}
enviarFormulario(crearCuenta,async datos=>{
  const {data,error}=await clienteClub.auth.signUp({
    email:datos.email.trim(),password:datos.clave,options:{emailRedirectTo:new URL("index.html",location.href).href}
  });
  crearCuenta.elements.clave.value="";
  if(error)throw error;
  crearCuenta.hidden=true;
  if(data.session)await abrirRegistro();
  else estadoRegistro.textContent="Si el correo está disponible, recibirás un enlace de confirmación. Después inicia sesión para completar tu ficha.";
});
enviarFormulario(solicitud,async datos=>{
  const {error}=await clienteClub.rpc("mi_judo_solicitar_alta",{datos_formulario:datos});
  if(error)throw error;
  solicitud.reset();
  indicarEstado("pendiente");
});
solicitud.elements.nacimiento.addEventListener("input",()=>{
  const limite=new Date();
  limite.setFullYear(limite.getFullYear()-18);
  const menor=Boolean(solicitud.elements.nacimiento.value)
    && solicitud.elements.nacimiento.value>[limite.getFullYear(),String(limite.getMonth()+1).padStart(2,"0"),String(limite.getDate()).padStart(2,"0")].join("-");
  document.getElementById("datos-responsable").hidden=!menor;
  for(const campo of ["responsable","relacion","telefono_responsable"])solicitud.elements[campo].required=menor;
});
abrirRegistro();
