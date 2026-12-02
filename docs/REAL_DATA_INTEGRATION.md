# Integrarea datelor reale
1. Opriți simulatorul.
2. Implementați SourceAdapter din apps/api/src/adapters/source.ts cu driverul industrial ales. Contractul este Frame din packages/shared.
3. Normalizați unitățile în mm, timestamp ISO UTC, ID-uri stabile pentru pâine și cadru; cameraId P1/P2/P3 și lineIndex 1..12.
4. Trimiteți cadre la POST /api/v1/ingestion/detections. Un răspuns accepted:false indică duplicat. Verificați datele întârziate și sincronizarea ceasurilor.
5. Maparea OPC UA: noduri pentru măsurători, ID, encoder, stare. MQTT: payload JSON, autentificare și QoS potrivit. Modbus: registre și scalare documentate; evitați citirea incoerentă între cadre. Niciun driver nu este furnizat.
6. Implementați autentificarea ingestiei, separarea rețelelor, monitorizarea calității datelor și testele hardware înainte de producție.
Înălțimea necesită o metodă metrologică separată (laser/3D/lateral). mm/pixel este stocat ca setare; endpointul primește deja dimensiuni calibrate. Factorul de formă și densitatea trebuie validate experimental per produs.
