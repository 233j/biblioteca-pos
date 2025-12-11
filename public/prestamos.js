let carrito = [];
let usuarios = [];
let libros = [];

document.addEventListener('DOMContentLoaded', () => {
    cargarUsuarios();
    cargarLibros();
    const hoy = new Date();
    hoy.setDate(hoy.getDate() + 7);
    document.getElementById('fechaDevolucion').valueAsDate = hoy;
});

function cargarUsuarios() {
    fetch('/api/usuarios').then(r => r.json()).then(data => {
        usuarios = data;
        const select = document.getElementById('selectUsuario');
        select.innerHTML = '<option value="">-- Selecciona un Usuario --</option>';
        data.forEach(u => {
            select.innerHTML += `<option value="${u.id_usuario}">${u.nombre} (${u.matricula})</option>`;
        });
    });
}

function cargarLibros() {
    fetch('/api/libros').then(r => r.json()).then(data => {
        libros = data;
        const select = document.getElementById('selectLibro');
        select.innerHTML = '<option value="">-- Selecciona un Libro --</option>';
        data.forEach(l => {
            if (l.stock > 0) {
                select.innerHTML += `<option value="${l.id_libro}">${l.titulo} (Stock: ${l.stock})</option>`;
            }
        });
    });
}

function agregarAlCarrito() {
    const idLibro = document.getElementById('selectLibro').value;
    const libroSeleccionado = libros.find(l => l.id_libro == idLibro);

    if (!libroSeleccionado) return alert("Selecciona un libro válido");

    if (carrito.find(item => item.id_libro == idLibro)) {
        return alert("Este libro ya está en el carrito");
    }

    carrito.push(libroSeleccionado);
    actualizarVistaCarrito();
}

function actualizarVistaCarrito() {
    const div = document.getElementById('listaCarrito');
    const totalSpan = document.getElementById('totalLibros');
    div.innerHTML = '';

    if (carrito.length === 0) {
        div.innerHTML = '<p style="text-align: center; color: #666;">El carrito está vacío.</p>';
        totalSpan.textContent = 0;
        return;
    }

    carrito.forEach((libro, index) => {
        const imgUrl = libro.imagen ? libro.imagen : 'https://via.placeholder.com/40x60?text=S/F';

        div.innerHTML += `
            <div class="item-carrito">
                <img src="${imgUrl}" alt="Portada">
                
                <div class="info">
                    <strong>${libro.titulo}</strong><br>
                    <small style="color: #666;">${libro.autor}</small>
                </div>

                <button class="btn-rojo" onclick="quitarDelCarrito(${index})">
                    🗑️
                </button>
            </div>
        `;
    });

    totalSpan.textContent = carrito.length;
}

function quitarDelCarrito(index) {
    carrito.splice(index, 1);
    actualizarVistaCarrito();
}

function finalizarPrestamo() {
    const idUsuario = document.getElementById('selectUsuario').value;
    const fecha = document.getElementById('fechaDevolucion').value;

    if (!idUsuario) return alert("Debes seleccionar un usuario");
    if (carrito.length === 0) return alert("El carrito está vacío");

    const datosPrestamo = {
        id_usuario: idUsuario,
        fecha_limite: fecha,
        libros: carrito
    };

    fetch('/api/prestamos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(datosPrestamo)
    })
    .then(r => r.json())
    .then(data => {
        if(data.error) {
            alert('Error: ' + data.error);
        } else {
            alert('¡Préstamo realizado! Generando ticket...');
            window.open(`/api/prestamos/${data.id_prestamo}/pdf`, '_blank');
            carrito = [];
            actualizarVistaCarrito();
            cargarLibros();
        }
    });
}