// Vorschläge zum Antippen für die Listen „Mitnehmen“ und „Kaufen“. Eintrag: Name oder [Name, Notiz].
const KAT={
pack:[
 ['Dokumente','doc',['Reisepässe','Führerscheine','Internationale Führerscheine','Kreditkarten','Etwas Bargeld','Flugtickets','Unterlagen Mietwagen','Versicherungsnachweis','Kopien der Ausweise']],
 ['Technik','tech',['Handys','Ladekabel','Powerbank',['Steckdosenadapter','Typ M oder N.'],'Mehrfachstecker','Kamera','Speicherkarten','Kopfhörer','Handyhalterung fürs Auto','Auto-Ladegerät','Stirnlampe']],
 ['Kleidung','wear',['T-Shirts','Unterwäsche','Socken','Kurze Hosen','Lange Hose','Kleid oder Hemd',['Warme Jacke','Für frühe Safaris.'],'Pullover','Regenjacke','Schlafsachen','Badesachen']],
 ['Schuhe und Kopf','sun',['Feste Schuhe','Sneaker','Sandalen','Sonnenhut','Sonnenbrille','Mütze','Halstuch']],
 ['Bad und Gesundheit','care',['Zahnbürsten','Zahnpasta','Duschgel','Shampoo','Deo','Sonnencreme','Mückenschutz','Reiseapotheke','Persönliche Medikamente','Pflaster','Brille oder Kontaktlinsen','Rasierer']],
 ['Unterwegs','bag',['Tagesrucksack',['Fernglas','Für die Safari.'],'Trinkflaschen','Strandtuch','Wäschebeutel','Nackenkissen','Ohrstöpsel','Schlafmaske','Buch','Reiseführer']]],
buy:[
 ['Vor der Reise','bag',[['Steckdosenadapter','Typ M oder N.'],'Sonnencreme','After Sun','Mückenschutz','Reiseapotheke','Pflaster','Powerbank','Speicherkarte','Fernglas','Regenjacke','Reisegrößen fürs Bad','Kofferwaage','Gepäckschlösser','Packwürfel']],
 ['Getränke','drink',['Trinkwasser','Kaffee','Tee','Milch','Saft','Softdrinks','Bier','Wein']],
 ['Frühstück und Snacks','food',['Brot','Butter','Eier','Joghurt','Müsli','Obst','Käse','Marmelade','Nüsse','Kekse','Biltong','Chips']],
 ['Kochen und Grillen','fire',['Fleisch','Fisch','Gemüse','Salat','Nudeln','Reis','Öl','Salz und Pfeffer','Gewürze','Soßen','Holzkohle','Anzünder']],
 ['Haushalt','care',['Toilettenpapier','Taschentücher','Feuchttücher','Spülmittel','Waschmittel','Müllbeutel','Küchenrolle','Gefrierbeutel']]]};
const KI={cart:'M3 4h2l2.500 11h10L20 7H6M9 20h.01M16 20h.01',doc:'M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h6',tech:'M9 2v6M15 2v6M6 8h12v3a6 6 0 0 1-12 0zM12 17v5',wear:'M8 3 3 6l2 5 2-1v11h10V10l2 1 2-5-5-3a4 4 0 0 1-8 0z',sun:'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4',care:'M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.500 6-11 6-11z',bag:'M5 8h14l1 13H4zM8 8a4 4 0 0 1 8 0',drink:'M7 3h10l-1 18H8zM7.500 9h9',food:'M7 3v7a2 2 0 0 0 4 0V3M9 12v9M16 3c-2 2-2.500 5-2.500 8H16zM16 3v18',fire:'M12 3c1 4 5 5.500 5 10.500a5 5 0 0 1-10 0c0-2 1-3.500 2-4.500 0 2 1 3 2 3 1.500-2 1-6 1-9z'};
