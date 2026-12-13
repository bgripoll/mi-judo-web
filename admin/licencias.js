"use strict";
const licenciasClub={
 campos:"id,revision,temporada,federacion,estado,licencia,modalidad,categoria,solicitud,expedicion,caducidad",
 tipos:{judo:"Judo · Deportista",defensa:"Defensa personal · Deportista",monitor:"Monitor",entrenador:"Entrenador",arbitro:"Árbitro"},
 estados:{pendiente:"Pendiente",tramite:"En trámite",confirmada:"Confirmada",baja:"Baja"},
 titulo(t){
  return (this.tipos[t.modalidad]||"Histórica · por clasificar")+(t.categoria==="adulto"?" · Adulto":t.categoria==="infantil"?" · Infantil":"");
 },
 formulario(admin){
  const opciones=o=>Object.entries(o).map(([v,n])=>`<option value="${v}">${n}</option>`).join("");
  return `<details class="lf-editor"><summary>Registrar o editar licencia</summary>
   <form class="club-form" data-guardar-temporada>
    <label>Operación<select name="registro"><option value="">Nueva licencia</option></select></label>
    <small>Licencia opcional · Del 1 de septiembre al 31 de agosto siguiente.</small>
    <label>Año inicial de la temporada<input class="catalog-input" type="number" min="1900" max="9998" name="temporada" required></label>
    <label>Modalidad<select name="modalidad" required><option value="">Selecciona modalidad</option>${opciones(this.tipos)}</select></label>
    <small data-nota-licencia></small>
    <label>Federación<input class="catalog-input" name="federacion" required></label>
    <label>Estado<select name="estado">${opciones(this.estados)}</select></label>
    <label>Número de licencia<input class="catalog-input" name="licencia"></label>
    <label>Solicitud<input class="catalog-input" name="solicitud" type="date"></label>
    <label>Expedición<input class="catalog-input" name="expedicion" type="date"></label>
    <label>Caducidad<input class="catalog-input" name="caducidad" type="date"></label>
    ${admin?'<label>Coste para el club (€)<input class="catalog-input" name="coste" type="number" min="0" step="0.01" max="9999999.99" placeholder="Pendiente"></label>':""}
    <button class="button button-dark">Guardar licencia</button><p role="alert"></p></form></details>`;
 },
 conectar(detalle,ficha,actuales,actualizar){
  const form=detalle.querySelector("[data-guardar-temporada]");
  if(!form)return;
  const c=form.elements,lista=actuales.temporadas,precio=actuales.precios||{};
  lista.forEach((t,i)=>c.registro.add(new Option(t.temporada+" · "+this.titulo(t)+" · "+(t.licencia||t.federacion),String(i))));
  const inicial=c.temporada.value;
  const nota=()=>{
    form.querySelector("[data-nota-licencia]").textContent=c.modalidad.value==="judo"?"Se calcula la categoría al guardar. Quien cumpla 14 años antes de terminar la temporada o en su último día cuenta como adulto.":c.modalidad.value==="defensa"?"La tarifa con judo requiere licencia de judo de deportista confirmada en esta temporada.":"";
  };
  c.modalidad.onchange=nota;
  c.registro.onchange=()=>{
   const t=lista[c.registro.value];
   c.temporada.readOnly=!!t;c.temporada.value=t?.temporada||inicial;
   c.modalidad.disabled=!!t&&t.modalidad!=="historica";
   c.modalidad.value=c.modalidad.disabled?t.modalidad:"";
   for(const k of ["federacion","licencia","solicitud","expedicion","caducidad"])c[k].value=t?.[k]||"";
   c.estado.value=t?.estado||"pendiente";
   if(c.coste)c.coste.value=precio[t?.id]?.coste==null?"":precio[t.id].coste/100;
   form.querySelector("[role=alert]").textContent="";nota();
  };
  detalle.querySelectorAll("[data-lic-editar]").forEach(b=>b.onclick=()=>{
   form.parentElement.open=true;c.registro.value=b.dataset.licEditar;c.registro.onchange();
   form.scrollIntoView({block:"start"});c.registro.focus({preventScroll:true});
  });
  conectarEnvioClub(form,form.querySelector("[role=alert]"),async d=>{
   const t=lista[d.registro];delete d.registro;
   d.modalidad=c.modalidad.value;
   if(t){d.id=t.id;d.revision=t.revision;}
   if(c.coste)d.coste=d.coste===""?null:Math.round(Number(d.coste)*100);
   resultadoClub(await clienteClub.rpc("mi_judo_guardar_licencia",{ficha:ficha.id,datos:d}));
   return {...ficha,licenciaGuardada:true};
  },actualizar);
 },
 tarjeta(t,i,precios){
  const esc=escapeHTML,p=precios?.[t.id],euros=n=>n==null?"Pendiente":(n/100).toLocaleString("es-ES",{style:"currency",currency:"EUR"});
  return `<article class="lf-tarjeta"><div class="sc-top"><small>${t.temporada} · ${this.estados[t.estado]}</small><button class="text-button" data-lic-editar="${i}">${t.modalidad==="historica"?"Clasificar":"Editar licencia"} →</button></div>
   <h4>${this.titulo(t)}</h4><p>${esc(t.federacion)} · ${esc(t.licencia||"Sin número")}</p>
   ${t.caducidad?`<p>Caduca el ${t.caducidad.split("-").reverse().join("/")}</p>`:""}
   ${p?`<p>Tarifa orientativa · <b>${euros(p.importe)}</b><br><small>${esc(p.motivo)}</small></p><p>Coste del club · ${euros(p.coste)}</p>`:""}
   </article>`;
 }
};
