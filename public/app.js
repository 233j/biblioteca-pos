let editando = false;

document.addEventListener('DOMContentLoaded', cargarLibros);

function cargarLibros() {
    fetch('/api/libros')
        .then(r => r.json())
        .then(data => {
            const tabla = document.getElementById('tablaLibros');
            tabla.innerHTML = '';
            
            data.forEach(l => {
                const imgUrl = l.imagen || ''; 
                
                const libroString = JSON.stringify(l).replace(/"/g, "&quot;");

                tabla.innerHTML += `
                    <tr>
                        <td>
                            <img src="${imgUrl}" width="50" height="70" alt="Portada">
                        </td>
                        
                        <td>${l.id_libro}</td>
                        
                        <td>${l.titulo}</td>
                        
                        <td>${l.autor}</td>
                        
                        <td>${l.isbn}</td>
                        
                        <td>${l.stock}</td>
                        
                        <td>
                            <button onclick="llenarFormulario(${libroString})" style="background: #ffc107; border: none; padding: 5px 10px; cursor: pointer; border-radius: 4px;">Editar</button>
                            <button onclick="eliminarLibro(${l.id_libro})" style="background: #dc3545; color: white; border: none; padding: 5px 10px; cursor: pointer; border-radius: 4px;">Borrar</button>
                        </td>
                    </tr>`;
            });
        });
}

function llenarFormulario(libro) {
    document.getElementById('id_libro_editar').value = libro.id_libro;
    document.getElementById('titulo').value = libro.titulo;
    document.getElementById('autor').value = libro.autor;
    document.getElementById('isbn').value = libro.isbn;
    document.getElementById('stock').value = libro.stock;
    document.getElementById('precio').value = libro.precio_reposicion;
    
    editando = true;
    const btn = document.querySelector('button[type="submit"]');
    btn.textContent = "Actualizar Libro";
    btn.style.backgroundColor = "#ffc107";
}

document.getElementById('formLibro').addEventListener('submit', function(e) {
    e.preventDefault();

    const formData = new FormData();
    
    formData.append('titulo', document.getElementById('titulo').value);
    formData.append('autor', document.getElementById('autor').value);
    formData.append('isbn', document.getElementById('isbn').value);
    formData.append('stock', document.getElementById('stock').value);
    formData.append('precio', document.getElementById('precio').value);

    const fileInput = document.getElementById('imagen');
    if (fileInput.files.length > 0) {
        formData.append('imagen', fileInput.files[0]);
    }

    let url = '/api/libros';
    let metodo = 'POST';

    if (editando) {
        const id = document.getElementById('id_libro_editar').value;
        url = `/api/libros/${id}`;
        metodo = 'PUT';
    }

    fetch(url, {
        method: metodo,
        body: formData 
    })
    .then(r => r.json())
    .then(data => {
        if(data.error) {
            alert('Error: ' + data.error);
        } else {
            alert(editando ? 'Libro actualizado' : 'Libro guardado correctamente');
            
            document.getElementById('formLibro').reset();
            document.getElementById('imagen').value = '';
            
            editando = false;
            const btn = document.querySelector('button[type="submit"]');
            btn.textContent = "Guardar en Base de Datos";
            btn.style.backgroundColor = "#4CAF50";

            cargarLibros();
        }
    })
    .catch(err => console.error("Error en petición:", err));
});

function eliminarLibro(id) {
    if(confirm('¿Estás seguro de borrar este libro?')) {
        fetch(`/api/libros/${id}`, { method: 'DELETE' })
            .then(r => r.json())
            .then(data => {
                if(data.error) alert(data.error);
                else cargarLibros();
            });
    }
}