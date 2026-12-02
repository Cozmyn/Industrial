# Arhitectură
Simulator -> REST ingestie -> validare -> calcule backend -> PostgreSQL -> snapshot REST și WebSocket -> React.
Un breadId persistă între P1–P3. Un eventId este unic pentru cadru. Rapoartele măsoară observații, OEE numără pâini unice la P3. Rețeta activă și versiunile sunt persistate. Greutatea estimată = H*l*L/1000 * factor * densitate, în grame. Agregările exclud pâinile lipsă. Valorile nedefinite sunt null.
Disponibilitate = runtime / planned; performanță = ideal / runtime; calitate = good / total. OEE = produsul lor. Nu se mediază procentele. Schimburile folosesc Europe/Bucharest. Timpii istorici sunt derivați din evenimentele de stare. Viteza, dimensiunile și capacitatea sunt parametri demonstrativi.
## Alarme
Condiție activă -> alarmă nouă -> confirmare independentă -> rezolvare la dispariția condiției. Istoricul este păstrat. Nu există comenzi fizice către PLC.
## Securitate
Local demo, porturi loopback, DB izolată în Compose, hash scrypt, token-uri în memorie, audit. Înainte de conectarea unei fabrici: identitate de serviciu, autentificare ingestie și citire, rate limiting, TLS, management secrete, backup, retenție, validare metrologică și evaluare securitate.
