"use strict";
async function informesClub(panel,estado){
 const {cursos,hoy}=resultadoClub(await clienteClub.rpc("mi_judo_temporadas"));
 if(!cursos.length){panel.textContent="Crea primero una temporada.";return;}
 const esc=x=>escapeHTML(String(x??"")), eur=n=>(n/100).toLocaleString("es-ES",{style:"currency",currency:"EUR"});
 const fecha=x=>x.split("-").reverse().join("/");
 const actual=cursos.find(t=>t.temporada===+estado.curso)||cursos.find(t=>t.inicio<=hoy&&t.fin>=hoy)||cursos[0];
 const opciones=cursos.map(t=>["T"+t.temporada,"Temporada · "+fecha(t.inicio)+" – "+fecha(t.fin)]);
 const inicio=Math.min(...cursos.map(t=>t.temporada)),fin=Math.max(+hoy.slice(0,4),...cursos.map(t=>+t.fin.slice(0,4)));
 for(let y=fin;y>=inicio;y--)opciones.push(["A"+y,"Ejercicio "+y]);
 panel.innerHTML=`<section class="eco bf cq cb tes inf30"><h2>Informes y cierre</h2>
 <label>Periodo<select data-inf>${opciones.map(([v,n])=>`<option value="${v}">${esc(n)}</option>`).join("")}</select></label>
 <div data-resumen></div><p role="alert"></p></section>`;
 const sel=panel.querySelector("[data-inf]"),zona=panel.querySelector("[data-resumen]"),error=panel.querySelector('[role=alert]');
 sel.value="T"+actual.temporada;
 let turno=0;
 async function cargar(){
  const n=++turno,periodo=+sel.value.slice(1),natural_anual=sel.value.startsWith("A"),titulo=sel.selectedOptions[0].textContent;
  zona.textContent="Calculando…";error.textContent="";
  try{
   const {balance,pendientes,estado:e,historial}=resultadoClub(await clienteClub.rpc("mi_judo_informe",{periodo,natural_anual}));
   if(n!==turno)return;
   const suma=(lista,fn)=>lista.reduce((s,x)=>s+fn(x),0);
   const total=t=>suma(balance,x=>x.clase===t?x.importe:0);
   const i=total("Ingreso"),g=total("Gasto"),deuda=suma(pendientes,x=>x.importe-x.pagado);
   const resumen=[["Ingresos",i],["Gastos",g],["Resultado",i-g],["Pendiente",deuda]];
   const filas=balance.map(x=>[x.clase,x.concepto,x.importe]);
   const lista=pendientes.map(x=>[fecha(x.dia),x.nombre,x.concepto,x.importe,x.pagado,x.importe-x.pagado]);
   const cab=["Fecha","Socio","Concepto","Cargo","Pagado","Pendiente"];
   const tabla=(head,rows)=>`<div class="scroll30"><table><thead><tr>${head.map(h=>"<th>"+esc(h)+"</th>").join("")}</tr></thead><tbody>${rows.map(r=>"<tr>"+r.map(x=>typeof x==="number"?"<td class='din30'>"+eur(x)+"</td>":"<td>"+esc(x)+"</td>").join("")+"</tr>").join("")}</tbody></table></div>`;
   const accion=e?.cerrado?"Reabrir":"Cerrar";
   zona.innerHTML=`<h3>${e?(e.cerrado?"Cerrada":"Abierta"):"Año natural"} · ${esc(titulo)}</h3>
   <div class="sum30">${resumen.map(([k,v])=>`<div>${k}<strong>${eur(v)}</strong></div>`).join("")}</div>
   <p>Resultado de caja por ${e?"temporada asignada":"fecha del movimiento"}. Se excluyen anulaciones, arqueos y traspasos.</p>
   <nav class="sc-tabs"><button data-pdf>PDF de asamblea</button><button data-xls>Excel del balance</button></nav>
   <h3>Balance por concepto</h3>${filas.length?tabla(["Tipo","Concepto","Importe"],filas):"Sin movimientos."}
   <details><summary>Pendientes · ${lista.length} cargos · ${eur(deuda)}</summary>
   <p>Saldo actual de los cargos del periodo. La fecha es la del cargo y no acredita por sí sola un impago.</p>
   ${lista.length?`<label>Buscar socio o concepto<input type="search" data-buscar></label><div data-lista></div><button class="text-button" data-priv>Excel de todos los pendientes · privado</button>`:"Todo al día."}</details>
   ${e?`<details><summary>${accion} temporada económica</summary>
   <p>El cierre bloquea cargos, cobros, repartos, movimientos y anulaciones. ${deuda?"Quedan "+eur(deuda)+" pendientes. Para cobrarlos habrá que reabrir.":""} Los datos deportivos siguen disponibles.</p>
   <form><label>Motivo<input required minlength="5" maxlength="300"></label><button class="button button-dark">${accion} temporada</button></form>
   ${historial.map(x=>`<p>${esc(new Date(x.fecha).toLocaleString("es-ES"))} · ${x.cerrado?"Cierre":"Reapertura"} · ${esc(x.motivo)}</p>`).join("")}</details>`:""}`;
   const buscar=zona.querySelector("[data-buscar]");
   if(buscar){
    buscar.oninput=()=>{zona.querySelector("[data-lista]").innerHTML=tabla(cab,lista.filter(r=>r.join(" ").toLowerCase().includes(buscar.value.toLowerCase())));};
    buscar.oninput();
   }
   const nombre="Ju-Goka-"+sel.value;
   function boton(q,fn){const b=zona.querySelector(q);if(b)b.onclick=async()=>{b.disabled=true;try{await fn();}catch(err){error.textContent=err.message;}finally{b.disabled=false;}};}
   boton("[data-xls]",()=>excelClub([[titulo],...resumen,["Tipo","Concepto","Importe EUR"],...filas],nombre));
   boton("[data-priv]",()=>excelClub([[titulo+" · Pendientes en EUR al "+fecha(hoy)],cab,...lista],nombre+"-privado"));
   boton("[data-pdf]",async()=>{
    if(!window.PDFLib)await cargarScriptClub("vendor/pdf-lib-1.17.1.min.js");
    const {PDFDocument,StandardFonts,rgb}=window.PDFLib,doc=await PDFDocument.create(),font=await doc.embedFont(StandardFonts.Helvetica);
    let p,y;
    function pagina(){
     p=doc.addPage([595,842]);y=735;
     p.drawText("JU-GOKA   /   Asamblea   ·   "+titulo,{x:40,y:790,size:14,font,color:rgb(.05,.25,.32)});
     p.drawText("Emitido el "+fecha(hoy)+"     |     Página "+doc.getPageCount()+"     |     Pendientes fuera del resultado de caja",{x:40,y:30,size:9,font});
    }
    pagina();
    for(const [k,v] of [...resumen,...filas.map(([t,c,m])=>[t+"   /   "+c,m])]){
     let s=String(k).replace(/[^ -~À-ÿ·–]/gu,"?"),importe=eur(v).replace(/\s/g," ");
     do{
      if(y<60)pagina();
      let l=s.slice(0,85);while(font.widthOfTextAtSize(l,11)>402)l=l.slice(0,-1);
      p.drawText(l,{x:40,y,size:11,font});s=s.slice(l.length);
      if(!s)p.drawText(importe,{x:555-font.widthOfTextAtSize(importe,11),y,size:11,font});
      y-=20;
     }while(s);
    }
    documentosTes.bajar(await doc.save(),"application/pdf",nombre+".pdf");
   });
   const f=zona.querySelector("form");
   if(f)f.onsubmit=async ev=>{
    ev.preventDefault();if(!confirm(accion+" · "+titulo+"?"))return;
    f.querySelector("button").disabled=sel.disabled=true;
    try{resultadoClub(await clienteClub.rpc("mi_judo_cierre",{curso:periodo,cerrar:!e.cerrado,revision:e.revision,razon:f.querySelector("input").value.trim()}));await cargar();}
    catch(err){error.textContent=err.message;}finally{sel.disabled=false;f.querySelector("button").disabled=false;}
   };
  }catch(err){if(n===turno)zona.textContent=err.message;}
 }
 sel.onchange=()=>{if(sel.value.startsWith("T"))estado.curso=sel.value.slice(1);cargar();};await cargar();
}
// SpreadsheetML 2003. Las celdas de texto nunca se interpretan como fórmulas.
function excelClub(rows,nombre){
 const xml=x=>String(x??"").replace(/[\x00-\x1f]/g," ").replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;");
 const data=rows.map(r=>"<Row>"+r.map(x=>typeof x==="number"?'<Cell ss:StyleID="din"><Data ss:Type="Number">'+(x/100).toFixed(2)+'</Data></Cell>':'<Cell><Data ss:Type="String">'+xml(x)+'</Data></Cell>').join("")+"</Row>").join("");
 documentosTes.bajar('<?xml version="1.0" encoding="UTF-8"?><?mso-application progid="Excel.Sheet"?><Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet"><Styles><Style ss:ID="din"><NumberFormat ss:Format="0.00"/></Style></Styles><Worksheet ss:Name="Ju-Goka"><Table><Column ss:Width="225"/><Column ss:Width="180"/><Column ss:Width="170"/><Column ss:Width="95" ss:Span="2"/>'+data+'</Table></Worksheet></Workbook>',"application/vnd.ms-excel",nombre+".xml");
}
