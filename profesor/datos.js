"use strict";

const gradosDocencia = ["Blanco", "Amarillo", "Naranja", "Verde", "Azul", "Marrón",
  "1.º Dan", "2.º Dan", "3.º Dan", "4.º Dan", "5.º Dan", "6.º Dan"];

const alumnosEjemplo = [
  {
    id: "alex", profesorId: "daniel", nombre: "Álex García Martín",
    grados: [{grado: "Amarillo", fecha: "2025-06-20"}, {grado: "Naranja", fecha: "2026-06-19"}],
    temporadas: [{inicio: 2026, federacion: "Federación de ejemplo", estado: "Confirmada", licencia: "DEMO-2627"}]
  },
  {
    id: "lucia", profesorId: "daniel", nombre: "Lucía García Martín",
    grados: [{grado: "Amarillo", fecha: "2026-06-19"}],
    temporadas: [{inicio: 2026, federacion: "Federación de ejemplo", estado: "Pendiente", licencia: ""}]
  },
  {
    id: "samuel", nombre: "Samuel Ruiz Soto",
    grados: [], temporadas: []
  }
];
