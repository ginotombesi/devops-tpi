# Errores que tuvimos

## insertar los scripts creados por la profe a la bd que nosotros levantamos
No sabiamos muy bien como hacerlo, era con un Dockerfile adentro de la carpeta db que copie los scripts y tablas al entrypoint de mysql


## automatizacion del build, compose up y compose down
no sabiamos como hacer rapido este proceso, al final nos dimos cuenta que con un script de bash y opciones en ese script podiamos hacerlo mas sencillo y en un mismo archivo.


## guincorn
Cuando intentamos levantar las imagenes con run.sh up nos daba un error: "unable to start container process: error during container init: exec: "gunicorn": executable file not found in $PATH: unknown"
Esto se debia a que en el requirements.txt nos faltaba guincorn, pero en CMD lo estabamos invocando. (En el Dockerfile de api tenemos: "CMD ["gunicorn", "--bind", "0.0.0.0:5000", "app:app"]")

## dependencias de api con la bd
como la API depende de la base de datos, hay que asegurase que siempre esta saludable la base de datos para que la api pueda chequear eso, es una buena practica. Lo mismo con el frontend que depende de la API.

## Puertos de la BD
Los estuvimos exponiendo como haciamos en clase pero no hacia falta. se puede comunicar internamente y dejamos solo expuesto el puerto 8080 para el usuario.

