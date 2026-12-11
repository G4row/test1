/* g4r2o0w — konfiguracija
 *
 * BESPLATNI MAPS DEMO KEY (bez kartice):
 *   1. Otvori https://developers.google.com/maps/demo-key
 *      (prijavi se osobnim Google računom, npr. @gmail.com — poslovni Workspace računi ne mogu).
 *   2. Klikni "Get a Demo Key", prihvati uvjete i kopiraj ključ.
 *   3. Zalijepi ga ispod u googleMapsApiKey i ostavi demoKey: true.
 *
 *   Demo Key je namijenjen testiranju i prototipu, ne pravoj produkciji:
 *   - Google recenzije nisu dostupne (stranica umjesto njih nudi link na Google Maps)
 *   - postoji dnevno ograničenje; kad se potroši, Google staje do sutra (bez ikakvih troškova)
 *
 * KASNIJE, ZA PRAVU OBJAVU: običan ključ s naplatom (upute u README.md), pa demoKey: false.
 *
 * Bez ključa stranica i dalje radi: popis, filteri, recenzije i gumb "Otvori u Google Maps".
 */
window.G4_CONFIG = {
  googleMapsApiKey: 'AIzaSyBBhiaWn69vqk-1Oun4JzJCycAKssp-tW0',   // Maps Demo Key

  demoKey: true,          // true = Maps Demo Key (bez Google recenzija, štedljivo traženje lokacija)

  cityLookupLimit: 40     // koliko shopova se odjednom traži na karti kad otvoriš grad
                          // (ostale učitava gumb "učitaj još"; 0 = sve odjednom)
};
