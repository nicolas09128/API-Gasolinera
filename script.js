        // URLs de la API del gobierno
        const URL_PROVINCIAS = "https://sedeaplicaciones.minetur.gob.es/ServiciosRESTCarburantes/PreciosCarburantes/Listados/Provincias/";
        const URL_MUNICIPIOS = "https://sedeaplicaciones.minetur.gob.es/ServiciosRESTCarburantes/PreciosCarburantes/Listados/MunicipiosPorProvincia/";
        const URL_ESTACIONES = "https://sedeaplicaciones.minetur.gob.es/ServiciosRESTCarburantes/PreciosCarburantes/EstacionesTerrestres/FiltroMunicipio/";

        // Elementos del DOM
        const selProvincia = document.getElementById('select-provincia');
        const selMunicipio = document.getElementById('select-municipio');
        const selCombustible = document.getElementById('select-combustible');
        const checkAbiertas = document.getElementById('check-abiertas');
        const divResultados = document.getElementById('resultados');

        // 1. Cargar Provincias al iniciar la página
        // Uso fetch normalito con .then 
        fetch(URL_PROVINCIAS)
            .then(respuesta => respuesta.json())
            .then(datos => {
                selProvincia.innerHTML = '<option value="">-- Selecciona Provincia --</option>';
                // La API devuelve un array de objetos
                datos.forEach(p => {
                    // IDPovincia y Provincia son los nombres de los campos en la API
                    let opcion = document.createElement('option');
                    opcion.value = p.IDPovincia;
                    opcion.text = p.Provincia;
                    selProvincia.appendChild(opcion);
                });
            })
            .catch(error => alert("Error cargando provincias (A veces la API falla o bloquea el navegador)"));

        // 2. Cuando cambia la provincia, cargo los municipios
        selProvincia.addEventListener('change', function() {
            let idProv = this.value;
            
            if (idProv === "") {
                selMunicipio.disabled = true;
                selMunicipio.innerHTML = '<option value="">Primero elige provincia</option>';
                return;
            }

            // Habilito el select y pongo "cargando"
            selMunicipio.disabled = false;
            selMunicipio.innerHTML = '<option>Cargando municipios...</option>';

            fetch(URL_MUNICIPIOS + idProv)
                .then(res => res.json())
                .then(datos => {
                    selMunicipio.innerHTML = '<option value="">-- Selecciona Municipio --</option>';
                    datos.forEach(m => {
                        let op = document.createElement('option');
                        op.value = m.IDMunicipio;
                        op.text = m.Municipio;
                        selMunicipio.appendChild(op);
                    });
                });
        });

        // 3. Función principal: BUSCAR
        function buscarGasolineras() {
            let idMuni = selMunicipio.value;
            let tipoGasolina = selCombustible.value;
            let soloAbiertas = checkAbiertas.checked;

            if (idMuni === "") {
                alert("¡Tienes que elegir un municipio!");
                return;
            }

            divResultados.innerHTML = '<p>Buscando...</p>';

            fetch(URL_ESTACIONES + idMuni)
                .then(res => res.json())
                .then(data => {
                    let lista = data.ListaEESSPrecio; // Así se llama la lista en esta API
                    
                    // Limpio resultados anteriores
                    divResultados.innerHTML = '';

                    // Si no hay nada
                    if (!lista || lista.length === 0) {
                        divResultados.innerHTML = '<p>No hay gasolineras en este municipio.</p>';
                        return;
                    }

                    // FILTRADO EN JS
                    lista.forEach(gasolinera => {
                        
                        // Filtro 1: Precio. Si el precio de esa gasolina está vacío, no la mostramos
                        let precio = gasolinera[tipoGasolina];
                        // La API devuelve el precio con coma (1,50) y a veces vacio ""
                        if (!precio || precio === "") return;

                        // Filtro 2: Abiertas (Esto es lo complicado)
                        // Si está marcado el check y la gasolinera está cerrada, hacemos return
                        if (soloAbiertas && !estaAbierta(gasolinera.Horario)) {
                            return; 
                        }

                       
                        
                        let html = `
                            <div class="gasolinera-card">
                                <h3>${gasolinera.Rótulo}</h3>
                                <p><strong>Dirección:</strong> ${gasolinera.Dirección}, ${gasolinera.Localidad}</p>
                                <p><strong>Provincia:</strong> ${gasolinera.Provincia}</p>
                                <p><strong>Horario:</strong> ${gasolinera.Horario}</p>
                                <p class="precio">Precio ${tipoGasolina}: ${precio} €</p>
                            </div>
                        `;
                        divResultados.innerHTML += html;
                    });
                    
                    if (divResultados.innerHTML === '') {
                        divResultados.innerHTML = '<p>Hay gasolineras, pero ninguna cumple los filtros (revisa si están abiertas o tienen ese combustible).</p>';
                    }
                })
                .catch(e => {
                    console.error(e);
                    divResultados.innerHTML = '<p class="error">Ha habido un error cargando los datos.</p>';
                });
        }

     
        function estaAbierta(horarioTexto) {
            // Si el texto pone "24H", está abierta seguro
            if (horarioTexto.includes("24H")) return true;

            // Obtener la hora actual del navegador
            let ahora = new Date();
            let horaActual = ahora.getHours(); 
            
          
            try {
                let partes = horarioTexto.split("-");
                if (partes.length > 1) {
                    // Coger la hora de cierre (el segundo trozo)
                    let horaCierreStr = partes[partes.length - 1]; // "23:00"
                    let horaCierre = parseInt(horaCierreStr.trim().substring(0,2));
                    
                    let horaAperturaStr = partes[0].slice(-5); // "07:00"
                    let horaApertura = parseInt(horaAperturaStr.substring(0,2));

                    if (horaActual >= horaApertura && horaActual < horaCierre) {
                        return true;
                    } else {
                        return false;
                    }
                }
            } catch (e) {
             
                return true;
            }
            
            // Por defecto
            return false;
        }
