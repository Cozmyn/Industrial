# Live View — modelul de deplasare și desenul pâinii
Fiecare pâine este un obiect distinct (breadId), reprezentat printr-o ilustrație SVG originală cu crustă, pori, lumină, semințe pentru produsul corespunzător și o crestătură deschisă în formă de Z. Desenul nu este o fotografie sau un flux video real.

Cadrul demonstrativ are lungime de 480 mm și pas între culoare de 220 mm. Aceste valori sunt ipoteze geometrice, nu calibrare a camerelor reale. Înălțimea nu se deduce din imaginea de sus. Lățimea și lungimea se scalează cu același raport mm/unitate SVG; înălțimea, volumul și greutatea se citesc individual din backend.

La primirea unui ID nou, vârful pâinii intră la coordonata 0, iar corpul este inițial în afara cadrului. Viteza de deplasare este beltSpeedMMin * 1000 / 60 mm/s. Pâinea este decupată de marginea cadrului și eliminată când întreaga lungime a trecut de limita de jos. Un ID deja văzut nu repornește animația. Observațiile repetate actualizează măsurătorile fără resetarea poziției. Oprirea liniei și deconectarea îngheață mișcarea. Modul reduced-motion prezintă un rând static al ultimelor măsurători.
Tabelul sub cameră prezintă ultimul cadru măsurat, nu un duplicat al obiectelor care încă traversează viewport-ul.

La integrarea hardware, înlocuiți geometria demonstrativă cu câmpul vizual calibrat, coordonatele reale ale culoarelor și poziția măsurată a fiecărei detecții sau distanța encoderului. Timestamp-ul unui cadru existent este tratat drept momentul intrării în modelul actual; o cameră reală poate detecta prima dată obiectul în interiorul cadrului. Poziția afișată este estimată, nu certificată metrologic.
