export interface CasoMuestra {
  id: string;
  titulo: string;
  fecha: string;
  hora_aproximada: string;
  lugar: string;
  expediente: string;
  declaraciones: string[];
}

const casoDeMuestra: CasoMuestra = {
  id: "incidente-calle-roble",
  titulo: "Incidente en la Calle Roble",
  fecha: "2024-09-14",
  hora_aproximada: "23:15",
  lugar: "Calle Roble 247, esquina con Avenida Cedro, barrio residencial",
  expediente:
    "En la noche del 14 de septiembre de 2024, aproximadamente a las 23:15 horas, se reportó un incidente frente al edificio ubicado en Calle Roble 247. Según el reporte policial inicial, un vehículo oscuro se detuvo frente al inmueble, se escucharon voces alteradas y posteriormente el vehículo se retiró a gran velocidad. El vecino del segundo piso llamó al servicio de emergencias a las 23:22 horas. No se encontraron heridos en la escena, pero sí señales de forcejeo en la acera (ropa desgarrada y rastros de sangre menores). La iluminación de la zona es escasa: un poste de luz funciona al 50% de intensidad a unos 35 metros del punto de los hechos, y el siguiente poste operativo está a 80 metros. Temperatura: 17°C, sin lluvia, viento moderado del norte.",
  declaraciones: [
    "Soy Rodrigo Mena, vivo en el departamento 2B del edificio de enfrente, piso dos. Estaba asomado a mi ventana tomando agua cuando escuché el frenón. El carro era negro o muy oscuro, sedán de cuatro puertas, no recuerdo la marca. Vi claramente el rostro del conductor: era un hombre joven, de unos 25 a 30 años, pelo corto oscuro, con una cicatriz en la mejilla derecha. Lo vi perfectamente aunque estaba a unos 80 metros y casi no había luz; la luna estaba llena esa noche y me ayudó a ver. Escuché que el pasajero le gritaba al conductor '¡Suéltame, ya te dije que no!' y luego el carro arrancó con un chirrido de llantas fuerte. Todo duró menos de un minuto.",
    "Mi nombre es Carmen Villalba, estaba sacando a pasear a mi perro por la Calle Roble cuando el carro pasó muy rápido a mi lado. El ruido era ensordecedor, como si el motor estuviera en mal estado. Juraría que el vehículo era de color vino oscuro o burdeos, no negro. Solo vi al conductor de espaldas por un segundo cuando pasó frente al poste de luz; no pude ver su cara. Lo que sí recuerdo con certeza es que el pasajero gritaba y que alguien del asiento trasero también hablaba, o sea que había al menos tres personas en el carro. Estaba a unos 15 metros cuando pasaron.",
    "Soy Efraín Gómez, guardia del estacionamiento de la ferretería en Avenida Cedro, a unos 60 metros del incidente. Estaba en mi caseta. Escuché los gritos claramente, una voz femenina decía 'no, por favor'. Vi el carro salir hacia el norte por Calle Roble, era un sedán, parecía gris oscuro bajo la poca luz. No pude ver a los ocupantes porque estaba detrás de la reja y el ángulo no me lo permitía. Lo que me llamó la atención es que no escuché chirrido de llantas, el carro salió despacio al principio y luego aceleró.",
    "Me llamo Sofía Restrepo, estaba sentada en el escalón de mi casa en Calle Roble 251, a unos 20 metros del incidente. Estaba con mi teléfono pero lo guardé cuando escuché los gritos. Vi que dos personas forcejaban fuera del carro por unos segundos antes de que una de ellas volviera a entrar. El conductor del carro no bajó en ningún momento; el que forcejeó fue el pasajero con alguien que venía caminando por la calle, y esa persona caminante se quedó parada en la acera cuando el carro se fue. Era un sedán oscuro, no puedo precisar el color exacto. Confirmo el chirrido de llantas al salir.",
  ],
};

export default casoDeMuestra;
