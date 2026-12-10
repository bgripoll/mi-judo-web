"use strict";

const fechaActaDocente = new Intl.DateTimeFormat("es-ES", {
  dateStyle: "medium", timeStyle: "short", timeZone: "Europe/Madrid"
});

function tituloActaDocente(acta) {
  return [acta.grado_objetivo, acta.resultado, fechaActaDocente.format(new Date(acta.fecha_cierre))].join(" · ");
}

function requisitosDocentes(item) {
  return item.requisitos.map(r =>
    `${r.grado} · ${r.nombre}${r.solo_explicacion ? " (solo explicación)" : ""}`
  ).join(" / ");
}

function notasExamenDocente(prefijo, maximo, notas = {}) {
  return ["ejecucion", "conocimiento"].map(campo =>
    `<label>${campo === "ejecucion" ? "Ejecución" : "Conocimiento"}<textarea
      class="catalog-input" maxlength="${maximo}" name="${prefijo}${campo}">${escapeHTML(notas[campo] ?? "")}</textarea></label>`
  ).join("");
}

function bloquesExamenDocente(temario, notas) {
  return [["tecnicas", "Técnicas"], ["kihon", "Kihon"]].map(([bloque, titulo]) => {
    const items = temario.filter(item => item.bloque === bloque);
    return `<details class="examen-bloque"><summary>${titulo} (${items.length})</summary>
      <ul>${items.map(item => `<li><details><summary>${escapeHTML(item.nombre)}</summary>
        <p>${escapeHTML(requisitosDocentes(item))}</p>
        ${notas ? notasActaDocente(notas[item.id]?.ejecucion, notas[item.id]?.conocimiento)
          : notasExamenDocente(item.id + "/", 1000)}</details></li>`).join("")}</ul></details>`;
  }).join("");
}

function notasActaDocente(ejecucion, conocimiento) {
  return (ejecucion ? `<p class="examen-nota"><strong>Ejecución</strong> ${escapeHTML(ejecucion)}</p>` : "") +
    (conocimiento ? `<p class="examen-nota"><strong>Conocimiento</strong> ${escapeHTML(conocimiento)}</p>` : "");
}

