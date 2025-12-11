let editando = false;

document.addEventListener('DOMContentLoaded', cargarUsuarios);

function cargarUsuarios() {
    fetch('/api/usuarios')
        .then(response => response.json())
        .then(data => {
            const tabla = document.getElementById('tablaUsuarios');
            tabla.innerHTML = '';
            
            data.forEach(user => {
                const userString = JSON.stringify(user).replace(/"/g, "&quot;");
                
                tabla.innerHTML += `
                    <tr>
                        <td>${user.id_usuario}</td>
                        <td>${user.nombre}</td>
                        <td>${user.matricula}</td>
                        <td>${user.telefono}</td>
                        <td>
                            <button onclick="llenarFormulario(${userString})" style="background: #ffc107; border: none; padding: 5px 10px; cursor: pointer; border-radius: 4px;">Editar</button>
                            <button onclick="eliminarUsuario(${user.id_usuario})" style="background: #dc3545; color: white; border: none; padding: 5px 10px; cursor: pointer; border-radius: 4px;">Borrar</button>
                        </td>
                    </tr>
                `;
            });
        });
}

function llenarFormulario(user) {
    document.getElementById('id_usuario_editar').value = user.id_usuario;
    document.getElementById('nombre').value = user.nombre;
    document.getElementById('matricula').value = user.matricula;
    document.getElementById('telefono').value = user.telefono;

    editando = true;
    const btn = document.querySelector('button[type="submit"]');
    btn.textContent = "Actualizar Usuario";
    btn.style.backgroundColor = "#ffc107";
}

document.getElementById('formUsuario').addEventListener('submit', function(e) {
    e.preventDefault();

    const datos = {
        nombre: document.getElementById('nombre').value,
        matricula: document.getElementById('matricula').value,
        telefono: document.getElementById('telefono').value
    };

    let url = '/api/usuarios';
    let metodo = 'POST';

    if (editando) {
        const id = document.getElementById('id_usuario_editar').value;
        url = `/api/usuarios/${id}`;
        metodo = 'PUT';
    }

    fetch(url, {
        method: metodo,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(datos)
    })
    .then(response => response.json())
    .then(data => {
        if(data.error) {
            alert('Error: ' + data.error);
        } else {
            alert(editando ? 'Usuario actualizado' : 'Usuario registrado');
            document.getElementById('formUsuario').reset();
            
            editando = false;
            const btn = document.querySelector('button[type="submit"]');
            btn.textContent = "Registrar Usuario";
            btn.style.backgroundColor = "#007bff";

            cargarUsuarios();
        }
    });
});

function eliminarUsuario(id) {
    if(confirm('¿Estás seguro de eliminar este usuario? Si tiene préstamos activos, podría causar error.')) {
        fetch(`/api/usuarios/${id}`, {
            method: 'DELETE'
        })
        .then(response => response.json())
        .then(data => {
            if(data.error) {
                alert('No se puede eliminar: ' + data.error);
            } else {
                alert('Usuario eliminado correctamente');
                cargarUsuarios();
            }
        });
    }
}