# 08 — Dashboard “Hoy”

```text
Rediseñá `src/pages/Dashboard/` alrededor de “Hoy” usando Ticky y los componentes/tokens existentes. Conservá funciones actuales como cierres mensuales, exportación y navegación a tickets/proyectos, ubicándolas sin competir con el timer.

Arriba, muestra una tarjeta principal con timer (o CTA para iniciarlo), meta diaria, horas registradas hoy y progreso accesible. La meta usa Settings.dailyTargetHours existente; explica el estado sin depender solo del color. Usa mensajes breves de Ticky: por ejemplo “Todavía no cargaste nada hoy. Ticky se aburre” y “Meta del día cumplida”, sin ocultar datos o errores.

Debajo, resume métricas del mes, muestra horas por proyecto/día reutilizando BarChart si encaja e incorpora un calendario de calor mensual estilo GitHub para visualizar días trabajados. El estado inicial debe elegir el mes con registros más recientes si el mes actual no tiene actividad; conserva selección manual y filtros. No agregues una librería de gráficos.

No cambies persistencia ni reglas de cálculo. Asegura estado sin datos, mes sin cargas, error de datos, tema oscuro y móvil. Verifica cálculos con pruebas existentes o focalizadas y build/lint.
```