async function pintarExamenDocente(zona, ficha, actualizarGrado) {
  const elegir = zona.querySelector("[data-elegir-examen]");
  const editor = zona.querySelector("[data-editor-examen]");
  const historial = zona.querySelector("[data-historial-examen]");
  const aviso = zona.querySelector("[data-aviso-examen]");

  const actualizar = async () => {
    const datos = resultadoClub(await clienteClub.rpc("mi_judo_preparar_examen", {ficha: ficha.id}));
    actualizarGrado(datos.grado_actual);
    elegir.elements.objetivo.innerHTML = datos.grados.map(grado =>
      `<option>${escapeHTML(grado)}</option>`).join("");
    elegir.hidden = !datos.grados.length;
    historial.innerHTML = datos.actas.length ? datos.actas.map((acta, indice) =>
      `<details class="examen-bloque"><summary>${escapeHTML(tituloActaDocente(acta))}</summary>
        <div data-ver-acta="${indice}"></div></details>`).join("") : "<p>Todavía no has cerrado actas para este alumno.</p>";
    historial.querySelectorAll("[data-ver-acta]").forEach(panel => {
      panel.parentElement.addEventListener("toggle", async () => {
        if (!panel.parentElement.open || panel.dataset.estado) return;
        panel.dataset.estado = "cargando";
        panel.textContent = "Cargando acta…";
        try {
          const acta = resultadoClub(await clienteClub.rpc("mi_judo_leer_acta_examen", {
            acta_id: datos.actas[panel.dataset.verActa].id
          }));
          if (!acta) throw new Error("El acta ya no está disponible.");
          panel.innerHTML = `<p>Evaluador: ${escapeHTML(acta.evaluador_nombre)} · Grado anterior:
            ${escapeHTML(acta.grado_anterior ?? "Sin grado registrado")} ·
            ${acta.promocion ? "Grado actualizado" : "Sin cambio de grado"}</p>
            ${notasActaDocente(acta.notas_ejecucion, acta.notas_conocimiento)}
            ${bloquesExamenDocente(acta.temario, acta.notas_detalle)}`;
          panel.dataset.estado = "cargado";
        } catch (error) {
          panel.textContent = mensajeClub(error);
          delete panel.dataset.estado;
        }
      });
    });
  };

  elegir.addEventListener("submit", async evento => {
    evento.preventDefault();
    if (editor.querySelector("form") && !window.confirm("¿Quieres descartar las notas del examen abierto?")) return;
    const objetivo = elegir.elements.objetivo.value;
    const boton = elegir.querySelector("button");
    boton.disabled = true;
    aviso.textContent = "Cargando temario…";
    try {
      const temario = resultadoClub(await clienteClub.rpc("mi_judo_preparar_examen", {ficha: ficha.id, objetivo}));
      const idActa = crypto.randomUUID();
      editor.innerHTML = `<form class="club-form">
        <h3>Examen de ${escapeHTML(objetivo)}</h3>
        <p>Incluye técnicas y kihon de este grado y de los anteriores. Las notas son opcionales.</p>
        <fieldset><legend>Notas generales</legend>${notasExamenDocente("", 4000)}</fieldset>
        ${bloquesExamenDocente(temario)}
        <label>Resultado<select name="resultado" required><option value="">Selecciona el resultado</option>
          <option>APTO</option><option>NO APTO</option></select></label>
        <div class="ficha-controls">
          <button type="submit" class="button button-dark">Cerrar acta</button>
          <button type="button" class="button button-outline" data-descartar-examen>Descartar examen</button>
        </div>
      </form>`;
      const form = editor.querySelector("form");
      const cerrar = form.querySelector("[type=submit]");
      const descartar = form.querySelector("[data-descartar-examen]");
      descartar.addEventListener("click", () => {
        if (window.confirm("¿Quieres descartar el examen abierto y sus notas?")) {
          editor.replaceChildren();
          aviso.textContent = "";
        }
      });
      form.addEventListener("submit", async eventoCierre => {
        eventoCierre.preventDefault();
        const datos = new FormData(form);
        const calificacion = datos.get("resultado");
        if (!window.confirm(`¿Cerrar el acta de ${objetivo} con resultado ${calificacion}?`)) return;
        const detalle = {};
        for (const item of temario) {
          const ejecucion = datos.get(item.id + "/ejecucion").trim();
          const conocimiento = datos.get(item.id + "/conocimiento").trim();
          if (ejecucion || conocimiento) detalle[item.id] = {ejecucion, conocimiento};
        }
        boton.disabled = true;
        cerrar.disabled = true;
        descartar.disabled = true;
        editor.setAttribute("aria-busy", "true");
        aviso.textContent = "Guardando acta…";
        try {
          const acta = resultadoClub(await clienteClub.rpc("mi_judo_cerrar_examen", {
            acta_id: idActa, ficha: ficha.id, objetivo, calificacion,
            ejecucion: datos.get("ejecucion").trim(), conocimiento: datos.get("conocimiento").trim(), detalle
          }));
          editor.replaceChildren();
          if (acta.promocion) actualizarGrado(acta.grado_objetivo, acta);
          aviso.textContent = `Acta cerrada · ${acta.resultado}. ${acta.promocion ? "Grado actualizado." : "Grado sin cambios."}`;
          try {
            await actualizar();
          } catch {
            aviso.textContent += " Vuelve a abrir la ficha para actualizar el historial.";
          }
        } catch (error) {
          aviso.textContent = mensajeClub(error);
        } finally {
          boton.disabled = false;
          cerrar.disabled = false;
          descartar.disabled = false;
          editor.removeAttribute("aria-busy");
        }
      });
      aviso.textContent = "";
    } catch (error) {
      aviso.textContent = mensajeClub(error);
    } finally {
      boton.disabled = false;
    }
  });

  try {
    await actualizar();
  } catch (error) {
    aviso.textContent = mensajeClub(error);
  }
}

function seccionExamenDocente() {
  return `<section class="catalog-card">
    <h2>Examen de grado</h2>
    <p>Grado actual <strong data-grado-actual></strong></p>
    <form class="club-form" data-elegir-examen hidden>
      <label>Grado a examinar<select name="objetivo" required></select></label>
      <button class="button button-dark">Preparar examen</button>
    </form>
    <div data-editor-examen></div>
    <p data-aviso-examen role="status"></p>
    <h3>Mis actas cerradas</h3>
    <div data-historial-examen></div>
  </section>`;
}
