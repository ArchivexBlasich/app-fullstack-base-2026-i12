//=======[ Settings, Imports & Data ]==========================================

var PORT    = 3000;

var express = require('express');
var app     = express();
var connection   = require('./mysql-connector');

// to parse application/json
app.use(express.json()); 
// to serve static files
app.use(express.static('/home/node/app/static/'));

//=======[ Main module code ]==================================================

function esUnNumero(valor) {
    return !isNaN(parseFloat(valor)) && isFinite(valor);
}

function esUnEstado(valor) {
    if (typeof valor == "boolean") {
        return true;
    }
    return esUnNumero(valor);
}

function normalizarEstado(valor) {
    if (typeof valor == "boolean") {
        return valor ? 1 : 0;
    }
    return parseFloat(valor);
}

app.get('/devices/', function(req, res, next) {
    connection.query("SELECT * FROM Devices",function(error,respuesta,campos){
        if(error!=null){
            res.status(500).send({mensaje:"No funciono la consulta"})
        }else{
            res.status(200).send(respuesta);
        }

    });
    
});

app.get('/devices/:id', function(req, res, next) {
    connection.query("SELECT * FROM Devices WHERE id = ?", [req.params.id],
        function(error, respuesta) {
            if (error != null) {
                res.status(500).send({mensaje:"No funciono la consulta"})
            } else if (respuesta.length == 0) {
                res.status(404).send({mensaje:"No existe el dispositivo " + req.params.id})
            } else {
                res.status(200).send(respuesta);
            }
        });
});

app.post('/devices', function(req, res, next) {
    var nombre      = req.body.name;
    var descripcion = req.body.description;
    var tipo        = parseInt(req.body.type);
    var estado      = tipo == 2 ? 15 : 0;

    if (nombre == undefined || descripcion == undefined || req.body.type == undefined) {
        res.status(400).send({mensaje:"Falta el nombre, la descripcion o el tipo"})
        return;
    }

    if (nombre == "" || descripcion == "") {
        res.status(400).send({mensaje:"El nombre y la descripcion no pueden quedar vacios"})
        return;
    }

    if (!esUnNumero(req.body.type)) {
        res.status(400).send({mensaje:"El tipo tiene que ser un numero"})
        return;
    }

    if (req.body.state != undefined) {
        if (!esUnEstado(req.body.state)) {
            res.status(400).send({mensaje:"El estado tiene que ser un numero"})
            return;
        }
        estado = normalizarEstado(req.body.state);
    }

    connection.query("INSERT INTO Devices (name, description, state, type) VALUES (?, ?, ?, ?)",
        [nombre, descripcion, estado, tipo],
        function(error, respuesta) {
            if (error != null) {
                res.status(500).send({mensaje:"No se pudo agregar el dispositivo"})
            } else {
                res.status(200).send({mensaje:"Dispositivo agregado", id: respuesta.insertId})
            }
        });
});

app.put('/devices/:id', function(req, res, next) {
    var campos  = [];
    var valores = [];

    if (req.body.name != undefined) {
        campos.push("name = ?");
        valores.push(req.body.name);
    }

    if (req.body.description != undefined) {
        campos.push("description = ?");
        valores.push(req.body.description);
    }

    if (req.body.type != undefined) {
        if (!esUnNumero(req.body.type)) {
            res.status(400).send({mensaje:"El tipo tiene que ser un numero"})
            return;
        }
        campos.push("type = ?");
        valores.push(parseInt(req.body.type));
    }

    if (req.body.state != undefined) {
        if (!esUnEstado(req.body.state)) {
            res.status(400).send({mensaje:"El estado tiene que ser un numero"})
            return;
        }
        campos.push("state = ?");
        valores.push(normalizarEstado(req.body.state));
    }

    if (campos.length == 0) {
        res.status(400).send({mensaje:"No se mando ningun campo para actualizar"})
        return;
    }

    valores.push(req.params.id);

    connection.query("UPDATE Devices SET " + campos.join(", ") + " WHERE id = ?", valores,
        function(error, respuesta) {
            if (error != null) {
                res.status(500).send({mensaje:"No se pudo actualizar el dispositivo"})
            } else if (respuesta.affectedRows == 0) {
                // si no cambio nada puede ser que el dispositivo no exista
                connection.query("SELECT * FROM Devices WHERE id = ?", [req.params.id],
                    function(error2, respuesta2) {
                        if (error2 != null || respuesta2.length == 0) {
                            res.status(404).send({mensaje:"No existe el dispositivo " + req.params.id})
                        } else {
                            res.status(200).send({mensaje:"Dispositivo actualizado"})
                        }
                    });
            } else {
                res.status(200).send({mensaje:"Dispositivo actualizado"})
            }
        });
});

app.delete('/devices/:id', function(req, res, next) {
    connection.query("DELETE FROM Devices WHERE id = ?", [req.params.id],
        function(error, respuesta) {
            if (error != null) {
                res.status(500).send({mensaje:"No se pudo borrar el dispositivo"})
            } else if (respuesta.affectedRows == 0) {
                res.status(404).send({mensaje:"No existe el dispositivo " + req.params.id})
            } else {
                res.status(200).send({mensaje:"Dispositivo borrado"})
            }
        });
});

app.post('/cambiarEstado', function(req, res, next) {
    if (req.body.id == undefined || req.body.state == undefined) {
        res.status(400).send({mensaje:"Faltan el id o el estado"})
        return;
    }

    if (!esUnEstado(req.body.state)) {
        res.status(400).send({mensaje:"El estado tiene que ser un numero"})
        return;
    }

    var estado = normalizarEstado(req.body.state);

    connection.query("UPDATE Devices SET state = ? WHERE id = ?", [estado, req.body.id],
        function(error, respuesta) {
            if (error != null) {
                res.status(500).send({mensaje:"No se pudo cambiar el estado"})
            } else if (respuesta.affectedRows == 0) {
                // si no cambio nada puede ser que el dispositivo no exista
                connection.query("SELECT * FROM Devices WHERE id = ?", [req.body.id],
                    function(error2, respuesta2) {
                        if (error2 != null || respuesta2.length == 0) {
                            res.status(404).send({mensaje:"No existe el dispositivo " + req.body.id})
                        } else {
                            res.status(200).send({mensaje:"Estado actualizado"})
                        }
                    });
            } else {
                res.status(200).send({mensaje:"Estado actualizado"})
            }
        });
});

app.listen(PORT, function(req, res) {
    console.log("NodeJS API running correctly");
});

//=======[ End of file ]=======================================================
